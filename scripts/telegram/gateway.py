"""Default-deny temporary HTTPS ingress for Telegram V7.1. Never proxy a dev server."""
from contextlib import asynccontextmanager
import hashlib
import mimetypes
import os
from pathlib import Path
import re
import secrets
from urllib.parse import unquote

import httpx
from dotenv import dotenv_values
from fastapi import FastAPI, HTTPException, Request, Response

ROOT = Path(__file__).resolve().parents[2]
CONFIG = {**dotenv_values(ROOT / ".env"), **os.environ}
BACKEND = CONFIG.get("SPRING_API_BASE_URL", "http://127.0.0.1:8080").rstrip("/")
if not re.fullmatch(r"http://(?:127\.0\.0\.1|localhost):[0-9]{1,5}", BACKEND):
    raise RuntimeError("Telegram gateway upstream must be a loopback HTTP service")
DIST = [ROOT / "apps/frontend-user/dist-telegram", ROOT / "apps/frontend-admin/dist-telegram"]
WEBHOOKS = {
    "/telegram/user/webhook": (BACKEND + "/api/v1/telegram/user/webhook", "TELEGRAM_USER_WEBHOOK_SECRET"),
    "/telegram/admin/webhook": ("http://127.0.0.1:8000/telegram/webhook", "TELEGRAM_ADMIN_WEBHOOK_SECRET"),
}
API_METHODS = {"session": {"POST", "DELETE"}, "screen": {"GET"}, "preferences": {"PUT"}, "disconnect": {"POST"}, "config": {"GET"}}


async def template_thumbnail(template_id: str, request: Request):
    response = await request.app.state.client.get(BACKEND + "/api/v1/templates/" + template_id)
    if response.status_code != 200:
        raise HTTPException(404, "Template unavailable")
    data = response.json().get("data", {})
    path = data.get("thumbnailUrl")
    if not isinstance(path, str) or not path.startswith("/") or path.startswith("//") or "?" in path or "#" in path or unquote(path) != path:
        raise HTTPException(404, "Thumbnail unavailable")
    public = (ROOT / "apps/frontend-user/public").resolve()
    file = (public / path.lstrip("/")).resolve()
    if not file.is_relative_to(public) or file.suffix.lower() not in {".png", ".jpg", ".jpeg", ".webp"} or not file.is_file() or file.stat().st_size > 5_000_000:
        raise HTTPException(404, "Thumbnail unavailable")
    return Response(file.read_bytes(), media_type=mimetypes.guess_type(str(file))[0],
                    headers={"Cache-Control": "public, max-age=300", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer"})


@asynccontextmanager
async def lifespan(app):
    async with httpx.AsyncClient(timeout=22, follow_redirects=False, limits=httpx.Limits(max_connections=20)) as client:
        app.state.client = client
        yield


app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None, lifespan=lifespan)


def static_file(path: str) -> Path | None:
    if path in {"/telegram", "/telegram/"}:
        return DIST[0] / "telegram.html"
    if path in {"/telegram/admin", "/telegram/admin/"}:
        return DIST[1] / "telegram-admin.html"
    if not (re.fullmatch(r"/assets/[^/\\]+-[A-Za-z0-9_-]{8}\.(?:js|css|woff2|webp|png|svg)", path)
            or path in {"/fonts/telegram/KantumruyPro.woff2", "/fonts/telegram/DMSans-Latin.woff2", "/branding/social-card.jpg"}):
        return None
    files = [folder / path.lstrip("/") for folder in DIST]
    if path.startswith(("/fonts/telegram/", "/branding/")):
        files = [ROOT / "apps" / app / "public" / path.lstrip("/") for app in ["frontend-user", "frontend-admin"]]
    files = [file for file in files if file.is_file()]
    # Never return the wrong app's content for an ambiguous shared asset name.
    if len(files) == 2 and hashlib.sha256(files[0].read_bytes()).digest() != hashlib.sha256(files[1].read_bytes()).digest():
        return None
    return files[0] if files else None


@app.api_route("/{path:path}", methods=["GET", "HEAD", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"])
async def ingress(path: str, request: Request):
    route = "/" + path
    media = re.fullmatch(r"/telegram/media/templates/([1-9][0-9]{0,14})", route)
    if media and request.method == "GET":
        try:
            return await template_thumbnail(media[1], request)
        except (httpx.HTTPError, ValueError):
            raise HTTPException(503, "Thumbnail temporarily unavailable")
    target = None
    headers = {}
    limit = 32768
    if route in WEBHOOKS:
        if request.method != "POST":
            raise HTTPException(405, "Method not allowed")
        target, name = WEBHOOKS[route]
        expected = CONFIG.get(name) or ""
        provided = request.headers.get("X-Telegram-Bot-Api-Secret-Token", "")
        if not expected or not secrets.compare_digest(expected.encode(), provided.encode()):
            raise HTTPException(403, "Invalid webhook secret")
        headers["X-Telegram-Bot-Api-Secret-Token"] = provided
        limit = 262144
    else:
        match = re.fullmatch(r"/api/v1/telegram/experience/(user|admin)/(session|screen|preferences|disconnect|config)", route)
        if match and request.method in API_METHODS[match[2]] and not (match[1] == "admin" and match[2] == "disconnect"):
            target = BACKEND + route
            for name in ["authorization", "cookie", "x-xsrf-token", "origin"]:
                if name in request.headers:
                    headers[name] = request.headers[name]
        elif request.method in {"GET", "HEAD"}:
            file = static_file(route)
            if file and file.is_file():
                content = b"" if request.method == "HEAD" else file.read_bytes()
                return Response(content, media_type=mimetypes.guess_type(str(file))[0] or "application/octet-stream", headers={
                    "Cache-Control": "no-store" if file.suffix == ".html" else "public, max-age=3600",
                    "Content-Security-Policy": "default-src 'self'; script-src 'self' https://telegram.org; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors https://web.telegram.org https://*.telegram.org",
                    "Referrer-Policy": "no-referrer", "X-Content-Type-Options": "nosniff",
                    "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
                })
    if target is None:
        raise HTTPException(404, "Not found")
    body = bytearray()
    async for chunk in request.stream():
        body.extend(chunk)
        if len(body) > limit:
            raise HTTPException(413, "Request too large")
    headers["content-type"] = "application/json"
    headers["accept"] = "application/json"
    try:
        result = await request.app.state.client.request(request.method, target, params=request.query_params,
                                                       content=bytes(body), headers=headers)
    except httpx.HTTPError as exc:
        raise HTTPException(503, "Temporarily unavailable") from exc
    # No upstream redirect, debug headers, or internal endpoint is exposed.
    response = Response(result.content, status_code=result.status_code,
                        media_type="application/json", headers={"Cache-Control": "no-store", "X-Content-Type-Options": "nosniff"})
    if route not in WEBHOOKS:
        for cookie in result.headers.get_list("set-cookie"):
            response.headers.append("set-cookie", cookie)
    return response

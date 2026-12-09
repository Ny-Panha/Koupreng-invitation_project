"""Loopback gateway for temporary live tests. Exposes only two POST webhook routes."""
import json
import secrets
from datetime import UTC, datetime
from pathlib import Path

import httpx
from dotenv import dotenv_values
from fastapi import FastAPI, HTTPException, Request, Response

ROOT = Path(__file__).resolve().parents[2]
CACHE = ROOT / ".cache/live-telegram"
config = dotenv_values(ROOT / ".env")
app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
ROUTES = {
    "user": ("http://127.0.0.1:8080/api/v1/telegram/user/webhook", "TELEGRAM_USER_WEBHOOK_SECRET"),
    "admin": ("http://127.0.0.1:8000/telegram/webhook", "TELEGRAM_ADMIN_WEBHOOK_SECRET"),
}


async def relay(bot: str, request: Request):
    target, setting = ROUTES[bot]
    secret = config.get(setting) or ""
    supplied = request.headers.get("X-Telegram-Bot-Api-Secret-Token", "")
    if not secret or not secrets.compare_digest(secret.encode(), supplied.encode()):
        raise HTTPException(403, "Invalid webhook secret")
    body = await request.body()
    if len(body) > 256 * 1024:
        raise HTTPException(413, "Update too large")
    try:
        update = json.loads(body)
    except ValueError as exc:
        raise HTTPException(400, "Invalid JSON") from exc
    if not isinstance(update, dict):
        raise HTTPException(400, "Invalid update")
    message = update.get("message", {})
    if not isinstance(message, dict):
        raise HTTPException(400, "Invalid message")
    sender = message.get("from", {})
    chat = message.get("chat", {})
    if not all(isinstance(value, dict) for value in (message, sender, chat)):
        raise HTTPException(400, "Invalid message")
    text = message.get("text") or ""
    if not isinstance(text, str):
        raise HTTPException(400, "Invalid message text")
    CACHE.mkdir(parents=True, exist_ok=True)
    # Authenticated update metadata only: no bank text, link challenges, or credentials.
    with (CACHE / "received-updates.jsonl").open("a", encoding="utf-8") as log:
        original = message.get("reply_to_message") or {}
        original_sender = original.get("from") or {} if isinstance(original, dict) else {}
        log.write(json.dumps({"at": datetime.now(UTC).isoformat(), "bot": bot,
                              "update_id": update.get("update_id"), "chat_id": chat.get("id"),
                              "sender_id": sender.get("id"), "is_bot": sender.get("is_bot"),
                              "reply_sender_id": original_sender.get("id") if isinstance(original_sender, dict) else None,
                              "reply_sender_username": original_sender.get("username") if isinstance(original_sender, dict) else None,
                              "reply_sender_is_bot": original_sender.get("is_bot") if isinstance(original_sender, dict) else None,
                              "command": text.split(" ")[0][:32] if text.startswith("/") else None}) + "\n")
    handshake = CACHE / "handshake.txt"
    if (bot == "admin" and handshake.exists() and message.get("text") == handshake.read_text().strip()
            and chat.get("type") == "private" and type(chat.get("id")) is int
            and chat.get("id") == sender.get("id") and sender.get("is_bot") is False):
        (CACHE / "authorized-test-account.json").write_text(
            json.dumps({"id": sender["id"], "update_id": update.get("update_id")}), encoding="utf-8")
        return {"method": "sendMessage", "chat_id": sender["id"],
                "text": "Koupreng QA: test account identified. No payment or subscription was activated."}
    try:
        async with httpx.AsyncClient(timeout=20) as client:
            result = await client.post(target, content=body,
                                       headers={"Content-Type": "application/json",
                                                "X-Telegram-Bot-Api-Secret-Token": supplied})
    except httpx.HTTPError as exc:
        raise HTTPException(503, "Webhook upstream unavailable") from exc
    with (CACHE / "webhook-responses.jsonl").open("a", encoding="utf-8") as log:
        log.write(json.dumps({"bot": bot, "update_id": update.get("update_id"),
                              "status": result.status_code}) + "\n")
    return Response(result.content, status_code=result.status_code, media_type="application/json")


@app.post("/telegram/user/webhook")
async def user(request: Request):
    return await relay("user", request)


@app.post("/telegram/admin/webhook")
async def admin(request: Request):
    return await relay("admin", request)

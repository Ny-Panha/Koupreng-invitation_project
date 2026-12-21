"""Inspect configured bots without printing credentials or changing webhooks."""
import json
from pathlib import Path

import httpx
from dotenv import dotenv_values

ROOT = Path(__file__).resolve().parents[2]
CACHE = ROOT / ".cache/live-telegram"


def main():
    config = {**dotenv_values(ROOT / "apps/telegram-bot/.env"), **dotenv_values(ROOT / ".env")}
    CACHE.mkdir(parents=True, exist_ok=True)
    snapshot = {}
    with httpx.Client(timeout=20) as client:
        for label, key in [("user", "TELEGRAM_BOT_TOKEN"), ("admin", "TELEGRAM_ADMIN_BOT_TOKEN")]:
            token = config.get(key)
            if not token:
                print(json.dumps({"bot": label, "status": "MISSING_TOKEN"}))
                continue
            snapshot[label] = {}
            for method in ["getMe", "getWebhookInfo", "getMyCommands"]:
                try:
                    response = client.post(f"https://api.telegram.org/bot{token}/{method}")
                    data = response.json()
                except (httpx.HTTPError, ValueError) as exc:
                    print(json.dumps({"bot": label, "method": method, "error": type(exc).__name__}))
                    continue
                result = data.get("result", {})
                snapshot[label][method] = data
                if method == "getWebhookInfo" and isinstance(result, dict):
                    result = {**result, "url_configured": bool(result.get("url"))}
                    result.pop("url", None)
                print(json.dumps({"bot": label, "method": method, "http": response.status_code,
                                  "ok": data.get("ok"), "result": result,
                                  "description": data.get("description")}, ensure_ascii=True))
    # Local ignored evidence; never overwrite the initial webhook snapshot on reruns.
    original = CACHE / "original-webhooks.json"
    initial = json.loads(original.read_text(encoding="utf-8")) if original.exists() else {}
    for label, current in snapshot.items():
        identity = current.get("getMe", {}).get("result", {}).get("id")
        old_identity = initial.get(label, {}).get("getMe", {}).get("result", {}).get("id")
        if identity and identity != old_identity:
            initial[label] = current
    original.write_text(json.dumps(initial, indent=2) + "\n", encoding="utf-8")
    (CACHE / "latest-probe.json").write_text(json.dumps(snapshot, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()

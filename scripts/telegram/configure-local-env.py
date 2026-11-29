"""Validate both Telegram identities and fill missing local bot configuration without printing secrets."""
import argparse
import json
from pathlib import Path
import re
import secrets

import httpx
from dotenv import dotenv_values, set_key

ROOT = Path(__file__).resolve().parents[2]
FILES = [ROOT / ".env", ROOT / "apps/telegram-bot/.env"]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--apply", action="store_true")
    args = parser.parse_args()
    values = {**dotenv_values(FILES[1]), **dotenv_values(FILES[0])}
    bots = {}
    with httpx.Client(timeout=15) as client:
        for context, key in [("user", "TELEGRAM_BOT_TOKEN"), ("admin", "TELEGRAM_ADMIN_BOT_TOKEN")]:
            token = values.get(key, "")
            if not re.fullmatch(r"[0-9]+:[A-Za-z0-9_-]{25,}", token or ""):
                raise RuntimeError("Missing or invalid " + key + "; set it securely in the local .env")
            result = client.post("https://api.telegram.org/bot" + token + "/getMe").json()
            if not result.get("ok"):
                raise RuntimeError(context + " bot identity verification failed")
            bots[context] = result["result"]
            print(context + " bot verified: @" + result["result"]["username"])
        if values["TELEGRAM_BOT_TOKEN"] == values["TELEGRAM_ADMIN_BOT_TOKEN"] or bots["user"]["id"] == bots["admin"]["id"]:
            raise RuntimeError("User and Admin bots must have distinct identities")
        defaults = {"TELEGRAM_BOT_USERNAME": bots["user"]["username"], "TELEGRAM_ADMIN_BOT_USERNAME": bots["admin"]["username"],
                    "TELEGRAM_EXPERIENCE_ENABLED": "true", "TELEGRAM_MINI_APP_ENABLED": "true", "TELEGRAM_CONFIGURE_COMMANDS": "false",
                    "TELEGRAM_GROUP_LOCALE": "km", "TELEGRAM_DAILY_RSVP_TIME": "08:00", "TELEGRAM_DAILY_RSVP_ENABLED": "true",
                    "TELEGRAM_BOT_HOST": "127.0.0.1", "TELEGRAM_BOT_PORT": "8000", "TELEGRAM_BOT_INTERNAL_URL": "http://127.0.0.1:8000",
                    "SPRING_API_BASE_URL": "http://127.0.0.1:8080", "ADMIN_FRONTEND_BASE_URL": "http://localhost:5174"}
        for context in ["user", "admin"]:
            key = "TELEGRAM_" + context.upper() + "_WEBHOOK_SECRET"
            if not values.get(key):
                token = values["TELEGRAM_BOT_TOKEN" if context == "user" else "TELEGRAM_ADMIN_BOT_TOKEN"]
                info = client.post("https://api.telegram.org/bot" + token + "/getWebhookInfo").json()
                if info.get("result", {}).get("url"):
                    raise RuntimeError("Existing " + context + " webhook secret is missing; preserve it before replacing any configuration")
                defaults[key] = secrets.token_urlsafe(36)
            elif not re.fullmatch(r"[A-Za-z0-9_-]{32,256}", values[key]):
                raise RuntimeError("Invalid existing " + key + "; it was not replaced")
        if values.get("TELEGRAM_USER_WEBHOOK_SECRET") and values.get("TELEGRAM_USER_WEBHOOK_SECRET") == values.get("TELEGRAM_ADMIN_WEBHOOK_SECRET"):
            raise RuntimeError("Existing webhook secrets must be distinct; no credentials were rotated")
        try:
            info = client.get("http://127.0.0.1:4040/api/tunnels").json()
            origins = [t["public_url"] for t in info.get("tunnels", []) if t.get("public_url", "").startswith("https://") and t.get("config", {}).get("addr", "").rstrip("/") == "http://127.0.0.1:8010"]
            if len(origins) == 1:
                defaults.update(TELEGRAM_USER_MINI_APP_URL=origins[0]+"/telegram", TELEGRAM_ADMIN_MINI_APP_URL=origins[0]+"/telegram/admin")
        except (httpx.HTTPError, ValueError):
            print("ngrok is not running; Run-Telegram.cmd will discover the temporary HTTPS URLs")
        updated = {key: value for key, value in defaults.items() if not values.get(key)}
        canonical = {**values, **updated}
        for key in ["TELEGRAM_ALLOWED_ADMIN_IDS", "TELEGRAM_ALLOWED_GROUP_IDS", "TELEGRAM_ALLOWED_PAYMENT_BOT_IDS", "ADMIN_PAYMENT_SECRET"]:
            if not canonical.get(key):
                raise RuntimeError("Missing " + key + "; numeric trust identities and shared backend credentials are never guessed")
        if any(str(canonical.get(key, "false")).lower() == "true" for key in ["AUTO_CONFIRM_TELEGRAM_DETECTED", "SUBSCRIPTION_PAYWAY_TELEGRAM_AUTO_SETTLE"]):
            raise RuntimeError("Automatic settlement is enabled in existing configuration; no silent change was made")
        sync_keys = {key for key in canonical if key.startswith("TELEGRAM_")} | {"ADMIN_PAYMENT_SECRET", "SPRING_API_BASE_URL", "ADMIN_FRONTEND_BASE_URL", "AUTO_CONFIRM_TELEGRAM_DETECTED", "SUBSCRIPTION_PAYWAY_TELEGRAM_AUTO_SETTLE"}
        changes = {}
        for file in FILES:
            current = dotenv_values(file)
            intended = {key: canonical[key] for key in sync_keys if canonical.get(key) is not None and current.get(key) != canonical[key]}
            # Spring's dev profile imports the root file as Java properties.
            # Quoted booleans/URLs are literal quotes there, unlike python-dotenv.
            if file == FILES[0] and file.exists():
                raw = file.read_text(encoding="utf-8")
                for key in sync_keys:
                    value = canonical.get(key)
                    if value and re.fullmatch(r"[A-Za-z0-9_./:@,?&=%+!~-]+", value) and re.search(r"^" + re.escape(key) + r"\s*=\s*['\"]", raw, re.MULTILINE):
                        intended[key] = value
            if args.apply:
                for key, value in intended.items():
                    plain = bool(re.fullmatch(r"[A-Za-z0-9_./:@,?&=%+!~-]+", value))
                    set_key(str(file), key, value, quote_mode="never" if plain else "always", encoding="utf-8")
            changes[str(file.relative_to(ROOT))] = sorted(intended)
        print(json.dumps({"applied": args.apply, "changed_key_names_only": changes, "tokens_distinct": True, "automatic_settlement": False}, ensure_ascii=True))


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        print("Configuration failed: " + (str(error) if isinstance(error, RuntimeError) else type(error).__name__ + "; credentials withheld"))
        raise SystemExit(1)

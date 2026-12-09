"""Inspect/apply/restore the explicitly approved temporary Telegram test entry points."""
import argparse
import json
from pathlib import Path
import re

import httpx
from dotenv import dotenv_values

ROOT = Path(__file__).resolve().parents[2]
CACHE = ROOT / ".cache/telegram-v7.1"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=["inspect", "apply", "restore"])
    args = parser.parse_args()
    config = dotenv_values(ROOT / ".env")
    original_path = CACHE / "original-telegram-settings.json"
    original = json.loads(original_path.read_text())
    contract = json.loads((ROOT / "contracts/telegram/v71.json").read_text(encoding="utf-8"))
    public = (CACHE / "public-url.txt").read_text().strip()
    if not re.fullmatch(r"https://[A-Za-z0-9.-]+", public):
        raise SystemExit("Invalid HTTPS ingress URL")
    with httpx.Client(timeout=20) as client:
        for context, key in [("user", "TELEGRAM_BOT_TOKEN"), ("admin", "TELEGRAM_ADMIN_BOT_TOKEN")]:
            def call(method, payload=None):
                result = client.post("https://api.telegram.org/bot" + config[key] + "/" + method, json=payload or {}).json()
                if not result.get("ok"):
                    raise RuntimeError(context + " " + method + " rejected; response withheld")
                return result.get("result")

            if args.action == "apply":
                if "commandScopes" not in original[context]:
                    original[context]["commandScopes"] = {locale: call("getMyCommands", {"language_code": locale}) for locale in ["", "km", "en"]}
                    original_path.write_text(json.dumps(original, indent=2), encoding="utf-8")
                for locale in ["", "km", "en"]:
                    labels = contract["locales"][locale or "km"]
                    commands = [{"command": command, "description": (contract.get("icons", {}).get(action, "")+" "+labels[action]).strip()[:256]} for command, action in contract[context+"Commands"].items()]
                    call("setMyCommands", {"commands": commands, "language_code": locale})
                path = "/telegram/admin" if context == "admin" else "/telegram"
                call("setChatMenuButton", {"menu_button": {"type": "web_app", "text": contract["locales"]["km"]["openApp"], "web_app": {"url": public + path}}})
                call("setWebhook", {"url": public+"/telegram/"+context+"/webhook", "secret_token": config["TELEGRAM_"+context.upper()+"_WEBHOOK_SECRET"],
                                    "allowed_updates": ["message", "edited_message", "channel_post", "edited_channel_post", "callback_query"], "drop_pending_updates": False})
            elif args.action == "restore":
                for locale, commands in original[context].get("commandScopes", {}).items():
                    call("deleteMyCommands", {"language_code": locale})
                    if commands:
                        call("setMyCommands", {"commands": commands, "language_code": locale})
                call("setChatMenuButton", {"menu_button": original[context]["getChatMenuButton"]["result"]})
                webhook = original[context]["getWebhookInfo"]["result"]
                if webhook.get("url"):
                    secret_key = "TELEGRAM_WEBHOOK_SECRET" if webhook["url"].endswith("/telegram/webhook") else "TELEGRAM_"+context.upper()+"_WEBHOOK_SECRET"
                    if not config.get(secret_key):
                        raise RuntimeError("Original webhook secret unavailable; refusing restoration without it")
                    call("setWebhook", {"url": webhook["url"], "secret_token": config[secret_key], "drop_pending_updates": False,
                                        "allowed_updates": webhook.get("allowed_updates", []), "max_connections": webhook.get("max_connections", 40)})
                else:
                    call("deleteWebhook", {"drop_pending_updates": False})
            info = call("getWebhookInfo")
            menu = call("getChatMenuButton")
            print(json.dumps({"bot": context, "action": args.action, "webhook_configured": bool(info.get("url")),
                              "pending_updates": info.get("pending_update_count"), "menu": menu.get("type")}))


if __name__ == "__main__":
    main()

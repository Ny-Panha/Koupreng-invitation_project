"""Validate and synchronize Koupreng's canonical Telegram UI contract."""
import argparse
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / "contracts/telegram/v71.json"
TARGETS = [
    "apps/backend/src/main/resources/telegram/v71.json",
    "apps/telegram-bot/v71/catalog.generated.json",
    "apps/frontend-user/src/features/telegram/catalog.generated.json",
    "apps/frontend-admin/src/features/telegram/catalog.generated.json",
]


def validate(data):
    km, en = data["locales"]["km"], data["locales"]["en"]
    if set(km) != set(en):
        raise ValueError("Locale keys differ: " + str(set(km) ^ set(en)))
    for key in km:
        if not km[key].strip() or not en[key].strip():
            raise ValueError("Empty translation: " + key)
        if not any('\u1780' <= char <= '\u17ff' for char in km[key]) and key != "language.en" and re.sub(r"\{\w+\}", "", km[key]).strip():
            raise ValueError("Khmer translation missing Unicode text: " + key)
        if set(re.findall(r"\{(\w+)\}", km[key])) != set(re.findall(r"\{(\w+)\}", en[key])):
            raise ValueError("Interpolation mismatch: " + key)
    for context in ["user", "admin"]:
        actions = data[context + "Actions"]
        if len(actions) != len(set(actions)):
            raise ValueError("Duplicate action")
        for command, action in data[context + "Commands"].items():
            if not re.fullmatch(r"[a-z0-9_]{1,32}", command) or action not in en:
                raise ValueError("Invalid command mapping: " + command)
        if any(action not in en for action in actions):
            raise ValueError("Missing menu label")
    for status in data["statusMap"].values():
        if "status." + status not in en:
            raise ValueError("Missing status label: " + status)
    for action, icon in data.get("icons", {}).items():
        if action not in en or not icon or '?' in icon:
            raise ValueError("Invalid native icon: " + action)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    raw = SOURCE.read_bytes()
    data = json.loads(raw)
    validate(data)
    for name in TARGETS:
        target = ROOT / name
        if args.check:
            if not target.exists() or target.read_bytes() != raw:
                raise SystemExit("Generated contract differs: " + name)
        else:
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(raw)
    for context in ["user", "admin"]:
        for name in ["MiniApp.jsx", "runtime.js", "mini-app.css", "MiniApp.test.jsx"]:
            source = ROOT / "contracts/telegram/ui" / name
            target = ROOT / f"apps/frontend-{context}/src/features/telegram" / name
            if args.check:
                if target.read_bytes() != source.read_bytes():
                    raise SystemExit("Generated Telegram UI differs: " + str(target))
            else:
                target.write_bytes(source.read_bytes())
    print(f"Telegram contract {data['version']}: {len(data['locales']['en'])} keys per locale; four runtimes synchronized")


if __name__ == "__main__":
    main()

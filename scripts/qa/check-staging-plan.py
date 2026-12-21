"""Validate a non-secret Koupreng staging plan without contacting the target."""

import argparse
import json
import re
from pathlib import Path
from urllib.parse import urlsplit

ORIGINS = ("user_origin", "admin_origin")
RESOURCES = ("mysql", "redis", "media", "backups", "secrets_scope")
IDENTITY_FIELDS = ORIGINS + RESOURCES
RESOURCE_ID = re.compile(r"[a-zA-Z0-9][a-zA-Z0-9._:/@-]{0,255}")
SHA = re.compile(r"[0-9a-f]{40}")
DNS_HOST = re.compile(r"[a-z0-9-]+(?:\.[a-z0-9-]+)+", re.IGNORECASE)


def normalize_origin(value):
    if not isinstance(value, str) or any(c.isspace() for c in value):
        return None
    try:
        url = urlsplit(value)
        if (
            url.scheme == "https"
            and DNS_HOST.fullmatch(url.hostname or "")
            and not url.netloc.endswith(":")
            and not url.username
            and url.password is None
            and "@" not in url.netloc
            and url.path in ("", "/")
            and not url.query
            and not url.fragment
            and url.port in (None, 443)
        ):
            return url.hostname.lower()
    except ValueError:
        return None
    return None


def collect_identities(section, value, problems):
    if not isinstance(value, dict) or set(value) != set(IDENTITY_FIELDS):
        problems.append(f"{section} must declare exactly {', '.join(IDENTITY_FIELDS)}.")
        return {}
    identities = {}
    for field in ORIGINS:
        hostname = normalize_origin(value[field])
        if not hostname:
            problems.append(f"{section}.{field} must be a bare HTTPS DNS origin on port 443.")
        else:
            identities[field] = hostname
    if set(ORIGINS).issubset(identities) and identities["user_origin"] == identities["admin_origin"]:
        problems.append(f"{section} needs distinct User and Admin origins.")
    for field in RESOURCES:
        identity = value[field]
        if not isinstance(identity, str) or not RESOURCE_ID.fullmatch(identity) or "://" in identity:
            problems.append(f"{section}.{field} must be a non-secret resource identifier, without a URL.")
        else:
            identities[field] = identity.casefold()
    return identities


def check_plan(plan):
    if not isinstance(plan, dict) or set(plan) != {
        "commit", "staging", "production", "mysql_version", "payment_mode", "telegram_mode"
    }:
        return ["Expected commit, staging, production, mysql_version, payment_mode and telegram_mode."]

    problems = []
    if not isinstance(plan["commit"], str) or not SHA.fullmatch(plan["commit"]):
        problems.append("commit must be the full lowercase Git SHA of the candidate.")
    staging = collect_identities("staging", plan["staging"], problems)
    production = collect_identities("production", plan["production"], problems)
    production_hosts = {production[field] for field in ORIGINS if field in production}
    for field in ORIGINS:
        if field in staging and staging[field] in production_hosts:
            problems.append(f"staging.{field} matches a production origin.")
    for field in RESOURCES:
        if field in staging and staging[field] == production.get(field):
            problems.append(f"staging.{field} matches the production resource.")
    if not isinstance(plan["mysql_version"], str) or not re.fullmatch(r"8\.4(?:\.\d+)?", plan["mysql_version"]):
        problems.append("The rehearsal targets MySQL Server 8.4 LTS with Connector/J 26.10.0.")
    if plan["payment_mode"] != "fixture-only":
        problems.append("payment_mode must be fixture-only.")
    if plan["telegram_mode"] not in ("disabled", "mock"):
        problems.append("telegram_mode must be disabled or mock.")
    return problems


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("plan", type=Path, help="path to the non-secret candidate JSON")
    args = parser.parse_args()
    try:
        problems = check_plan(json.loads(args.plan.read_text(encoding="utf-8-sig")))
    except (OSError, UnicodeError, ValueError):
        print("BLOCKED: a readable non-secret staging plan JSON is required.")
        return 1
    for problem in problems:
        print(f"BLOCKED: {problem}")
    if problems:
        return 1
    print("Staging plan declarations passed. Verify deployed isolation and obtain owner approval separately.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

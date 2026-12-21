"""Shared implementation for the two double-click Windows launchers. No shell-built commands."""
import argparse
from datetime import datetime, timezone
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import socket
import subprocess
import sys
import time
import urllib.error
import urllib.request
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[2]
CACHE = ROOT / ".cache/launchers"
STATE = CACHE / "services.json"
NS = "http://maven.apache.org/POM/4.0.0"
PYTHON = ROOT / "apps/telegram-bot/.venv/Scripts/python.exe"


def env_file(path):
    """Use python-dotenv after bootstrap; never execute .env as shell code."""
    from dotenv import dotenv_values
    return {key: value for key, value in dotenv_values(path).items() if value is not None}


def bootstrap(allow_install=True):
    try:
        import dotenv  # noqa: F401
        import httpx  # noqa: F401
        import uvicorn  # noqa: F401
    except ImportError:
        if not allow_install:
            raise RuntimeError("Python dependencies are missing. Run the launcher with start to install them.")
        run([str(PYTHON), "-m", "pip", "install", "-r", str(ROOT / "apps/telegram-bot/requirements.txt")], "python-setup")


def read_state():
    return json.loads(STATE.read_text()) if STATE.exists() else {}


def write_state(state):
    CACHE.mkdir(parents=True, exist_ok=True)
    STATE.write_text(json.dumps(state, indent=2))


def run(command, name, cwd=ROOT, env=None):
    CACHE.mkdir(parents=True, exist_ok=True)
    print("  Running " + name + " ...", flush=True)
    with (CACHE / (name + ".log")).open("w", encoding="utf-8") as log:
        result = subprocess.run(command, cwd=cwd, env=env, stdout=log, stderr=subprocess.STDOUT)
    if result.returncode:
        raise RuntimeError(name + " failed. Inspect .cache/launchers/" + name + ".log locally.")


def listening(port):
    with socket.socket() as probe:
        probe.settimeout(1)
        return probe.connect_ex(("127.0.0.1", port)) == 0


def wait_closed(port, timeout=15):
    deadline = time.monotonic() + timeout
    while listening(port) and time.monotonic() < deadline:
        time.sleep(0.2)
    if listening(port):
        raise RuntimeError("Port :" + str(port) + " remains occupied after the owned service stopped; no unrelated process was killed")


def request(url):
    with urllib.request.urlopen(url, timeout=4) as result:
        return result.status, result.read()


def wait_ready(url, process=None, timeout=120):
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        if process and process.poll() is not None:
            raise RuntimeError("Service exited before readiness. Inspect its local launcher log.")
        try:
            status, _ = request(url)
            if status == 200:
                return
        except (OSError, urllib.error.URLError):
            pass
        time.sleep(1)
    raise RuntimeError("Readiness timed out: " + url)


def tunnel_url(timeout=30):
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        _, body = request("http://127.0.0.1:4040/api/tunnels")
        tunnels = [item for item in json.loads(body).get("tunnels", []) if item["public_url"].startswith("https://") and item["config"]["addr"].rstrip("/") in {"http://127.0.0.1:8010", "http://localhost:8010"}]
        if len(tunnels) == 1:
            return tunnels[0]["public_url"]
        time.sleep(1)
    raise RuntimeError("No unique HTTPS tunnel to the restricted gateway; existing ngrok left unchanged")


def process_record(pid):
    code = "$p=Get-CimInstance Win32_Process -Filter 'ProcessId=" + str(int(pid)) + "';if($p){[pscustomobject]@{pid=$p.ProcessId;created=$p.CreationDate.ToUniversalTime().ToString('o');command=$p.CommandLine}|ConvertTo-Json -Compress}"
    value = subprocess.run(["powershell.exe", "-NoProfile", "-Command", code], capture_output=True, text=True)
    return json.loads(value.stdout) if value.stdout.strip() else None


def stop_owned(record):
    current = process_record(record["pid"])
    if not current or current["created"] != record.get("created"):
        return False
    if hashlib.sha256(current["command"].encode()).hexdigest() != record.get("command_hash"):
        return False
    # This PID's creation time and command match the process this runner created.
    result = subprocess.run(["taskkill.exe", "/PID", str(record["pid"]), "/T", "/F"], capture_output=True)
    if result.returncode:
        raise RuntimeError("An owned service could not be stopped; it remains recorded for retry")
    return True


def start(name, command, cwd, env, port, url, state):
    if listening(port):
        wait_ready(url, timeout=12)
        print("  Reusing " + name + " on :" + str(port))
        return
    with (CACHE / (name + ".log")).open("a", encoding="utf-8") as log:
        child = subprocess.Popen(command, cwd=cwd, env=env, stdout=log, stderr=subprocess.STDOUT,
                                 creationflags=subprocess.CREATE_NO_WINDOW)
    record = process_record(child.pid)
    if not record:
        raise RuntimeError(name + " could not be inspected after launch")
    state[name] = {"pid": child.pid, "created": record["created"], "command_hash": hashlib.sha256(record["command"].encode()).hexdigest()}
    write_state(state)
    wait_ready(url, child)
    print("  Ready: " + name + " :" + str(port), flush=True)


def prepare_backend(env):
    ET.register_namespace("", NS)
    tree = ET.parse(ROOT / "apps/backend/pom.xml")
    build = tree.getroot().find(f"{{{NS}}}build")
    folder = CACHE / "maven"
    folder.mkdir(parents=True, exist_ok=True)
    for tag, path in [("directory", folder / "target"), ("sourceDirectory", ROOT / "apps/backend/src/main/java")]:
        ET.SubElement(build, f"{{{NS}}}{tag}").text = path.as_posix()
    resource = ET.SubElement(ET.SubElement(build, f"{{{NS}}}resources"), f"{{{NS}}}resource")
    ET.SubElement(resource, f"{{{NS}}}directory").text = (ROOT / "apps/backend/src/main/resources").as_posix()
    pom = folder / "pom.xml"
    tree.write(pom, encoding="utf-8", xml_declaration=True)
    classpath = folder / "classpath.txt"
    run([str(ROOT / "apps/backend/mvnw.cmd"), "-q", "-f", str(pom), "-DskipTests", "compile", "dependency:build-classpath", "-Dmdep.outputFile=" + str(classpath)], "backend-build", env=env)
    return str(folder / "target/classes") + os.pathsep + classpath.read_text().strip()


def database(env):
    match = re.match(r"jdbc:mysql://(localhost|127\.0\.0\.1)(?::(\d+))?/", env.get("DB_URL", ""))
    if not match:
        raise RuntimeError("Set DB_URL to the existing local MySQL database in root .env. Remote databases are not started by this local runner.")
    port = int(match[2] or 3306)
    if not listening(port):
        code = "$s=@(Get-Service -Name 'MySQL*' -ErrorAction SilentlyContinue);if($s.Count -ne 1){exit 2};Start-Service -Name $s[0].Name -ErrorAction Stop"
        result = subprocess.run(["powershell.exe", "-NoProfile", "-Command", code], capture_output=True)
        if result.returncode:
            raise RuntimeError("Start your local MySQL service, then run again. No database or volume was removed.")
        deadline = time.monotonic() + 20
        while not listening(port) and time.monotonic() < deadline:
            time.sleep(1)
        if not listening(port):
            raise RuntimeError("MySQL did not become ready")


def npm_install(app):
    folder = ROOT / "apps" / app
    if not (folder / "node_modules/vite/bin/vite.js").exists():
        run([shutil.which("npm.cmd"), "ci"], app + "-install", cwd=folder)


def configure_remote(env, state, restore=False):
    import httpx
    path = CACHE / "telegram-original.json"
    contract = json.loads((ROOT / "contracts/telegram/v71.json").read_text(encoding="utf-8"))
    snapshot = json.loads(path.read_text()) if path.exists() else {}
    with httpx.Client(timeout=20) as client:
        for context, key in [("user", "TELEGRAM_BOT_TOKEN"), ("admin", "TELEGRAM_ADMIN_BOT_TOKEN")]:
            def call(method, data=None):
                value = client.post("https://api.telegram.org/bot" + env[key] + "/" + method, json=data or {}).json()
                if not value.get("ok"):
                    raise RuntimeError(context + " " + method + " rejected; credentials withheld")
                return value.get("result")
            if restore:
                if context not in snapshot:
                    continue
                original = snapshot[context]
                for locale, commands in original["commands"].items():
                    call("deleteMyCommands", {"language_code": locale})
                    if commands:
                        call("setMyCommands", {"language_code": locale, "commands": commands})
                call("setChatMenuButton", {"menu_button": original["menu"]})
                if original["webhook"].get("url"):
                    secret_name = "TELEGRAM_WEBHOOK_SECRET" if original["webhook"]["url"].endswith("/telegram/webhook") else "TELEGRAM_" + context.upper() + "_WEBHOOK_SECRET"
                    call("setWebhook", {"url": original["webhook"]["url"], "secret_token": env[secret_name], "drop_pending_updates": False,
                                        "allowed_updates": original["webhook"].get("allowed_updates", []), "max_connections": original["webhook"].get("max_connections", 40)})
                else:
                    call("deleteWebhook", {"drop_pending_updates": False})
                if call("getWebhookInfo").get("url", "") != original["webhook"].get("url", "") or call("getChatMenuButton") != original["menu"]:
                    raise RuntimeError("Original webhook/menu restoration could not be verified for " + context)
                print("  Restored " + context + " webhook and menu")
                continue
            call("getMe")
            if context not in snapshot:
                old = call("getWebhookInfo")
                secret_name = "TELEGRAM_WEBHOOK_SECRET" if old.get("url", "").endswith("/telegram/webhook") else "TELEGRAM_"+context.upper()+"_WEBHOOK_SECRET"
                if old.get("url") and not env.get(secret_name):
                    raise RuntimeError("Cannot restore the existing webhook secret; no changes made for " + context)
                snapshot[context] = {"webhook": old, "menu": call("getChatMenuButton"), "commands": {locale: call("getMyCommands", {"language_code": locale}) for locale in ["", "km", "en"]}}
                path.write_text(json.dumps(snapshot, indent=2), encoding="utf-8")
            for locale in ["", "km", "en"]:
                labels = contract["locales"][locale or "km"]
                commands = [{"command": command, "description": (contract["icons"].get(action, "")+" "+labels[action]).strip()} for command, action in contract[context+"Commands"].items()]
                call("setMyCommands", {"commands": commands, "language_code": locale})
            mini = env["TELEGRAM_ADMIN_MINI_APP_URL" if context == "admin" else "TELEGRAM_USER_MINI_APP_URL"]
            call("setChatMenuButton", {"menu_button": {"type": "web_app", "text": contract["locales"]["km"]["openApp"], "web_app": {"url": mini}}})
            call("setWebhook", {"url": state["public_url"]+"/telegram/"+context+"/webhook", "secret_token": env["TELEGRAM_"+context.upper()+"_WEBHOOK_SECRET"],
                                "allowed_updates": ["message", "edited_message", "callback_query", "channel_post", "edited_channel_post"], "drop_pending_updates": False})
            info = call("getWebhookInfo")
            if info.get("url") != state["public_url"]+"/telegram/"+context+"/webhook":
                raise RuntimeError("Webhook verification failed for " + context)
            print("  Connected " + context + " bot; pending updates " + str(info.get("pending_update_count", 0)))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mode", choices=["project", "telegram"])
    parser.add_argument("action", nargs="?", default="start", choices=["start", "stop", "check"])
    parser.add_argument("--qa", action="store_true", help="Use the existing isolated QA schema, leaving the configured app database untouched")
    args = parser.parse_args()
    CACHE.mkdir(parents=True, exist_ok=True)
    bootstrap(allow_install=args.action == "start")
    env = {**os.environ, **env_file(ROOT / "apps/telegram-bot/.env"), **env_file(ROOT / ".env")}
    state = read_state()
    # Processes from a previous laptop session may have gone away or their PIDs
    # may have been reused. A stale record never conveys ownership.
    for name, record in list(state.items()):
        if not isinstance(record, dict) or "pid" not in record:
            continue
        current = process_record(record["pid"])
        if not current or current["created"] != record.get("created") or hashlib.sha256(current["command"].encode()).hexdigest() != record.get("command_hash"):
            state.pop(name)
    if args.action == "stop":
        if args.mode == "telegram" or "public_url" in state:
            if (CACHE / "telegram-original.json").exists():
                configure_remote(env, state, restore=True)
                (CACHE / "telegram-original.json").replace(CACHE / ("telegram-restored-"+datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")+".json"))
        names = ["ngrok", "gateway", "bot"] + (["backend", "user", "admin"] if args.mode == "project" else [])
        for name in names:
            if name in state and stop_owned(state[name]):
                print("  Stopped owned " + name)
            state.pop(name, None)
        state.pop("public_url", None)
        write_state(state)
        return
    for command in ["java", "node", "npm.cmd"] + (["ngrok"] if args.mode == "telegram" else []):
        if not shutil.which(command):
            raise RuntimeError("Required command unavailable: " + command)
    if not (ROOT / ".env").exists():
        raise RuntimeError("Configure the existing root .env first; credentials are never generated or printed here")
    env.setdefault("SPRING_PROFILES_ACTIVE", "dev")
    env.update(SERVER_ADDRESS="127.0.0.1", AUTO_CONFIRM_TELEGRAM_DETECTED="false", SUBSCRIPTION_PAYWAY_TELEGRAM_AUTO_SETTLE="false", TELEGRAM_CONFIGURE_COMMANDS="false", MAVEN_OPTS="-Xmx256m", DEV_SAMPLE_DATA_ENABLED="false", FIRST_USER_ADMIN_ENABLED="false")
    env.setdefault("SPRING_JPA_DATABASE_PLATFORM", "org.hibernate.dialect.MySQLDialect")
    backend_port, user_port, admin_port = (int(env.get("QA_BACKEND_PORT", "28080")), int(env.get("QA_FRONTEND_USER_PORT", "25173")), int(env.get("QA_FRONTEND_ADMIN_PORT", "25174"))) if args.qa else (8080, 5173, 5174)
    if any(port<1024 or port>65535 for port in [backend_port,user_port,admin_port]) or len({backend_port,user_port,admin_port})!=3:
        raise RuntimeError("Local service ports must be distinct values between 1024 and 65535")
    profile = "qa" if args.qa else "configured"
    managed = any(isinstance(value, dict) and "pid" in value for value in state.values())
    if args.action == "start" and managed and state.get("profile", profile) != profile:
        raise RuntimeError("Another launcher profile is active. Stop it with Run-Project.cmd stop before changing database profiles.")
    env.update(SERVER_PORT=str(backend_port), BACKEND_PORT=str(backend_port), FRONTEND_USER_PORT=str(user_port), FRONTEND_ADMIN_PORT=str(admin_port),
               SPRING_API_BASE_URL=f"http://127.0.0.1:{backend_port}", FRONTEND_BASE_URL=f"http://localhost:{user_port}", ADMIN_FRONTEND_BASE_URL=f"http://localhost:{admin_port}")
    if args.qa:
        schema = json.loads((ROOT / ".cache/telegram-v7.1/session.json").read_text())["schema"]
        if not re.fullmatch(r"koupreng_telegram_qa_[a-f0-9]{32}", schema):
            raise RuntimeError("Invalid QA schema")
        env["DB_URL"] = f"jdbc:mysql://127.0.0.1:3306/{schema}?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC"
    if args.mode == "telegram":
        required = ["TELEGRAM_BOT_TOKEN", "TELEGRAM_BOT_USERNAME", "TELEGRAM_ADMIN_BOT_TOKEN", "TELEGRAM_USER_WEBHOOK_SECRET", "TELEGRAM_ADMIN_WEBHOOK_SECRET", "ADMIN_PAYMENT_SECRET", "TELEGRAM_ALLOWED_ADMIN_IDS", "TELEGRAM_ALLOWED_GROUP_IDS", "TELEGRAM_ALLOWED_PAYMENT_BOT_IDS"]
        missing = [key for key in required if not env.get(key)]
        if missing:
            raise RuntimeError("Missing configuration keys: " + ", ".join(missing))
        if env["TELEGRAM_BOT_TOKEN"] == env["TELEGRAM_ADMIN_BOT_TOKEN"] or env["TELEGRAM_USER_WEBHOOK_SECRET"] == env["TELEGRAM_ADMIN_WEBHOOK_SECRET"]:
            raise RuntimeError("User/Admin tokens and webhook secrets must be distinct")
        if any(not re.fullmatch(r"[A-Za-z0-9_-]{32,256}", env[key]) for key in ["TELEGRAM_USER_WEBHOOK_SECRET", "TELEGRAM_ADMIN_WEBHOOK_SECRET"]):
            raise RuntimeError("Both webhook secrets must contain 32-256 permitted characters")
    print("Koupreng " + args.mode + " runner | automatic payment settlement disabled")
    if args.action == "check":
        print("  Tools and required local configuration are available; no services or webhooks changed")
        for name, port in [("backend", backend_port), ("user", user_port), ("admin", admin_port), ("bot", 8000), ("gateway", 8010)]:
            print("  " + name + ": " + ("listening" if listening(port) else "stopped"))
        return
    database(env)
    state["profile"] = profile
    state["ports"] = {"backend":backend_port,"user":user_port,"admin":admin_port}
    for app in ["frontend-user", "frontend-admin"]:
        npm_install(app)
    if args.mode == "telegram":
        for app in ["frontend-user", "frontend-admin"]:
            run([shutil.which("npm.cmd"), "run", "build", "--", "--mode", "telegram"], app+"-mini-build", cwd=ROOT / "apps" / app, env=env)
        start("ngrok", [shutil.which("ngrok"), "http", "http://127.0.0.1:8010", "--inspect=false", "--log=stdout", "--log-format=json"], ROOT, env, 4040, "http://127.0.0.1:4040/api/tunnels", state)
        public = tunnel_url()
        state["public_url"] = public
        env.update(TELEGRAM_EXPERIENCE_ENABLED="true", TELEGRAM_MINI_APP_ENABLED="true", TELEGRAM_USER_MINI_APP_URL=public+"/telegram", TELEGRAM_ADMIN_MINI_APP_URL=public+"/telegram/admin",
                   CORS_ALLOWED_ORIGINS=f"http://localhost:{user_port},http://localhost:{admin_port},"+public, TELEGRAM_BOT_INTERNAL_URL="http://127.0.0.1:8000")
        for name in ["backend", "bot", "gateway"]:
            if name in state:
                if stop_owned(state[name]):
                    wait_closed({"backend": backend_port, "bot": 8000, "gateway": 8010}[name])
                state.pop(name)
        write_state(state)
    if args.qa and listening(backend_port) and "backend" not in state:
        raise RuntimeError("The dedicated QA backend port is occupied by an unowned service; refusing to mix database contexts")
    if not listening(backend_port):
        cp = prepare_backend(env)
        start("backend", [shutil.which("java"), "-Xmx384m", "-XX:MaxMetaspaceSize=256m", "-Dspring.devtools.restart.enabled=false", "-cp", cp, "com.koupreng.backend.BackendApplication"], ROOT / "apps/backend", env, backend_port, f"http://127.0.0.1:{backend_port}/api/health", state)
    else:
        wait_ready(f"http://127.0.0.1:{backend_port}/api/health", timeout=10)
        print("  Reusing existing backend; its current process configuration remains active")
    for name, app, port in [("user", "frontend-user", user_port), ("admin", "frontend-admin", admin_port)]:
        start(name, [shutil.which("node"), str(ROOT / "apps" / app / "node_modules/vite/bin/vite.js"), "--host", "127.0.0.1", "--port", str(port), "--strictPort"], ROOT / "apps" / app, env, port, "http://127.0.0.1:"+str(port), state)
    if args.mode == "telegram":
        for context, expected_url in [("user", env["TELEGRAM_USER_MINI_APP_URL"]), ("admin", env["TELEGRAM_ADMIN_MINI_APP_URL"])]:
            _, body = request(f"http://127.0.0.1:{backend_port}/api/v1/telegram/experience/{context}/config")
            current_config = json.loads(body)
            if not current_config.get("enabled") or current_config.get("miniUrl") != expected_url:
                raise RuntimeError("The existing backend has different Telegram URLs or flags. Restart it with the launcher before configuring webhooks.")
        start("bot", [str(PYTHON), "-m", "uvicorn", "main:app", "--host", "127.0.0.1", "--port", "8000", "--no-access-log"], ROOT / "apps/telegram-bot", env, 8000, "http://127.0.0.1:8000/health", state)
        start("gateway", [str(PYTHON), "-m", "uvicorn", "scripts.telegram.gateway:app", "--host", "127.0.0.1", "--port", "8010", "--no-access-log"], ROOT, env, 8010, "http://127.0.0.1:8010/telegram", state)
        for path in ["/api/v1/admin/users", "/actuator/env", "/docs", "/.env", "/@vite/client"]:
            try:
                request("http://127.0.0.1:8010" + path)
            except urllib.error.HTTPError as denied:
                if denied.code == 404:
                    continue
            raise RuntimeError("Restricted gateway verification failed; webhooks have not been replaced")
        configure_remote(env, state)
        print("  User Mini App: " + state["public_url"] + "/telegram")
        print("  Admin Mini App: " + state["public_url"] + "/telegram/admin")
        print("  Run-Telegram.cmd stop restores the captured webhook/menu settings.")
    write_state(state)
    print(f"  Backend: http://localhost:{backend_port} | User: http://localhost:{user_port} | Admin: http://localhost:{admin_port}")
    print("  Services continue running after this window closes. Logs: .cache/launchers/")


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        # Exceptions from HTTP libraries can embed bot tokens. Only our own RuntimeError text is printed.
        print("ERROR: " + (str(error) if isinstance(error, RuntimeError) else type(error).__name__ + "; inspect local configuration/logs"))
        sys.exit(1)

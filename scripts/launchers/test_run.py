import importlib.util
import json
from pathlib import Path
from unittest.mock import Mock

import httpx

spec = importlib.util.spec_from_file_location("koupreng_launcher", Path(__file__).with_name("run.py"))
launcher = importlib.util.module_from_spec(spec)
spec.loader.exec_module(launcher)


def test_running_service_is_reused_without_killing_or_starting(monkeypatch, tmp_path):
    monkeypatch.setattr(launcher, "listening", lambda _: True)
    ready = Mock()
    spawn = Mock()
    monkeypatch.setattr(launcher, "wait_ready", ready)
    monkeypatch.setattr(launcher.subprocess, "Popen", spawn)
    launcher.start("backend", ["java"], tmp_path, {}, 8080, "http://127.0.0.1:8080/api/health", {})
    ready.assert_called_once()
    spawn.assert_not_called()


def test_reused_pid_cannot_be_stopped(monkeypatch):
    monkeypatch.setattr(launcher, "process_record", lambda _: {"created": "different-process", "command": "unrelated"})
    kill = Mock()
    monkeypatch.setattr(launcher.subprocess, "run", kill)
    assert launcher.stop_owned({"pid": 123, "created": "old-process", "command_hash": "old"}) is False
    kill.assert_not_called()


def test_same_creation_time_but_changed_command_cannot_be_stopped(monkeypatch):
    monkeypatch.setattr(launcher, "process_record", lambda _: {"created": "same-time", "command": "unrelated"})
    kill = Mock()
    monkeypatch.setattr(launcher.subprocess, "run", kill)
    assert launcher.stop_owned({"pid": 123, "created": "same-time", "command_hash": "wrong"}) is False
    kill.assert_not_called()


def test_dotenv_values_are_data_and_never_executed(tmp_path):
    source = tmp_path / ".env"
    source.write_text("TELEGRAM_BOT_TOKEN='literal $(do-not-run) & quoted'\nDB_PASSWORD='a b # c'\n", encoding="utf-8")
    values = launcher.env_file(source)
    assert values["TELEGRAM_BOT_TOKEN"] == "literal $(do-not-run) & quoted"
    assert values["DB_PASSWORD"] == "a b # c"


def test_waits_until_ngrok_publishes_its_https_tunnel(monkeypatch):
    snapshots = iter([{"tunnels": []}, {"tunnels": [{"public_url": "https://fixture.example", "config": {"addr": "http://127.0.0.1:8010"}}]}])
    monkeypatch.setattr(launcher, "request", lambda _: (200, json.dumps(next(snapshots)).encode()))
    monkeypatch.setattr(launcher.time, "sleep", lambda _: None)
    assert launcher.tunnel_url() == "https://fixture.example"


def test_waits_for_old_socket_to_close_before_restarting_backend(monkeypatch):
    sequence = iter([True, True, False, False])
    monkeypatch.setattr(launcher, "listening", lambda _: next(sequence))
    monkeypatch.setattr(launcher.time, "sleep", lambda _: None)
    launcher.wait_closed(8080)


def test_temporary_webhooks_are_captured_restored_and_never_drop_updates(monkeypatch, tmp_path, capsys):
    monkeypatch.setattr(launcher, "CACHE", tmp_path)
    calls = []
    current = {"user": "https://original.example/user", "admin": ""}
    original = dict(current)
    tokens = {"user": "fixture-user-token", "admin": "fixture-admin-token"}

    def post(url, json=None):
        context = "user" if tokens["user"] in url else "admin"
        method = url.rsplit("/", 1)[-1]
        payload = json or {}
        calls.append((context, method, payload))
        result = True
        if method == "getMe":
            result = {"id": 1 if context == "user" else 2}
        elif method == "getWebhookInfo":
            result = {"url": current[context], "allowed_updates": ["message"], "pending_update_count": 1}
        elif method == "getChatMenuButton":
            result = {"type": "commands"}
        elif method == "getMyCommands":
            result = [{"command": "start", "description": "Original command"}]
        elif method == "setWebhook":
            current[context] = payload["url"]
        elif method == "deleteWebhook":
            current[context] = ""
        response = Mock()
        response.json.return_value = {"ok": True, "result": result}
        return response

    client = Mock()
    client.post.side_effect = post
    context_manager = Mock()
    context_manager.__enter__ = Mock(return_value=client)
    context_manager.__exit__ = Mock(return_value=False)
    monkeypatch.setattr(httpx, "Client", Mock(return_value=context_manager))
    env = {"TELEGRAM_BOT_TOKEN": tokens["user"], "TELEGRAM_ADMIN_BOT_TOKEN": tokens["admin"],
           "TELEGRAM_USER_WEBHOOK_SECRET": "user-secret", "TELEGRAM_ADMIN_WEBHOOK_SECRET": "admin-secret",
           "TELEGRAM_USER_MINI_APP_URL": "https://temporary.example/telegram", "TELEGRAM_ADMIN_MINI_APP_URL": "https://temporary.example/telegram/admin"}
    launcher.configure_remote(env, {"public_url": "https://temporary.example"})
    saved = json.loads((tmp_path / "telegram-original.json").read_text())
    assert saved["user"]["webhook"]["url"] == original["user"]
    launcher.configure_remote(env, {}, restore=True)
    assert current == original
    assert all(payload.get("drop_pending_updates") is False for _, method, payload in calls if method in {"setWebhook", "deleteWebhook"})
    text = capsys.readouterr().out
    assert tokens["user"] not in text and tokens["admin"] not in text and "user-secret" not in text

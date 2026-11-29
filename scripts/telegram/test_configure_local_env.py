import importlib.util
from pathlib import Path
from unittest.mock import Mock

import httpx
import pytest
from dotenv import dotenv_values

spec = importlib.util.spec_from_file_location("telegram_local_configuration", Path(__file__).with_name("configure-local-env.py"))
configuration = importlib.util.module_from_spec(spec)
spec.loader.exec_module(configuration)


@pytest.fixture
def fixture_config(monkeypatch, tmp_path):
    root = tmp_path / ".env"
    worker = tmp_path / "apps/telegram-bot/.env"
    worker.parent.mkdir(parents=True)
    root.write_text("\n".join([
        "DB_PASSWORD='unchanged unrelated database value'", "CUSTOM_FLAG=preserve",
        "TELEGRAM_BOT_TOKEN=11111111:" + "u" * 35,
        "TELEGRAM_ADMIN_BOT_TOKEN=22222222:" + "a" * 35,
        "TELEGRAM_USER_WEBHOOK_SECRET=" + "u" * 36,
        "TELEGRAM_ADMIN_WEBHOOK_SECRET=" + "a" * 36,
        "TELEGRAM_ALLOWED_ADMIN_IDS=123", "TELEGRAM_ALLOWED_GROUP_IDS=-1001",
        "TELEGRAM_ALLOWED_PAYMENT_BOT_IDS=42", "ADMIN_PAYMENT_SECRET=isolated-backend-shared-proof",
        "AUTO_CONFIRM_TELEGRAM_DETECTED=false", "SUBSCRIPTION_PAYWAY_TELEGRAM_AUTO_SETTLE=false",
    ]) + "\n", encoding="utf-8")
    worker.write_text("", encoding="utf-8")
    monkeypatch.setattr(configuration, "ROOT", tmp_path)
    monkeypatch.setattr(configuration, "FILES", [root, worker])
    client = Mock()

    def post(url, **_):
        response = Mock()
        if url.endswith("getWebhookInfo"):
            response.json.return_value = {"ok": True, "result": {"url": "https://existing.example/telegram/user/webhook"}}
        else:
            user = "11111111:" in url
            response.json.return_value = {"ok": True, "result": {"id": 1 if user else 2, "username": "user_fixture_bot" if user else "admin_fixture_bot"}}
        return response

    client.post.side_effect = post
    client.get.side_effect = httpx.ConnectError("no local ngrok fixture")
    manager = Mock()
    manager.__enter__ = Mock(return_value=client)
    manager.__exit__ = Mock(return_value=False)
    monkeypatch.setattr(httpx, "Client", Mock(return_value=manager))
    monkeypatch.setattr("sys.argv", ["configure-local-env.py", "--apply"])
    return root, worker, client


def test_fills_missing_settings_without_rotating_tokens_or_touching_database_credentials(fixture_config, capsys):
    root, worker, client = fixture_config
    before = dotenv_values(root)
    configuration.main()
    after = dotenv_values(root)
    assert after["TELEGRAM_EXPERIENCE_ENABLED"] == "true"
    assert after["TELEGRAM_CONFIGURE_COMMANDS"] == "false"
    assert after["DB_PASSWORD"] == before["DB_PASSWORD"]
    assert after["CUSTOM_FLAG"] == "preserve"
    assert "TELEGRAM_EXPERIENCE_ENABLED=true\n" in root.read_text()
    assert "SPRING_API_BASE_URL=http://127.0.0.1:8080\n" in root.read_text()
    printed = capsys.readouterr().out
    for name in ["TELEGRAM_BOT_TOKEN", "TELEGRAM_ADMIN_BOT_TOKEN", "TELEGRAM_USER_WEBHOOK_SECRET", "TELEGRAM_ADMIN_WEBHOOK_SECRET"]:
        assert after[name] == before[name] == dotenv_values(worker)[name]
        assert after[name] not in printed
    assert all("setWebhook" not in call.args[0] for call in client.post.call_args_list)


def test_root_quoted_flags_are_normalized_without_changing_decoded_values(fixture_config):
    root, _, _ = fixture_config
    root.write_text(root.read_text()+"TELEGRAM_EXPERIENCE_ENABLED='true'\nTELEGRAM_GROUP_LOCALE='km'\n")
    configuration.main()
    assert "TELEGRAM_EXPERIENCE_ENABLED=true\n" in root.read_text()
    assert "TELEGRAM_GROUP_LOCALE=km\n" in root.read_text()


def test_unknown_existing_webhook_secret_is_not_replaced(fixture_config):
    root, worker, _ = fixture_config
    original = root.read_text().replace("TELEGRAM_USER_WEBHOOK_SECRET=" + "u" * 36, "TELEGRAM_USER_WEBHOOK_SECRET=")
    root.write_text(original)
    with pytest.raises(RuntimeError, match="preserve it"):
        configuration.main()
    assert root.read_text() == original
    assert worker.read_text() == ""


def test_enabled_financial_settlement_is_reported_without_silent_edits(fixture_config):
    root, _, _ = fixture_config
    original = root.read_text().replace("SUBSCRIPTION_PAYWAY_TELEGRAM_AUTO_SETTLE=false", "SUBSCRIPTION_PAYWAY_TELEGRAM_AUTO_SETTLE=true")
    root.write_text(original)
    with pytest.raises(RuntimeError, match="no silent change"):
        configuration.main()
    assert root.read_text() == original

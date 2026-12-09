"""Authentication boundaries for privileged Telegram payment reconciliation."""

import asyncio
from unittest.mock import AsyncMock

import httpx
import pytest
from fastapi.testclient import TestClient

import main


@pytest.fixture(autouse=True)
def isolated_configuration(monkeypatch):
    main.PROCESSED_UPDATE_IDS.clear()
    monkeypatch.setattr(main, "TELEGRAM_BOT_TOKEN", "")
    monkeypatch.setattr(main, "TELEGRAM_WEBHOOK_SECRET", "test-webhook-secret")
    monkeypatch.setattr(main, "ADMIN_PAYMENT_SECRET", "test-internal-secret")
    monkeypatch.setattr(main, "TELEGRAM_ALLOWED_GROUP_IDS", {"-1001"})
    monkeypatch.setattr(main, "TELEGRAM_ALLOWED_ADMIN_IDS", {"999"})
    monkeypatch.setattr(main, "send_message", AsyncMock())
    monkeypatch.setattr(main, "post_to_backend", AsyncMock(return_value={"ok": True, "data": {}}))


@pytest.mark.parametrize("setting", ["TELEGRAM_WEBHOOK_SECRET", "ADMIN_PAYMENT_SECRET"])
@pytest.mark.parametrize("missing", ["", "   "])
def test_startup_rejects_missing_payment_security_configuration(monkeypatch, setting, missing):
    monkeypatch.setattr(main, setting, missing)
    register_commands = AsyncMock()
    monkeypatch.setattr(main, "set_bot_commands", register_commands)

    with pytest.raises(RuntimeError, match=setting), TestClient(main.app):
        pass

    register_commands.assert_not_awaited()


@pytest.mark.parametrize("failure", ["timeout", "rate_limit", "malformed", "rejected"])
def test_command_registration_outage_keeps_webhook_worker_healthy(monkeypatch, failure):
    monkeypatch.setattr(main, "TELEGRAM_EXPERIENCE_ENABLED", True)
    monkeypatch.setattr(main, "TELEGRAM_CONFIGURE_COMMANDS", True)
    monkeypatch.setattr(main, "ADMIN_BOT_ENABLED", False)
    monkeypatch.setattr(main, "TELEGRAM_BOT_TOKEN", "123:isolated_fixture")
    request = httpx.Request("POST", "https://api.telegram.org")
    failures = {
        "timeout": httpx.ReadTimeout("simulated outage"),
        "rate_limit": httpx.Response(429, request=request),
        "malformed": httpx.Response(200, text="[]", request=request),
        "rejected": httpx.Response(200, json={"ok": False}, request=request),
    }
    register = AsyncMock(side_effect=[failures[failure], httpx.Response(200, json={"ok": True}, request=request)])
    monkeypatch.setattr(httpx.AsyncClient, "post", register)

    with TestClient(main.app) as client:
        assert client.get("/health").json() == {"ok": True}

    assert [call.kwargs["json"]["language_code"] for call in register.await_args_list] == ["km", "en"]


@pytest.mark.parametrize("setting", ["TELEGRAM_WEBHOOK_SECRET", "ADMIN_PAYMENT_SECRET"])
def test_webhook_fails_closed_if_startup_is_bypassed(monkeypatch, setting):
    with TestClient(main.app) as client:
        # Configuration can also become invalid in a test or an embedded ASGI host.
        monkeypatch.setattr(main, setting, "")
        response = client.post("/telegram/webhook", json=privileged_update())

    assert response.status_code == 503
    main.post_to_backend.assert_not_awaited()
    assert not main.PROCESSED_UPDATE_IDS


@pytest.mark.parametrize("supplied", [None, "wrong-secret", "ខ្មែរ"])
def test_invalid_webhook_secret_cannot_confirm_a_forged_admin_payment(supplied):
    headers = {} if supplied is None else {"X-Telegram-Bot-Api-Secret-Token": supplied}
    # Direct request avoids HTTPX's ASCII-only header transport for the Unicode case.
    class Request:
        async def json(self):
            return privileged_update()

    request = Request()
    request.headers = headers
    with pytest.raises(main.HTTPException) as error:
        asyncio.run(main.telegram_webhook(request))

    assert error.value.status_code == 403
    main.post_to_backend.assert_not_awaited()
    assert not main.PROCESSED_UPDATE_IDS


def test_authenticated_webhook_cannot_settle_payments_and_health_stays_available():
    with TestClient(main.app) as client:
        assert client.get("/health").json() == {"ok": True}
        response = client.post(
            "/telegram/webhook",
            headers={"X-Telegram-Bot-Api-Secret-Token": "test-webhook-secret"},
            json=privileged_update(),
        )

    assert response.status_code == 200
    main.post_to_backend.assert_not_awaited()


def privileged_update():
    return {
        "update_id": 31001,
        "message": {
            "message_id": 22,
            "chat": {"id": -1001},
            "from": {"id": 999, "is_bot": False},
            "text": "/paid EVT260529001 0.01 SIM-0001",
        },
    }

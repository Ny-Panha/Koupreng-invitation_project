from unittest.mock import AsyncMock

import pytest

import main


@pytest.mark.parametrize("command", [
    "/start", "/help", "/status", "/payments", "/pending", "/review", "/stats", "/id", "/debug",
])
async def test_authorized_admin_navigation_works_in_private_chat(monkeypatch, command):
    monkeypatch.setattr(main, "ADMIN_BOT_ENABLED", True)
    monkeypatch.setattr(main, "TELEGRAM_ALLOWED_ADMIN_IDS", {"123"})
    monkeypatch.setattr(main, "TELEGRAM_ALLOWED_GROUP_IDS", {"-1001"})
    send = AsyncMock()
    backend = AsyncMock()
    monkeypatch.setattr(main, "send_message", send)
    monkeypatch.setattr(main, "post_to_backend", backend)
    await main.process_telegram_update({"message": {
        "message_id": 1, "chat": {"id": 123, "type": "private"},
        "from": {"id": 123, "is_bot": False}, "text": command,
    }})
    send.assert_awaited_once()
    backend.assert_not_awaited()


@pytest.mark.parametrize("sender,chat", [
    ({"id": 456, "is_bot": False}, {"id": 456, "type": "private"}),
    ({"id": 123, "is_bot": True}, {"id": 123, "type": "private"}),
    ({"id": 123, "is_bot": False}, {"id": 456, "type": "private"}),
    ({"id": 123, "is_bot": False}, {"id": -1002, "type": "supergroup"}),
])
async def test_admin_navigation_rejects_untrusted_context(monkeypatch, sender, chat):
    monkeypatch.setattr(main, "ADMIN_BOT_ENABLED", True)
    monkeypatch.setattr(main, "TELEGRAM_ALLOWED_ADMIN_IDS", {"123"})
    monkeypatch.setattr(main, "TELEGRAM_ALLOWED_GROUP_IDS", {"-1001"})
    send = AsyncMock()
    monkeypatch.setattr(main, "send_message", send)
    await main.process_telegram_update({"message": {
        "message_id": 1, "chat": chat, "from": sender, "text": "/status",
    }})
    send.assert_not_awaited()


@pytest.mark.parametrize("command", ["/paid EVT260529001 0.01", "/detect", "/confirm"])
async def test_private_admin_chat_cannot_supply_merchant_evidence(monkeypatch, command):
    monkeypatch.setattr(main, "ADMIN_BOT_ENABLED", True)
    monkeypatch.setattr(main, "TELEGRAM_ALLOWED_ADMIN_IDS", {"123"})
    monkeypatch.setattr(main, "TELEGRAM_ALLOWED_GROUP_IDS", {"-1001"})
    backend = AsyncMock()
    monkeypatch.setattr(main, "post_to_backend", backend)
    await main.process_telegram_update({"message": {
        "message_id": 1, "chat": {"id": 123, "type": "private"},
        "from": {"id": 123, "is_bot": False}, "text": command,
    }})
    backend.assert_not_awaited()

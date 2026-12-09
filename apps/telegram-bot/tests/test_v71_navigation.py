from unittest.mock import AsyncMock

import httpx
import pytest

import main


@pytest.mark.parametrize(
    "text", ["/start", "/menu", "/dashboard", "/transactions", "/reports", "/language", "/security"],
)
async def test_v71_commands_delegate_to_rbac_backend(monkeypatch, text):
    monkeypatch.setattr(main, "TELEGRAM_EXPERIENCE_ENABLED", True)
    monkeypatch.setattr(main, "ADMIN_BOT_ENABLED", True)
    reply = {"method": "sendMessage", "chat_id": 123, "text": "Localized backend response"}
    post = AsyncMock(return_value=httpx.Response(200, json=reply))
    monkeypatch.setattr(httpx.AsyncClient, "post", post)
    result = await main.process_telegram_update({"update_id": 7, "message": {
        "message_id": 1, "chat": {"id": 123, "type": "private"},
        "from": {"id": 123, "is_bot": False}, "text": text,
    }})
    assert result == reply
    assert post.call_args.args[0].endswith("/api/v1/internal/telegram/admin-update")
    assert "X-ADMIN-PAYMENT-SECRET" in post.call_args.kwargs["headers"]


@pytest.mark.parametrize("chat,sender,extra", [
    ({"id": -1001, "type": "supergroup"}, {"id": 123, "is_bot": False}, {}),
    ({"id": 123, "type": "private"}, {"id": 123, "is_bot": True}, {}),
    ({"id": 123, "type": "private"}, {"id": 456, "is_bot": False}, {}),
    ({"id": 123, "type": "private"}, {"id": 123, "is_bot": False}, {"forward_origin": {"type": "user"}}),
])
async def test_v71_private_data_never_delegated_for_untrusted_context(monkeypatch, chat, sender, extra):
    monkeypatch.setattr(main, "TELEGRAM_EXPERIENCE_ENABLED", True)
    monkeypatch.setattr(main, "ADMIN_BOT_ENABLED", True)
    post = AsyncMock()
    monkeypatch.setattr(httpx.AsyncClient, "post", post)
    await main.process_telegram_update({"update_id": 8, "message": {
        "message_id": 1, "chat": chat, "from": sender, "text": "/payments", **extra,
    }})
    post.assert_not_awaited()


async def test_v71_backend_outage_is_retryable(monkeypatch):
    monkeypatch.setattr(main, "TELEGRAM_EXPERIENCE_ENABLED", True)
    monkeypatch.setattr(main, "ADMIN_BOT_ENABLED", True)
    monkeypatch.setattr(httpx.AsyncClient, "post", AsyncMock(side_effect=httpx.ConnectError("offline")))
    with pytest.raises(main.HTTPException) as error:
        await main.process_telegram_update({"update_id": 9, "message": {
            "message_id": 1, "chat": {"id": 123, "type": "private"},
            "from": {"id": 123, "is_bot": False}, "text": "/payments",
        }})
    assert error.value.status_code == 503

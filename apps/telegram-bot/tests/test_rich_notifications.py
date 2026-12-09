from unittest.mock import AsyncMock

import httpx
import pytest

import main


async def test_internal_admin_notification_preserves_html_and_review_link(monkeypatch):
    monkeypatch.setattr(main, "ADMIN_PAYMENT_SECRET", "isolated-internal-proof")
    monkeypatch.setattr(main, "TELEGRAM_ALLOWED_GROUP_IDS", {"-1001"})
    monkeypatch.setattr(main, "DELIVERED_NOTIFICATION_IDS", main.OrderedDict())
    send = AsyncMock(return_value=True)
    monkeypatch.setattr(main, "send_message", send)
    markup = {"inline_keyboard": [[{"text": "Open Admin Dashboard", "url": "https://admin.example/payments"}]]}
    notification = main.PaymentNotification(
        notificationId="rich-admin-fixture", chatId="-1001", text="<b>Review required</b>",
        parseMode="HTML", replyMarkup=markup,
    )
    assert await main.payment_notification(notification, "isolated-internal-proof") == {"ok": True}
    send.assert_awaited_once_with("-1001", "<b>Review required</b>", parse_mode="HTML", reply_markup=markup)


async def test_telegram_transport_sends_formatting_without_changing_content(monkeypatch):
    monkeypatch.setattr(main, "TELEGRAM_BOT_TOKEN", "123:isolated_fixture")
    post = AsyncMock(return_value=httpx.Response(200, json={"ok": True}))
    monkeypatch.setattr(httpx.AsyncClient, "post", post)
    assert await main.send_message("-1001", "<b>Review</b>", parse_mode="HTML")
    assert post.call_args.kwargs["json"] == {"chat_id": "-1001", "text": "<b>Review</b>", "parse_mode": "HTML"}


def test_internal_formatting_does_not_allow_unknown_parse_modes():
    with pytest.raises(ValueError):
        main.PaymentNotification(notificationId="fixture", chatId="-1001", text="example", parseMode="untrusted-mode")

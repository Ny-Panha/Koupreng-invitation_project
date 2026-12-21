from unittest.mock import AsyncMock

import httpx
import pytest
from fastapi.testclient import TestClient

from scripts.qa import telegram_webhook_gateway as gateway


@pytest.fixture
def client(monkeypatch, tmp_path):
    monkeypatch.setattr(gateway, "CACHE", tmp_path)
    monkeypatch.setattr(gateway, "config", {
        "TELEGRAM_USER_WEBHOOK_SECRET": "fixture-user-secret",
        "TELEGRAM_ADMIN_WEBHOOK_SECRET": "fixture-admin-secret",
    })
    return TestClient(gateway.app)


@pytest.mark.parametrize("path", [
    "/", "/health", "/docs", "/openapi.json", "/api/v1/admin/users",
    "/internal/payment-notifications", "/actuator/env", "/telegram/webhook",
])
def test_gateway_exposes_no_other_routes(client, path):
    assert client.post(path, json={}).status_code == 404


@pytest.mark.parametrize("bot", ["user", "admin"])
def test_gateway_rejects_get_and_missing_or_wrong_secrets(client, bot):
    path = f"/telegram/{bot}/webhook"
    assert client.get(path).status_code == 405
    assert client.post(path, json={}).status_code == 403
    assert client.post(path, json={}, headers={"X-Telegram-Bot-Api-Secret-Token": "wrong"}).status_code == 403


@pytest.mark.parametrize("payload", [[], {"message": []}, {"message": {"text": ["/start"]}}])
def test_gateway_rejects_malformed_updates(client, payload):
    assert client.post("/telegram/admin/webhook", json=payload,
                       headers={"X-Telegram-Bot-Api-Secret-Token": "fixture-admin-secret"}).status_code == 400


def test_gateway_never_leaks_upstream_errors(client, monkeypatch):
    post = AsyncMock(side_effect=httpx.ConnectError("private upstream details"))
    monkeypatch.setattr(httpx.AsyncClient, "post", post)
    response = client.post("/telegram/admin/webhook", json={"update_id": 1},
                           headers={"X-Telegram-Bot-Api-Secret-Token": "fixture-admin-secret"})
    assert response.status_code == 503
    assert "private upstream details" not in response.text


def test_gateway_forwards_only_to_the_selected_local_webhook(client, monkeypatch):
    post = AsyncMock(return_value=httpx.Response(200, json={"ok": True}))
    monkeypatch.setattr(httpx.AsyncClient, "post", post)
    response = client.post("/telegram/user/webhook", json={"update_id": 1},
                           headers={"X-Telegram-Bot-Api-Secret-Token": "fixture-user-secret"})
    assert response.status_code == 200
    assert post.call_args.args[0] == "http://127.0.0.1:8080/api/v1/telegram/user/webhook"

import importlib.util
from pathlib import Path
from unittest.mock import AsyncMock

import httpx
import pytest
from fastapi.testclient import TestClient

spec = importlib.util.spec_from_file_location("v71_gateway", Path(__file__).with_name("gateway.py"))
gateway = importlib.util.module_from_spec(spec)
spec.loader.exec_module(gateway)


@pytest.mark.parametrize("path", ["/", "/.env", "/api/v1/admin/users", "/actuator/health", "/docs", "/swagger-ui/index.html", "/@vite/client", "/src/main.jsx", "/api/v1/internal/telegram/admin-update", "/api/v1/internal/subscription-payments/confirm", "/assets/index.js.map", "/uploads/private.png", "/fonts/../.env"])
def test_denies_unrelated_surfaces(path):
    with TestClient(gateway.app) as client:
        assert client.get(path).status_code == 404


@pytest.mark.parametrize("path", ["/telegram/user/webhook", "/telegram/admin/webhook"])
def test_secret_required_before_forwarding(path):
    with TestClient(gateway.app) as client:
        assert client.post(path, json={}).status_code == 403
        assert client.get(path).status_code == 405


def test_only_scoped_experience_api_is_forwarded():
    with TestClient(gateway.app) as client:
        gateway.app.state.client.request = AsyncMock(return_value=httpx.Response(401, json={"error": "Authentication required"}))
        result = client.get("/api/v1/telegram/experience/user/screen", headers={"Authorization": "Bearer fixture"})
        assert result.status_code == 401
        call = gateway.app.state.client.request.call_args
        assert call.args[1] == "http://127.0.0.1:8080/api/v1/telegram/experience/user/screen"
        assert call.kwargs["headers"]["authorization"] == "Bearer fixture"
        assert client.post("/api/v1/telegram/experience/admin/disconnect").status_code == 404


def test_oversized_session_is_rejected_before_backend():
    with TestClient(gateway.app) as client:
        assert client.post("/api/v1/telegram/experience/user/session", content=b"x" * 32769).status_code == 413

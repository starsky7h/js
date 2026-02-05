"""
Requirements:
- Verify settings endpoints return correct status codes.
- Ensure missing settings update returns 404 for authenticated user.
"""
import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.core.database import get_db
from app.core.security import get_current_user


@pytest.fixture
def client(test_db):
    async def override_get_db():
        yield test_db

    def override_get_current_user():
        return "test-user-id"

    app.dependency_overrides[get_db] = override_get_db
    app.dependency_overrides[get_current_user] = override_get_current_user

    with TestClient(app) as test_client:
        yield test_client

    app.dependency_overrides.clear()


def test_update_settings_returns_404_when_missing(client):
    payload = {
        "jira_type": "cloud",
        "jira_url": "https://example.atlassian.net",
        "email": "user@example.com",
        "token": "test-token"
    }

    response = client.put("/api/settings", json=payload)

    assert response.status_code == 404
    assert response.json()["detail"] == "Settings not found for user"

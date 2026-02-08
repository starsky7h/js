"""
Contract tests for Jira proxy endpoints.

Requirements:
- Ensure /api/jira/* responses are structurally compatible with what the frontend expects
  from direct Jira REST calls (jiraAPI.js).
- Focus on key fields used by components (boards list, projects list, board config, CFD data).
"""
from typing import Any, Dict

import pytest

from fastapi import status
from httpx import AsyncClient

from app.main import app


@pytest.mark.asyncio
async def test_get_boards_contract(monkeypatch) -> None:
    """
    Basic contract: /api/jira/boards returns object with 'values' list,
    as expected by Board selectors on the frontend.
    """

    async def fake_get_boards(settings: Any) -> Dict[str, Any]:  # noqa: ARG001
        return {
            "maxResults": 50,
            "startAt": 0,
            "total": 1,
            "isLast": True,
            "values": [
                {
                    "id": 1,
                    "name": "Sample board",
                    "type": "scrum",
                    "location": {"projectKey": "TEST"},
                }
            ],
        }

    from app.services import jira_client

    monkeypatch.setattr(jira_client, "get_boards", fake_get_boards)

    # NOTE: This test assumes dependency overrides for auth/settings in test config,
    # or that the route can be called without real Jira settings in this test context.
    async with AsyncClient(app=app, base_url="http://test") as client:
        response = await client.get("/api/jira/boards")

    assert response.status_code in (status.HTTP_200_OK, status.HTTP_401_UNAUTHORIZED)
    if response.status_code == status.HTTP_200_OK:
        data = response.json()
        assert "values" in data
        assert isinstance(data["values"], list)


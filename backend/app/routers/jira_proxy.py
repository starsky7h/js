"""
Requirements:
- Expose Jira-related operations via /api/jira/* endpoints for the frontend.
- Use SettingsService to obtain Jira credentials for the current user (no secrets on frontend).
- Keep JSON response shapes compatible with existing frontend expectations.
"""
from typing import Any, Dict, List
import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.jira_settings import JiraSettings
from app.repositories.settings_repository import SettingsRepository
from app.schemas.settings import JiraSettingsRequest
from app.services.settings_service import SettingsService
from app.services import jira_client


router = APIRouter(prefix="/api/jira", tags=["jira"])


def get_settings_service(db: AsyncSession = Depends(get_db)) -> SettingsService:
    """Dependency for getting SettingsService instance."""
    settings_repo = SettingsRepository(db)
    return SettingsService(settings_repo)


async def _get_user_settings_or_404(
    user_id: str,
    settings_service: SettingsService,
) -> JiraSettings:
    settings = await settings_service.get_settings(user_id)
    if settings is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Jira settings not found for user",
        )
    return settings


def _map_jira_error(exc: Exception) -> HTTPException:
    """
    Map JiraClient exceptions to HTTPException with codes
    that integrate with existing frontend error handling.
    """
    if isinstance(exc, jira_client.JiraAuthError):
        # Preserve 401/403 semantics depending on message content
        detail = str(exc) or "Authentication with JIRA failed"
        # Very simple heuristic: if 'forbidden' in message -> 403
        if "forbidden" in detail.lower():
            return HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=detail)
        return HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=detail)

    if isinstance(exc, jira_client.JiraNotFoundError):
        return HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc) or "Requested resource not found in JIRA",
        )

    if isinstance(exc, jira_client.JiraConnectivityError):
        # Use 502 to signal upstream connectivity issues
        return HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=str(exc),
        )

    return HTTPException(
        status_code=status.HTTP_502_BAD_GATEWAY,
        detail=str(exc) or "Unexpected error when calling JIRA",
    )


@router.get("/boards")
async def get_boards(
    current_user_id: str = Depends(get_current_user),
    settings_service: SettingsService = Depends(get_settings_service),
) -> Dict[str, Any]:
    """
    Get list of Jira boards for current user settings.

    Response structure mirrors Jira /rest/agile/1.0/board output.
    """
    settings = await _get_user_settings_or_404(current_user_id, settings_service)
    try:
        return await jira_client.get_boards(settings)
    except Exception as exc:  # noqa: BLE001
        raise _map_jira_error(exc) from exc


@router.get("/projects")
async def get_projects(
    current_user_id: str = Depends(get_current_user),
    settings_service: SettingsService = Depends(get_settings_service),
) -> Any:
    """
    Get Jira projects for current user.

    Response is whatever Jira returns from the first successful
    projects endpoint (see jira_client.get_projects).
    """
    settings = await _get_user_settings_or_404(current_user_id, settings_service)
    try:
        return await jira_client.get_projects(settings)
    except Exception as exc:  # noqa: BLE001
        raise _map_jira_error(exc) from exc


@router.get("/projects/{project_key}/boards")
async def get_project_boards(
    project_key: str,
    current_user_id: str = Depends(get_current_user),
    settings_service: SettingsService = Depends(get_settings_service),
) -> Dict[str, Any]:
    """
    Get boards for a specific Jira project.

    Response mirrors Jira agile/greenhopper board listing where possible.
    """
    settings = await _get_user_settings_or_404(current_user_id, settings_service)
    try:
        return await jira_client.get_project_boards(settings, project_key)
    except Exception as exc:  # noqa: BLE001
        raise _map_jira_error(exc) from exc


@router.get("/boards/{board_id}/config")
async def get_board_config(
    board_id: str,
    current_user_id: str = Depends(get_current_user),
    settings_service: SettingsService = Depends(get_settings_service),
) -> Dict[str, Any]:
    """
    Get full board configuration for Jira board (rapid view).

    Response mirrors /rest/greenhopper/1.0/xboard/config.json.
    """
    settings = await _get_user_settings_or_404(current_user_id, settings_service)
    try:
        return await jira_client.get_board_config(settings, board_id)
    except Exception as exc:  # noqa: BLE001
        raise _map_jira_error(exc) from exc


@router.get("/boards/{board_id}/edit-model")
async def get_edit_model_config(
    board_id: str,
    current_user_id: str = Depends(get_current_user),
    settings_service: SettingsService = Depends(get_settings_service),
) -> Dict[str, Any]:
    """
    Get edit model configuration for Jira board.

    Response mirrors /rest/greenhopper/1.0/rapidviewconfig/editmodel.json.
    """
    settings = await _get_user_settings_or_404(current_user_id, settings_service)
    try:
        return await jira_client.get_edit_model_config(settings, board_id)
    except Exception as exc:  # noqa: BLE001
        raise _map_jira_error(exc) from exc


@router.get("/boards/{board_id}/cfd")
async def get_cfd(
    board_id: str,
    column_id: List[str] = Query(..., alias="column_id"),
    swimlane_id: List[str] = Query(..., alias="swimlane_id"),
    quick_filter_id: List[str] | None = Query(None, alias="quick_filter_id"),
    current_user_id: str = Depends(get_current_user),
    settings_service: SettingsService = Depends(get_settings_service),
) -> Dict[str, Any]:
    """
    Get CFD data for board.

    Query params mirror what frontend currently builds:
    - column_id: repeated columnId values
    - swimlane_id: repeated swimlaneId values
    - quick_filter_id: repeated quickFilterId values
    """
    settings = await _get_user_settings_or_404(current_user_id, settings_service)
    quick_filter_ids: List[str] = quick_filter_id or []
    try:
        return await jira_client.get_cfd_data(
            settings=settings,
            rapid_view_id=board_id,
            column_ids=column_id,
            swimlane_ids=swimlane_id,
            quick_filter_ids=quick_filter_ids,
        )
    except Exception as exc:  # noqa: BLE001
        raise _map_jira_error(exc) from exc


@router.post("/test-connection")
async def test_connection(
    payload: JiraSettingsRequest,
) -> Dict[str, Any]:
    """
    Test Jira connection using provided credentials without persisting them.

    Creates an in-memory JiraSettings object and calls Jira to fetch boards.
    Response mirrors Jira /rest/agile/1.0/board output.
    """
    temp_settings = JiraSettings(
        id=uuid.uuid4(),
        user_id=uuid.uuid4(),
        jira_type=payload.jira_type,
        jira_url=payload.jira_url,
        email=payload.email,
        username=payload.username,
    )

    # Attach decrypted secrets to compatibility properties used by jira_client
    if payload.jira_type == "cloud":
        temp_settings.token = payload.token or ""
    else:
        temp_settings.password = payload.password or ""

    try:
        return await jira_client.get_boards(temp_settings)
    except Exception as exc:  # noqa: BLE001
        raise _map_jira_error(exc) from exc


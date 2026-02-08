"""
Requirements:
- Provide a thin, async HTTP client for Jira Cloud/Server, reusing SettingsService data.
- Keep response payloads as close as possible to Jira REST JSON (no extra transformations).
- Centralize URL building, auth headers and basic error handling for all Jira calls.
"""
from typing import Any, Dict, Iterable, Optional

import base64

import httpx

from app.models.jira_settings import JiraSettings


class JiraClientError(Exception):
    """Base error for Jira client failures."""


class JiraAuthError(JiraClientError):
    """Authentication/authorization errors when talking to Jira."""


class JiraNotFoundError(JiraClientError):
    """Resource was not found in Jira."""


class JiraConnectivityError(JiraClientError):
    """Network / connectivity level error when calling Jira."""


def _build_base_url(settings: JiraSettings) -> str:
    """
    Build normalized Jira base URL from settings.

    Mirrors frontend makeApiUrl base part: jira_url without trailing slash.
    """
    base = (settings.jira_url or "").rstrip("/")
    if not base:
        raise JiraClientError("Jira URL is empty in settings")
    return base


def _build_auth_header(settings: JiraSettings) -> str:
    """
    Build Basic auth header for Jira Cloud/Server.

    Cloud: email + token.
    Server: username + password.
    """
    if settings.jira_type == "cloud":
        if not settings.email or not settings.token:
            raise JiraAuthError("Jira Cloud credentials are incomplete")
        user = settings.email
        secret = settings.token
    else:
        if not settings.username or not settings.password:
            raise JiraAuthError("Jira Server credentials are incomplete")
        user = settings.username
        secret = settings.password

    raw = f"{user}:{secret}".encode("utf-8")
    encoded = base64.b64encode(raw).decode("ascii")
    return f"Basic {encoded}"


async def _request_json(
    settings: JiraSettings,
    path: str,
    params: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    """
    Perform a GET request to Jira and return parsed JSON.

    - Uses httpx.AsyncClient per request (simple, no global state).
    - Raises JiraClientError subclasses on failures with message suitable for frontend mapping.
    """
    base_url = _build_base_url(settings)
    url = f"{base_url.rstrip('/')}/{path.lstrip('/')}"
    headers = {
        "Authorization": _build_auth_header(settings),
        "Content-Type": "application/json",
        "Accept": "application/json",
    }

    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.get(url, headers=headers, params=params)
    except httpx.RequestError as exc:
        raise JiraConnectivityError(
            f"Unable to connect to JIRA. Check VPN, base URL, and network access. ({exc})"
        ) from exc

    if response.status_code == 401:
        raise JiraAuthError("Authentication failed. Please check your JIRA credentials.")
    if response.status_code == 403:
        raise JiraAuthError("Access forbidden. Please check your JIRA permissions.")
    if response.status_code == 404:
        raise JiraNotFoundError("Resource not found. Please check the JIRA URL and identifiers.")

    if not response.is_success:
        raise JiraClientError(f"HTTP {response.status_code}: {response.reason_phrase}")

    try:
        return response.json()
    except ValueError as exc:
        raise JiraClientError(
            "Unexpected response from JIRA. Check VPN, base URL, and access permissions."
        ) from exc


async def get_boards(settings: JiraSettings) -> Dict[str, Any]:
    """
    Fetch available boards.

    Mirrors frontend fetchBoards -> GET /rest/agile/1.0/board.
    """
    return await _request_json(settings, "/rest/agile/1.0/board")


async def get_projects(settings: JiraSettings) -> Any:
    """
    Fetch projects with compatibility fallbacks.

    Mirrors frontend fetchProjects logic (trying different endpoints).
    """
    endpoints: Iterable[str] = [
        "/rest/api/3/project",
        "/rest/api/2/project",
        "/rest/api/1.0/project",
        "/rest/project",
    ]

    last_error: Optional[Exception] = None

    for endpoint in endpoints:
        try:
            return await _request_json(settings, endpoint)
        except JiraClientError as exc:
            # Try next endpoint, remember last error
            last_error = exc
            continue

    if last_error is not None:
        raise last_error
    raise JiraClientError("Failed to fetch projects from all API endpoints")


async def get_project_boards(settings: JiraSettings, project_key: str) -> Dict[str, Any]:
    """
    Fetch boards for a specific project with compatibility fallbacks.

    Mirrors frontend fetchProjectBoards logic.
    """
    endpoints: Iterable[str] = [
        "/rest/agile/1.0/board",
        "/rest/greenhopper/1.0/rapidview",
    ]

    params = {"projectKeyOrId": project_key}
    last_error: Optional[Exception] = None

    for endpoint in endpoints:
        try:
            data = await _request_json(settings, endpoint, params=params)
            # For agile endpoint we expect data.values list; for legacy greenhopper
            # caller will handle whatever Jira returns — keep it as-is.
            if isinstance(data, dict) and "values" in data and isinstance(data["values"], list):
                return data
            # If structure is different but no error, still return what Jira gave us.
            return data
        except JiraClientError as exc:
            last_error = exc
            continue

    if last_error is not None:
        raise last_error
    raise JiraClientError("Failed to fetch project boards from all API endpoints")


async def get_board_config(settings: JiraSettings, rapid_view_id: str) -> Dict[str, Any]:
    """
    Fetch board configuration.

    Mirrors frontend fetchBoardConfig -> /rest/greenhopper/1.0/xboard/config.json
    with query params { returnDefaultBoard: false, rapidViewId }.
    """
    params = {"returnDefaultBoard": "false", "rapidViewId": str(rapid_view_id)}
    return await _request_json(
        settings,
        "/rest/greenhopper/1.0/xboard/config.json",
        params=params,
    )


async def get_edit_model_config(settings: JiraSettings, rapid_view_id: str) -> Dict[str, Any]:
    """
    Fetch edit model config for board.

    Mirrors frontend fetchEditModelConfig -> /rest/greenhopper/1.0/rapidviewconfig/editmodel.json.
    """
    params = {"rapidViewId": str(rapid_view_id)}
    return await _request_json(
        settings,
        "/rest/greenhopper/1.0/rapidviewconfig/editmodel.json",
        params=params,
    )


async def get_cfd_data(
    settings: JiraSettings,
    rapid_view_id: str,
    column_ids: Iterable[str],
    swimlane_ids: Iterable[str],
    quick_filter_ids: Iterable[str],
) -> Dict[str, Any]:
    """
    Fetch CFD data for a board.

    Mirrors frontend fetchCFDData:
    - Builds swimlaneId=N & columnId=M query params.
    - Appends rapidViewId and quickFilterId.
    """
    params: Dict[str, Any] = {}

    for sid in swimlane_ids:
        params.setdefault("swimlaneId", [])
        params["swimlaneId"].append(str(sid))

    for cid in column_ids:
        params.setdefault("columnId", [])
        params["columnId"].append(str(cid))

    params["rapidViewId"] = str(rapid_view_id)

    if quick_filter_ids:
        params["quickFilterId"] = [str(fid) for fid in quick_filter_ids]

    return await _request_json(
        settings,
        "/rest/greenhopper/1.0/rapid/charts/cumulativeflowdiagram.json",
        params=params,
    )


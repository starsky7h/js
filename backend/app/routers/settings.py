"""
Requirements:
- Provide CRUD endpoints for Jira settings tied to the authenticated user.
- Return 404 when settings are not found for the user.
- Validate and surface input errors consistently.
"""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import get_current_user
from app.repositories.settings_repository import SettingsRepository
from app.services.settings_service import SettingsService
from app.schemas.settings import JiraSettingsRequest, JiraSettingsResponse

router = APIRouter(prefix="/api/settings", tags=["settings"])


def get_settings_service(db: AsyncSession = Depends(get_db)) -> SettingsService:
    """Dependency for getting SettingsService instance."""
    settings_repo = SettingsRepository(db)
    return SettingsService(settings_repo)


@router.get("", response_model=JiraSettingsResponse)
async def get_settings(
    current_user_id: str = Depends(get_current_user),
    settings_service: SettingsService = Depends(get_settings_service)
):
    """
    Get Jira settings for authenticated user.
    
    Returns settings with decrypted token/password for client use.
    """
    settings = await settings_service.get_settings(current_user_id)
    
    if settings is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Settings not found"
        )
    
    return JiraSettingsResponse.from_db_model(settings)


@router.post("", response_model=JiraSettingsResponse, status_code=status.HTTP_201_CREATED)
async def create_settings(
    request: JiraSettingsRequest,
    current_user_id: str = Depends(get_current_user),
    settings_service: SettingsService = Depends(get_settings_service)
):
    """
    Create Jira settings for authenticated user.
    
    - **jira_type**: Type of Jira instance ("server" or "cloud")
    - **jira_url**: URL of Jira instance
    - **email**: Email for cloud type (required for cloud)
    - **token**: API token for cloud type (required for cloud)
    - **username**: Username for server type (required for server)
    - **password**: Password for server type (required for server)
    """
    try:
        settings = await settings_service.create_settings(
            user_id=current_user_id,
            jira_type=request.jira_type,
            jira_url=request.jira_url,
            email=request.email,
            username=request.username,
            token=request.token,
            password=request.password
        )
        
        return JiraSettingsResponse.from_db_model(settings)
    
    except ValueError as e:
        status_code = status.HTTP_404_NOT_FOUND if str(e) == "Settings not found for user" else status.HTTP_400_BAD_REQUEST
        raise HTTPException(
            status_code=status_code,
            detail=str(e)
        )


@router.put("", response_model=JiraSettingsResponse)
async def update_settings(
    request: JiraSettingsRequest,
    current_user_id: str = Depends(get_current_user),
    settings_service: SettingsService = Depends(get_settings_service)
):
    """
    Update Jira settings for authenticated user.
    
    - **jira_type**: Type of Jira instance ("server" or "cloud")
    - **jira_url**: URL of Jira instance
    - **email**: Email for cloud type (required for cloud)
    - **token**: API token for cloud type (required for cloud)
    - **username**: Username for server type (required for server)
    - **password**: Password for server type (required for server)
    """
    try:
        settings = await settings_service.update_settings(
            user_id=current_user_id,
            jira_type=request.jira_type,
            jira_url=request.jira_url,
            email=request.email,
            username=request.username,
            token=request.token,
            password=request.password
        )
        
        return JiraSettingsResponse.from_db_model(settings)
    
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )


@router.delete("", status_code=status.HTTP_204_NO_CONTENT)
async def delete_settings(
    current_user_id: str = Depends(get_current_user),
    settings_service: SettingsService = Depends(get_settings_service)
):
    """
    Delete Jira settings for authenticated user.
    """
    deleted = await settings_service.delete_settings(current_user_id)
    
    if not deleted:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Settings not found"
        )
    
    return None

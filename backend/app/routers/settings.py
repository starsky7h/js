"""
Requirements:
- Provide CRUD endpoints for Jira settings tied to the authenticated user.
- Return 404 when settings are not found for the user.
- Validate and surface input errors consistently.
- When user creates or updates Jira settings, clear jira_project_board for that user
  (project/board selection is tied to the previous Jira connection and becomes invalid).
"""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import get_current_user
from app.repositories.settings_repository import SettingsRepository
from app.repositories.project_board_repository import ProjectBoardRepository
from app.services.settings_service import SettingsService
from app.services.project_board_service import ProjectBoardService
from app.schemas.settings import JiraSettingsRequest, JiraSettingsResponse
from app.schemas.project_board import ProjectBoardRequest, ProjectBoardResponse

router = APIRouter(prefix="/api/settings", tags=["settings"])


def get_settings_service(db: AsyncSession = Depends(get_db)) -> SettingsService:
    """Dependency for getting SettingsService instance."""
    settings_repo = SettingsRepository(db)
    return SettingsService(settings_repo)


def get_project_board_service(db: AsyncSession = Depends(get_db)) -> ProjectBoardService:
    """Dependency for getting ProjectBoardService instance."""
    project_board_repo = ProjectBoardRepository(db)
    return ProjectBoardService(project_board_repo)


@router.get("", response_model=JiraSettingsResponse)
async def get_settings(
    current_user_id: str = Depends(get_current_user),
    settings_service: SettingsService = Depends(get_settings_service)
):
    """
    Get Jira settings for authenticated user.
    
    Returns settings with decrypted token/password for client use.
    
    Returns 422 if decryption fails (encryption key changed or data corrupted).
    """
    try:
        settings = await settings_service.get_settings(current_user_id)
        
        if settings is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Settings not found"
            )
        
        return JiraSettingsResponse.from_db_model(settings)
    
    except ValueError as e:
        # Decryption error - settings exist but can't be decrypted
        if "decrypt" in str(e).lower():
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Failed to decrypt stored credentials. Please reconfigure your JIRA connection."
            )
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )


@router.post("", response_model=JiraSettingsResponse, status_code=status.HTTP_201_CREATED)
async def create_settings(
    request: JiraSettingsRequest,
    current_user_id: str = Depends(get_current_user),
    settings_service: SettingsService = Depends(get_settings_service),
    project_board_service: ProjectBoardService = Depends(get_project_board_service),
):
    """
    Create Jira settings for authenticated user.
    Clears user's project/board selection (jira_project_board) as it is tied to the new connection.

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
        await project_board_service.delete_project_board(current_user_id)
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
    settings_service: SettingsService = Depends(get_settings_service),
    project_board_service: ProjectBoardService = Depends(get_project_board_service),
):
    """
    Update Jira settings for authenticated user.
    Clears user's project/board selection (jira_project_board) as it is tied to the previous connection.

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
        await project_board_service.delete_project_board(current_user_id)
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


# Project and Board endpoints
@router.get("/project-board", response_model=ProjectBoardResponse)
async def get_project_board(
    current_user_id: str = Depends(get_current_user),
    project_board_service: ProjectBoardService = Depends(get_project_board_service)
):
    """
    Get selected project and board for authenticated user.
    
    Returns the user's currently selected JIRA project and board.
    """
    pb = await project_board_service.get_project_board(current_user_id)
    
    if pb is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project and board selection not found"
        )
    
    # Parse JSON data back to dict for response
    import json
    return ProjectBoardResponse(
        id=str(pb.id),
        project_id=pb.project_id,
        project_key=pb.project_key,
        project_name=pb.project_name,
        project_data=json.loads(pb.project_data),
        board_id=pb.board_id,
        board_name=pb.board_name,
        board_type=pb.board_type,
        board_data=json.loads(pb.board_data),
        created_at=pb.created_at,
        updated_at=pb.updated_at
    )


@router.post("/project-board", response_model=ProjectBoardResponse, status_code=status.HTTP_201_CREATED)
async def save_project_board(
    request: ProjectBoardRequest,
    current_user_id: str = Depends(get_current_user),
    project_board_service: ProjectBoardService = Depends(get_project_board_service)
):
    """
    Save or update selected project and board for authenticated user.
    
    - **selected_project**: Full project object from JIRA API
    - **selected_board**: Full board object from JIRA API
    """
    try:
        pb = await project_board_service.save_project_board(
            user_id=current_user_id,
            selected_project=request.selected_project,
            selected_board=request.selected_board
        )
        
        # Parse JSON data back to dict for response
        import json
        return ProjectBoardResponse(
            id=str(pb.id),
            project_id=pb.project_id,
            project_key=pb.project_key,
            project_name=pb.project_name,
            project_data=json.loads(pb.project_data),
            board_id=pb.board_id,
            board_name=pb.board_name,
            board_type=pb.board_type,
            board_data=json.loads(pb.board_data),
            created_at=pb.created_at,
            updated_at=pb.updated_at
        )
    
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )


@router.delete("/project-board", status_code=status.HTTP_204_NO_CONTENT)
async def delete_project_board(
    current_user_id: str = Depends(get_current_user),
    project_board_service: ProjectBoardService = Depends(get_project_board_service)
):
    """
    Delete selected project and board for authenticated user.
    """
    deleted = await project_board_service.delete_project_board(current_user_id)
    
    if not deleted:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project and board selection not found"
        )
    
    return None

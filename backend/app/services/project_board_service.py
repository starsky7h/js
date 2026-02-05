"""
Project and board service for managing user's selected JIRA project and board.
"""
from typing import Optional
import json

from app.repositories.project_board_repository import ProjectBoardRepository
from app.models.jira_project_board import JiraProjectBoard


class ProjectBoardService:
    """Service for handling project and board selection operations."""
    
    def __init__(self, project_board_repo: ProjectBoardRepository):
        self.project_board_repo = project_board_repo
    
    def _validate_project_data(self, project_data: dict) -> None:
        """Validate required fields in project data."""
        required_fields = ["id", "key", "name"]
        for field in required_fields:
            if field not in project_data:
                raise ValueError(f"Project data missing required field: {field}")
    
    def _validate_board_data(self, board_data: dict) -> None:
        """Validate required fields in board data."""
        required_fields = ["id", "name", "type"]
        for field in required_fields:
            if field not in board_data:
                raise ValueError(f"Board data missing required field: {field}")
    
    async def save_project_board(
        self,
        user_id: str,
        selected_project: dict,
        selected_board: dict
    ) -> JiraProjectBoard:
        """
        Save or update user's selected project and board.
        
        Args:
            user_id: User UUID
            selected_project: Full project object from JIRA API
            selected_board: Full board object from JIRA API
            
        Returns:
            Created or updated JiraProjectBoard object
            
        Raises:
            ValueError: If validation fails
        """
        # Validate project data
        self._validate_project_data(selected_project)
        
        # Validate board data
        self._validate_board_data(selected_board)
        
        # Extract fields from project
        project_id = str(selected_project["id"])
        project_key = selected_project["key"]
        project_name = selected_project["name"]
        
        # Extract fields from board
        board_id = int(selected_board["id"])
        board_name = selected_board["name"]
        board_type = selected_board["type"]
        
        # Check if already exists
        existing = await self.project_board_repo.get_by_user_id(user_id)
        
        if existing:
            # Update existing
            return await self.project_board_repo.update(
                user_id=user_id,
                project_id=project_id,
                project_key=project_key,
                project_name=project_name,
                project_data=selected_project,
                board_id=board_id,
                board_name=board_name,
                board_type=board_type,
                board_data=selected_board
            )
        else:
            # Create new
            return await self.project_board_repo.create(
                user_id=user_id,
                project_id=project_id,
                project_key=project_key,
                project_name=project_name,
                project_data=selected_project,
                board_id=board_id,
                board_name=board_name,
                board_type=board_type,
                board_data=selected_board
            )
    
    async def get_project_board(self, user_id: str) -> Optional[JiraProjectBoard]:
        """
        Get user's selected project and board.
        
        Args:
            user_id: User UUID
            
        Returns:
            JiraProjectBoard object if found, None otherwise
        """
        return await self.project_board_repo.get_by_user_id(user_id)
    
    async def delete_project_board(self, user_id: str) -> bool:
        """
        Delete user's project and board selection.
        
        Args:
            user_id: User UUID
            
        Returns:
            True if deleted, False if not found
        """
        return await self.project_board_repo.delete(user_id)

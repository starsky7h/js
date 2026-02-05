"""
Project and board repository for database operations on JiraProjectBoard model.
"""
from typing import Optional
import json
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.jira_project_board import JiraProjectBoard


class ProjectBoardRepository:
    """Repository for JiraProjectBoard database operations."""
    
    def __init__(self, db: AsyncSession):
        self.db = db
    
    async def create(
        self,
        user_id: str,
        project_id: str,
        project_key: str,
        project_name: str,
        project_data: dict,
        board_id: int,
        board_name: str,
        board_type: str,
        board_data: dict
    ) -> JiraProjectBoard:
        """
        Create new project and board selection for a user.
        
        Args:
            user_id: User UUID
            project_id: JIRA project ID
            project_key: JIRA project key
            project_name: JIRA project name
            project_data: Full project object as dict
            board_id: JIRA board ID
            board_name: JIRA board name
            board_type: JIRA board type (kanban, scrum, etc.)
            board_data: Full board object as dict
            
        Returns:
            Created JiraProjectBoard object
        """
        pb = JiraProjectBoard(
            user_id=user_id,
            project_id=project_id,
            project_key=project_key,
            project_name=project_name,
            project_data=json.dumps(project_data),
            board_id=board_id,
            board_name=board_name,
            board_type=board_type,
            board_data=json.dumps(board_data)
        )
        
        self.db.add(pb)
        await self.db.flush()
        await self.db.refresh(pb)
        
        return pb
    
    async def get_by_user_id(self, user_id: str) -> Optional[JiraProjectBoard]:
        """
        Get project and board selection by user ID.
        
        Args:
            user_id: User UUID
            
        Returns:
            JiraProjectBoard object if found, None otherwise
        """
        stmt = select(JiraProjectBoard).where(JiraProjectBoard.user_id == user_id)
        result = await self.db.execute(stmt)
        pb = result.scalar_one_or_none()
        
        return pb
    
    async def update(
        self,
        user_id: str,
        project_id: str,
        project_key: str,
        project_name: str,
        project_data: dict,
        board_id: int,
        board_name: str,
        board_type: str,
        board_data: dict
    ) -> JiraProjectBoard:
        """
        Update existing project and board selection for a user.
        
        Args:
            user_id: User UUID
            project_id: JIRA project ID
            project_key: JIRA project key
            project_name: JIRA project name
            project_data: Full project object as dict
            board_id: JIRA board ID
            board_name: JIRA board name
            board_type: JIRA board type (kanban, scrum, etc.)
            board_data: Full board object as dict
            
        Returns:
            Updated JiraProjectBoard object
        """
        pb = await self.get_by_user_id(user_id)
        
        if pb is None:
            raise ValueError("Project and board selection not found for user")
        
        pb.project_id = project_id
        pb.project_key = project_key
        pb.project_name = project_name
        pb.project_data = json.dumps(project_data)
        pb.board_id = board_id
        pb.board_name = board_name
        pb.board_type = board_type
        pb.board_data = json.dumps(board_data)
        
        await self.db.flush()
        await self.db.refresh(pb)
        
        return pb
    
    async def delete(self, user_id: str) -> bool:
        """
        Delete project and board selection for a user.
        
        Args:
            user_id: User UUID
            
        Returns:
            True if deleted, False if not found
        """
        pb = await self.get_by_user_id(user_id)
        
        if pb is None:
            return False
        
        await self.db.delete(pb)
        await self.db.flush()
        
        return True

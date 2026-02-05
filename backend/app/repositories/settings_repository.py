"""
Settings repository for database operations on JiraSettings model.
"""
from typing import Optional
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.jira_settings import JiraSettings


class SettingsRepository:
    """Repository for JiraSettings database operations."""
    
    def __init__(self, db: AsyncSession):
        self.db = db
    
    async def create(
        self,
        user_id: str,
        jira_type: str,
        jira_url: str,
        email: Optional[str] = None,
        username: Optional[str] = None,
        encrypted_token: Optional[str] = None,
        encrypted_password: Optional[str] = None
    ) -> JiraSettings:
        """
        Create new Jira settings for a user.
        
        Args:
            user_id: User UUID
            jira_type: Type of Jira ("server" or "cloud")
            jira_url: Jira instance URL
            email: Email for cloud type (optional)
            username: Username for server type (optional)
            encrypted_token: Encrypted token for cloud type (optional)
            encrypted_password: Encrypted password for server type (optional)
            
        Returns:
            Created JiraSettings object
        """
        settings = JiraSettings(
            user_id=user_id,
            jira_type=jira_type,
            jira_url=jira_url,
            email=email,
            username=username,
            encrypted_token=encrypted_token,
            encrypted_password=encrypted_password
        )
        
        self.db.add(settings)
        await self.db.flush()
        await self.db.refresh(settings)
        
        return settings
    
    async def get_by_user_id(self, user_id: str) -> Optional[JiraSettings]:
        """
        Get Jira settings by user ID.
        
        Args:
            user_id: User UUID
            
        Returns:
            JiraSettings object if found, None otherwise
        """
        stmt = select(JiraSettings).where(JiraSettings.user_id == user_id)
        result = await self.db.execute(stmt)
        settings = result.scalar_one_or_none()
        
        return settings
    
    async def update(
        self,
        user_id: str,
        jira_type: str,
        jira_url: str,
        email: Optional[str] = None,
        username: Optional[str] = None,
        encrypted_token: Optional[str] = None,
        encrypted_password: Optional[str] = None
    ) -> JiraSettings:
        """
        Update existing Jira settings for a user.
        
        Args:
            user_id: User UUID
            jira_type: Type of Jira ("server" or "cloud")
            jira_url: Jira instance URL
            email: Email for cloud type (optional)
            username: Username for server type (optional)
            encrypted_token: Encrypted token for cloud type (optional)
            encrypted_password: Encrypted password for server type (optional)
            
        Returns:
            Updated JiraSettings object
        """
        # Get existing settings
        settings = await self.get_by_user_id(user_id)
        
        if settings is None:
            raise ValueError("Settings not found for user")
        
        # Update fields
        settings.jira_type = jira_type
        settings.jira_url = jira_url
        settings.email = email
        settings.username = username
        settings.encrypted_token = encrypted_token
        settings.encrypted_password = encrypted_password
        
        await self.db.flush()
        await self.db.refresh(settings)
        
        return settings
    
    async def delete(self, user_id: str) -> bool:
        """
        Delete Jira settings for a user.
        
        Args:
            user_id: User UUID
            
        Returns:
            True if settings were deleted, False if not found
        """
        settings = await self.get_by_user_id(user_id)
        
        if settings is None:
            return False
        
        await self.db.delete(settings)
        await self.db.flush()
        
        return True

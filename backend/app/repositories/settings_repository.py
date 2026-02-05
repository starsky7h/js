"""
Settings repository for database operations on JiraSettings model.

Requirements:
- encrypted_token and encrypted_password must receive only already-encrypted values.
- If a value looks like plain text (not Fernet ciphertext), it is encrypted before write.
"""
import re
from typing import Optional
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.jira_settings import JiraSettings
from app.services.encryption_service import EncryptionService

_FERNET_MIN_LEN = 44
_FERNET_B64URL = re.compile(r"^[A-Za-z0-9_-]+=*$")


def _looks_like_plain_text(value: str) -> bool:
    """True if value is not valid Fernet ciphertext (short or contains non-base64url chars)."""
    if len(value) < _FERNET_MIN_LEN:
        return True
    if not _FERNET_B64URL.match(value):
        return True
    return False


def _ensure_encrypted(value: Optional[str], encryption_service: EncryptionService) -> Optional[str]:
    """If value looks like plain text, encrypt it. Never return plain text for DB storage."""
    if not value:
        return None
    if not _looks_like_plain_text(value):
        return value
    out = encryption_service.encrypt_secret(value)
    # Refuse to persist if encryption returned something that still looks like plain text (e.g. broken key)
    if out and _looks_like_plain_text(out):
        raise ValueError(
            "Encryption produced a value that looks like plain text. Check ENCRYPTION_KEY in backend/.env"
        )
    return out


class SettingsRepository:
    """Repository for JiraSettings database operations."""
    
    def __init__(self, db: AsyncSession):
        self.db = db
        self._encryption = EncryptionService()
    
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
            encrypted_token: Encrypted token for cloud type (optional; must be encrypted)
            encrypted_password: Encrypted password for server type (optional; must be encrypted)
            
        Returns:
            Created JiraSettings object
        """
        # Ensure secrets are never stored in plain text (last line of defense)
        safe_token = _ensure_encrypted(encrypted_token, self._encryption)
        safe_password = _ensure_encrypted(encrypted_password, self._encryption)
        settings = JiraSettings(
            user_id=user_id,
            jira_type=jira_type,
            jira_url=jira_url,
            email=email,
            username=username,
            encrypted_token=safe_token,
            encrypted_password=safe_password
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
            encrypted_token: Encrypted token for cloud type (optional; must be encrypted)
            encrypted_password: Encrypted password for server type (optional; must be encrypted)
            
        Returns:
            Updated JiraSettings object
        """
        # Get existing settings
        settings = await self.get_by_user_id(user_id)
        
        if settings is None:
            raise ValueError("Settings not found for user")
        
        # Ensure secrets are never stored in plain text (last line of defense)
        safe_token = _ensure_encrypted(encrypted_token, self._encryption)
        safe_password = _ensure_encrypted(encrypted_password, self._encryption)
        # Update fields
        settings.jira_type = jira_type
        settings.jira_url = jira_url
        settings.email = email
        settings.username = username
        settings.encrypted_token = safe_token
        settings.encrypted_password = safe_password
        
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

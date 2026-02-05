"""
Settings service for managing Jira connection settings with encryption.
"""
from typing import Optional

from app.repositories.settings_repository import SettingsRepository
from app.services.encryption_service import EncryptionService
from app.models.jira_settings import JiraSettings


class SettingsService:
    """Service for handling Jira settings operations with encryption."""
    
    def __init__(self, settings_repo: SettingsRepository):
        self.settings_repo = settings_repo
        self.encryption_service = EncryptionService()
    
    def _validate_jira_type(self, jira_type: str) -> None:
        """Validate jira_type is either 'server' or 'cloud'."""
        if jira_type not in ("server", "cloud"):
            raise ValueError("jira_type must be 'server' or 'cloud'")
    
    def _validate_cloud_fields(
        self,
        jira_url: str,
        email: Optional[str],
        token: Optional[str]
    ) -> None:
        """Validate required fields for cloud type."""
        if not jira_url:
            raise ValueError("jira_url is required for cloud type")
        if not email:
            raise ValueError("email is required for cloud type")
        if not token:
            raise ValueError("token is required for cloud type")
    
    def _validate_server_fields(
        self,
        jira_url: str,
        username: Optional[str],
        password: Optional[str]
    ) -> None:
        """Validate required fields for server type."""
        if not jira_url:
            raise ValueError("jira_url is required for server type")
        if not username:
            raise ValueError("username is required for server type")
        if not password:
            raise ValueError("password is required for server type")
    
    async def create_settings(
        self,
        user_id: str,
        jira_type: str,
        jira_url: str,
        email: Optional[str] = None,
        username: Optional[str] = None,
        token: Optional[str] = None,
        password: Optional[str] = None
    ) -> JiraSettings:
        """
        Create new Jira settings with validation and encryption.
        
        Args:
            user_id: User UUID
            jira_type: Type of Jira ("server" or "cloud")
            jira_url: Jira instance URL
            email: Email for cloud type
            username: Username for server type
            token: API token for cloud type (will be encrypted)
            password: Password for server type (will be encrypted)
            
        Returns:
            Created JiraSettings object with decrypted secrets
            
        Raises:
            ValueError: If validation fails
        """
        # Validate jira_type
        self._validate_jira_type(jira_type)
        
        # Validate type-specific fields
        if jira_type == "cloud":
            self._validate_cloud_fields(jira_url, email, token)
            # Encrypt token
            encrypted_token = self.encryption_service.encrypt_secret(token)
            encrypted_password = None
        else:  # server
            self._validate_server_fields(jira_url, username, password)
            # Encrypt password
            encrypted_password = self.encryption_service.encrypt_secret(password)
            encrypted_token = None
        
        # Create settings in database
        settings = await self.settings_repo.create(
            user_id=user_id,
            jira_type=jira_type,
            jira_url=jira_url,
            email=email,
            username=username,
            encrypted_token=encrypted_token,
            encrypted_password=encrypted_password
        )
        
        # Return settings with decrypted secrets for response
        return self._decrypt_settings(settings)
    
    async def get_settings(self, user_id: str) -> Optional[JiraSettings]:
        """
        Get Jira settings for a user with decrypted secrets.
        
        Args:
            user_id: User UUID
            
        Returns:
            JiraSettings object with decrypted secrets, or None if not found
        """
        settings = await self.settings_repo.get_by_user_id(user_id)
        
        if settings is None:
            return None
        
        # Decrypt secrets before returning
        return self._decrypt_settings(settings)
    
    async def update_settings(
        self,
        user_id: str,
        jira_type: str,
        jira_url: str,
        email: Optional[str] = None,
        username: Optional[str] = None,
        token: Optional[str] = None,
        password: Optional[str] = None
    ) -> JiraSettings:
        """
        Update existing Jira settings with validation and encryption.
        
        Args:
            user_id: User UUID
            jira_type: Type of Jira ("server" or "cloud")
            jira_url: Jira instance URL
            email: Email for cloud type
            username: Username for server type
            token: API token for cloud type (will be encrypted)
            password: Password for server type (will be encrypted)
            
        Returns:
            Updated JiraSettings object with decrypted secrets
            
        Raises:
            ValueError: If validation fails or settings not found
        """
        # Validate jira_type
        self._validate_jira_type(jira_type)
        
        # Validate type-specific fields and encrypt
        if jira_type == "cloud":
            self._validate_cloud_fields(jira_url, email, token)
            encrypted_token = self.encryption_service.encrypt_secret(token)
            encrypted_password = None
        else:  # server
            self._validate_server_fields(jira_url, username, password)
            encrypted_password = self.encryption_service.encrypt_secret(password)
            encrypted_token = None
        
        # Update settings in database
        settings = await self.settings_repo.update(
            user_id=user_id,
            jira_type=jira_type,
            jira_url=jira_url,
            email=email,
            username=username,
            encrypted_token=encrypted_token,
            encrypted_password=encrypted_password
        )
        
        # Return settings with decrypted secrets
        return self._decrypt_settings(settings)
    
    async def delete_settings(self, user_id: str) -> bool:
        """
        Delete Jira settings for a user.
        
        Args:
            user_id: User UUID
            
        Returns:
            True if settings were deleted, False if not found
        """
        return await self.settings_repo.delete(user_id)
    
    def _decrypt_settings(self, settings: JiraSettings) -> JiraSettings:
        """
        Decrypt sensitive fields in settings object.
        
        Args:
            settings: JiraSettings object with encrypted secrets
            
        Returns:
            JiraSettings object with decrypted secrets
        """
        # Decrypt token for cloud type
        if settings.jira_type == "cloud" and settings.encrypted_token:
            settings.encrypted_token = self.encryption_service.decrypt_secret(settings.encrypted_token)
        
        # Decrypt password for server type
        if settings.jira_type == "server" and settings.encrypted_password:
            settings.encrypted_password = self.encryption_service.decrypt_secret(settings.encrypted_password)
        
        return settings

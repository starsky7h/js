"""
Settings service for managing Jira connection settings with encryption.

Requirements:
- JIRA passwords and API tokens MUST be stored only in encrypted form (Fernet).
- All writes to DB (create/update) must pass encrypted values to the repository.
- Handles legacy unencrypted password/token in DB by re-encrypting on first read.
"""
import re
from typing import Optional

from app.repositories.settings_repository import SettingsRepository
from app.services.encryption_service import EncryptionService
from app.models.jira_settings import JiraSettings

# Fernet ciphertext is base64url; minimal length for valid Fernet payload is ~44 chars
FERNET_B64URL_PATTERN = re.compile(r"^[A-Za-z0-9_-]+=*$")


def _looks_like_plain_text(stored_value: str) -> bool:
    """True if stored value is likely plain text, not Fernet ciphertext. Fernet ciphertext is at least 44 chars."""
    if not stored_value:
        return False
    if len(stored_value) < 44:
        return True
    if not FERNET_B64URL_PATTERN.match(stored_value):
        return True
    return False


class SettingsService:
    """Service for handling Jira settings operations with encryption."""
    
    def __init__(self, settings_repo: SettingsRepository):
        self.settings_repo = settings_repo
        self.encryption_service = EncryptionService()
    
    def _ensure_secret_encrypted(self, value: Optional[str]) -> Optional[str]:
        """
        Return value safe to store in encrypted_token/encrypted_password.
        If value looks like plain text, encrypts it. Never writes plain text to DB.
        """
        if not value:
            return None
        if not _looks_like_plain_text(value):
            return value
        return self.encryption_service.encrypt_secret(value)
    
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
        
        # Validate type-specific fields; API always sends plain text - must encrypt before DB
        if jira_type == "cloud":
            self._validate_cloud_fields(jira_url, email, token)
            encrypted_token = self.encryption_service.encrypt_secret(token) if token else None
            encrypted_password = None
        else:  # server
            self._validate_server_fields(jira_url, username, password)
            encrypted_password = self.encryption_service.encrypt_secret(password) if password else None
            encrypted_token = None
        
        # Create settings in database (only encrypted values are passed; never plain text)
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
        # #region agent log
        try:
            _log = lambda d: open(r"c:\Users\starsky7h\Desktop\Прочее\jira-metrics-plugin-main\.cursor\debug.log", "a", encoding="utf-8").write(__import__("json").dumps({"sessionId": "debug-session", "hypothesisId": "H3", "location": "settings_service.get_settings:entry", "message": "get_settings called", "data": {"user_id": str(user_id)}, "timestamp": __import__("time").time() * 1000}) + "\n")
            _log({"user_id": user_id})
        except Exception:
            pass
        # #endregion
        settings = await self.settings_repo.get_by_user_id(user_id)

        if settings is None:
            return None

        # #region agent log
        try:
            _et = getattr(settings, "encrypted_token", None)
            open(r"c:\Users\starsky7h\Desktop\Прочее\jira-metrics-plugin-main\.cursor\debug.log", "a", encoding="utf-8").write(__import__("json").dumps({"sessionId": "debug-session", "hypothesisId": "H1", "location": "settings_service.get_settings:before_decrypt", "message": "settings loaded", "data": {"settings_id": str(settings.id), "jira_type": settings.jira_type, "encrypted_token_len": len(_et) if _et else 0}, "timestamp": __import__("time").time() * 1000}) + "\n")
        except Exception:
            pass
        # #endregion
        # Decrypt secrets before returning; migrate legacy plain-text secrets on first read
        try:
            result = self._decrypt_settings(settings)
            return result
        except ValueError as e:
            # #region agent log
            try:
                open(r"c:\Users\starsky7h\Desktop\Прочее\jira-metrics-plugin-main\.cursor\debug.log", "a", encoding="utf-8").write(__import__("json").dumps({"sessionId": "debug-session", "runId": "post-fix", "hypothesisId": "H4", "location": "settings_service.get_settings:value_error", "message": "ValueError in get_settings", "data": {"exception_type": type(e).__name__, "exception_msg": str(e)[:200]}, "timestamp": __import__("time").time() * 1000}) + "\n")
            except Exception:
                pass
            # #endregion
            if "decrypt" not in str(e).lower():
                raise
            # Migrate legacy unencrypted password/token: re-encrypt and update row
            if settings.jira_type == "server" and getattr(settings, "encrypted_password", None) and _looks_like_plain_text(settings.encrypted_password):
                plain = settings.encrypted_password
                new_encrypted = self._ensure_secret_encrypted(plain)
                await self.settings_repo.update(
                    user_id=str(settings.user_id),
                    jira_type=settings.jira_type,
                    jira_url=settings.jira_url,
                    email=settings.email,
                    username=settings.username,
                    encrypted_token=settings.encrypted_token,
                    encrypted_password=new_encrypted,
                )
                settings.encrypted_password = new_encrypted
                return self._decrypt_settings(settings)
            if settings.jira_type == "cloud" and getattr(settings, "encrypted_token", None) and _looks_like_plain_text(settings.encrypted_token):
                plain = settings.encrypted_token
                new_encrypted = self._ensure_secret_encrypted(plain)
                await self.settings_repo.update(
                    user_id=str(settings.user_id),
                    jira_type=settings.jira_type,
                    jira_url=settings.jira_url,
                    email=settings.email,
                    username=settings.username,
                    encrypted_token=new_encrypted,
                    encrypted_password=settings.encrypted_password,
                )
                settings.encrypted_token = new_encrypted
                return self._decrypt_settings(settings)
            raise
    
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
        
        # Validate type-specific fields; API always sends plain text - must encrypt before DB
        if jira_type == "cloud":
            self._validate_cloud_fields(jira_url, email, token)
            encrypted_token = self.encryption_service.encrypt_secret(token) if token else None
            encrypted_password = None
        else:  # server
            self._validate_server_fields(jira_url, username, password)
            encrypted_password = self.encryption_service.encrypt_secret(password) if password else None
            encrypted_token = None
        
        # Update settings in database (only encrypted values are passed; never plain text)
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

        Raises:
            ValueError: If decryption fails
        """
        # #region agent log
        try:
            _et = getattr(settings, "encrypted_token", None)
            open(r"c:\Users\starsky7h\Desktop\Прочее\jira-metrics-plugin-main\.cursor\debug.log", "a", encoding="utf-8").write(__import__("json").dumps({"sessionId": "debug-session", "hypothesisId": "H4", "location": "settings_service._decrypt_settings:entry", "message": "_decrypt_settings entry", "data": {"jira_type": settings.jira_type, "has_encrypted_token": bool(_et), "encrypted_token_len": len(_et) if _et else 0}, "timestamp": __import__("time").time() * 1000}) + "\n")
        except Exception:
            pass
        # #endregion
        # Decrypt token for cloud type
        if settings.jira_type == "cloud" and settings.encrypted_token:
            decrypted_token = self.encryption_service.decrypt_secret(settings.encrypted_token)
            # Store in both encrypted_token and token for compatibility
            settings.encrypted_token = decrypted_token
            settings.token = decrypted_token
        
        # Decrypt password for server type
        if settings.jira_type == "server" and settings.encrypted_password:
            decrypted_password = self.encryption_service.decrypt_secret(settings.encrypted_password)
            # Store in both encrypted_password and password for compatibility
            settings.encrypted_password = decrypted_password
            settings.password = decrypted_password
        
        return settings

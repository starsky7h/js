"""
Configuration management using pydantic-settings.
Loads configuration from environment variables.

Requirements:
- ENCRYPTION_KEY must be loaded from backend/.env so JIRA passwords are always encrypted.
- env_file is resolved relative to backend directory (not CWD) so key is found when
  the app is run from project root.
"""
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict
from typing import List

# Backend directory (parent of app/); .env is loaded from here so ENCRYPTION_KEY is always present
_BACKEND_DIR = Path(__file__).resolve().parent.parent.parent
_ENV_FILE = _BACKEND_DIR / ".env"


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""
    
    # Database Configuration
    database_url: str
    
    # JWT Configuration
    jwt_secret_key: str
    jwt_refresh_secret_key: str
    access_token_expire_minutes: int = 15
    refresh_token_expire_days: int = 7
    
    # Encryption Configuration (required for encrypting JIRA passwords/tokens)
    encryption_key: str
    
    # CORS Configuration
    cors_origins: str = "http://localhost:3000"
    
    # Application Configuration
    app_env: str = "development"
    log_level: str = "INFO"
    
    # Load .env from CWD then backend/.env so backend ENCRYPTION_KEY overrides (later overrides in pydantic-settings)
    _env_files: List[str] = [".env"]
    if _ENV_FILE.exists():
        _env_files.append(str(_ENV_FILE))
    model_config = SettingsConfigDict(
        env_file=tuple(_env_files),
        env_file_encoding="utf-8",
        case_sensitive=False
    )
    
    @property
    def cors_origins_list(self) -> List[str]:
        """Parse CORS origins from comma-separated string."""
        return [origin.strip() for origin in self.cors_origins.split(",")]


# Global settings instance
settings = Settings()

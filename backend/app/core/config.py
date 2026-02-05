"""
Configuration management using pydantic-settings.
Loads configuration from environment variables.
"""
from pydantic_settings import BaseSettings, SettingsConfigDict
from typing import List


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""
    
    # Database Configuration
    database_url: str
    
    # JWT Configuration
    jwt_secret_key: str
    jwt_refresh_secret_key: str
    access_token_expire_minutes: int = 15
    refresh_token_expire_days: int = 7
    
    # Encryption Configuration
    encryption_key: str
    
    # CORS Configuration
    cors_origins: str = "http://localhost:3000"
    
    # Application Configuration
    app_env: str = "development"
    log_level: str = "INFO"
    
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False
    )
    
    @property
    def cors_origins_list(self) -> List[str]:
        """Parse CORS origins from comma-separated string."""
        return [origin.strip() for origin in self.cors_origins.split(",")]


# Global settings instance
settings = Settings()

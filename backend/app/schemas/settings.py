"""
Pydantic schemas for Jira settings endpoints.
"""
from pydantic import BaseModel, EmailStr, Field, field_validator, model_validator
from datetime import datetime
from typing import Optional


class JiraSettingsRequest(BaseModel):
    """Request schema for creating/updating Jira settings."""
    jira_type: str = Field(..., pattern="^(server|cloud)$")
    jira_url: str = Field(..., min_length=1, max_length=500)
    
    # Cloud-specific fields
    email: Optional[EmailStr] = None
    token: Optional[str] = Field(None, min_length=1)
    
    # Server-specific fields
    username: Optional[str] = Field(None, min_length=1, max_length=255)
    password: Optional[str] = Field(None, min_length=1)
    
    @field_validator('jira_url')
    @classmethod
    def validate_url(cls, v: str) -> str:
        """Validate URL format."""
        if not v.startswith(('http://', 'https://')):
            raise ValueError('URL must start with http:// or https://')
        return v
    
    @model_validator(mode='after')
    def validate_type_specific_fields(self):
        """Validate required fields based on jira_type."""
        if self.jira_type == 'cloud':
            if not self.email:
                raise ValueError('email is required for cloud type')
            if not self.token:
                raise ValueError('token is required for cloud type')
        elif self.jira_type == 'server':
            if not self.username:
                raise ValueError('username is required for server type')
            if not self.password:
                raise ValueError('password is required for server type')
        
        return self


class JiraSettingsResponse(BaseModel):
    """Response schema for Jira settings."""
    id: str
    jira_type: str
    jira_url: str
    
    # Cloud-specific fields
    email: Optional[str] = None
    token: Optional[str] = None  # Decrypted for client use
    
    # Server-specific fields
    username: Optional[str] = None
    password: Optional[str] = None  # Decrypted for client use
    
    created_at: datetime
    updated_at: datetime
    
    model_config = {"from_attributes": True}
    
    @classmethod
    def from_db_model(cls, settings):
        """Create response from database model with proper field mapping."""
        return cls(
            id=str(settings.id),
            jira_type=settings.jira_type,
            jira_url=settings.jira_url,
            email=settings.email,
            token=settings.token if hasattr(settings, 'token') else settings.encrypted_token,
            username=settings.username,
            password=settings.password if hasattr(settings, 'password') else settings.encrypted_password,
            created_at=settings.created_at,
            updated_at=settings.updated_at
        )

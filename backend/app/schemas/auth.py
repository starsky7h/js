"""
Requirements:
- Validate user registration with email and password (min 4 chars).
- Provide schemas for login, token refresh, user response, and error responses.

Pydantic schemas for authentication endpoints.
"""
from pydantic import BaseModel, EmailStr, Field
from datetime import datetime


class UserRegisterRequest(BaseModel):
    """Request schema for user registration."""
    email: EmailStr
    password: str = Field(..., min_length=4)


class UserLoginRequest(BaseModel):
    """Request schema for user login."""
    email: EmailStr
    password: str


class TokenRefreshRequest(BaseModel):
    """Request schema for token refresh."""
    refresh_token: str


class UserResponse(BaseModel):
    """Response schema for user data (without password)."""
    id: str
    email: str
    created_at: datetime
    
    model_config = {"from_attributes": True}


class TokenResponse(BaseModel):
    """Response schema for login with both tokens."""
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class AccessTokenResponse(BaseModel):
    """Response schema for token refresh (access token only)."""
    access_token: str
    token_type: str = "bearer"


class ErrorResponse(BaseModel):
    """Response schema for errors."""
    detail: str

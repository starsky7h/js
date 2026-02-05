"""
Security utilities for JWT authentication.
"""
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.repositories.user_repository import UserRepository
from app.services.auth_service import AuthService


security = HTTPBearer()


def get_auth_service_for_security(db: AsyncSession = Depends(get_db)) -> AuthService:
    """Dependency for getting AuthService instance for security checks."""
    user_repo = UserRepository(db)
    return AuthService(user_repo)


async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    auth_service: AuthService = Depends(get_auth_service_for_security)
) -> str:
    """
    Dependency that extracts and validates JWT token from Authorization header.
    
    Args:
        credentials: HTTP Bearer credentials from Authorization header
        auth_service: AuthService instance for token verification
        
    Returns:
        User ID from token payload
        
    Raises:
        HTTPException: If token is invalid, expired, or missing
    """
    token = credentials.credentials
    
    # Verify token and extract user_id
    user_id = auth_service.verify_token(token, "access")
    
    if user_id is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    return user_id

"""
Requirements:
- Provide auth endpoints for registration, login, and token refresh.
- Apply rate limiting to registration and login routes.
- Return consistent auth error responses without leaking details.
- Log registration input lengths for debugging.
"""
from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.rate_limiter import limiter
from app.core.database import get_db
from app.repositories.user_repository import UserRepository
from app.services.auth_service import AuthService
from app.schemas.auth import (
    UserRegisterRequest,
    UserLoginRequest,
    TokenRefreshRequest,
    UserResponse,
    TokenResponse,
    AccessTokenResponse
)

router = APIRouter(prefix="/api/auth", tags=["authentication"])


def get_auth_service(db: AsyncSession = Depends(get_db)) -> AuthService:
    """Dependency for getting AuthService instance."""
    user_repo = UserRepository(db)
    return AuthService(user_repo)


@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("5/minute")
async def register(
    request: Request,
    user_request: UserRegisterRequest,
    auth_service: AuthService = Depends(get_auth_service)
):
    """
    Register a new user.
    
    - **email**: Valid email address
    - **password**: Password with at least 4 characters
    
    Returns user information without password.
    """
    try:
        user = await auth_service.register_user(user_request.email, user_request.password)
        
        return UserResponse(
            id=str(user.id),
            email=user.email,
            created_at=user.created_at
        )
    
    except ValueError as e:
        # Email already registered
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(e)
        )


@router.post("/login", response_model=TokenResponse)
@limiter.limit("5/minute")
async def login(
    request: Request,
    login_request: UserLoginRequest,
    auth_service: AuthService = Depends(get_auth_service)
):
    """
    Login with email and password.
    
    - **email**: User email address
    - **password**: User password
    
    Returns access token and refresh token.
    """
    # Authenticate user
    user = await auth_service.authenticate_user(login_request.email, login_request.password)
    
    if user is None:
        # Generic error message to prevent user enumeration
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials"
        )
    
    # Generate tokens with email included
    access_token = auth_service.create_access_token(str(user.id), user.email)
    refresh_token = auth_service.create_refresh_token(str(user.id))
    
    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token
    )


@router.post("/refresh", response_model=AccessTokenResponse)
async def refresh_token(
    request: TokenRefreshRequest,
    auth_service: AuthService = Depends(get_auth_service)
):
    """
    Refresh access token using refresh token.
    
    - **refresh_token**: Valid refresh token
    
    Returns new access token.
    """
    # Verify refresh token
    user_id = auth_service.verify_token(request.refresh_token, "refresh")
    
    if user_id is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired refresh token"
        )
    
    # Generate new access token
    access_token = auth_service.create_access_token(user_id)
    
    return AccessTokenResponse(
        access_token=access_token
    )

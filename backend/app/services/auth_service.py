"""
Requirements:
- Provide user registration with email and hashed password storage.
- Implement bcrypt password hashing with automatic truncation to 72 bytes.
- Authenticate users by verifying email and password.
- Generate JWT access tokens (15min expiry) and refresh tokens (7 days expiry).
- Verify and decode JWT tokens for protected endpoints.
- Password requirements: minimum 4 characters, no complexity requirements.
- Use direct bcrypt hashing to avoid passlib errors.

Authentication service for user registration, login, and JWT token management.
"""
from datetime import datetime, timedelta
from typing import Optional
import bcrypt
from jose import JWTError, jwt

from app.core.config import settings
from app.repositories.user_repository import UserRepository
from app.models.user import User


def _truncate_password_for_bcrypt(password: str) -> str:
    """Truncate password to bcrypt's 72-byte limit."""
    password_bytes = password.encode("utf-8")
    if len(password_bytes) <= 72:
        return password
    return password_bytes[:72].decode("utf-8", errors="ignore")


class AuthService:
    """Service for handling authentication operations."""
    
    def __init__(self, user_repo: UserRepository):
        self.user_repo = user_repo
        self.bcrypt_rounds = 12
        self.jwt_algorithm = "HS256"
    
    def hash_password(self, password: str) -> str:
        """
        Hash a password using bcrypt.
        Truncates passwords to 72 bytes if necessary.
        
        Args:
            password: Plain text password
            
        Returns:
            Hashed password string
        """
        truncated_password = _truncate_password_for_bcrypt(password)
        try:
            hashed_bytes = bcrypt.hashpw(
                truncated_password.encode("utf-8"),
                bcrypt.gensalt(rounds=self.bcrypt_rounds)
            )
            return hashed_bytes.decode("utf-8")
        except Exception as exc:
            raise
    
    def verify_password(self, plain_password: str, hashed_password: str) -> bool:
        """
        Verify a password against its hash.
        
        Args:
            plain_password: Plain text password to verify
            hashed_password: Hashed password to compare against
            
        Returns:
            True if password matches, False otherwise
        """
        try:
            return bcrypt.checkpw(
                _truncate_password_for_bcrypt(plain_password).encode("utf-8"),
                hashed_password.encode("utf-8")
            )
        except Exception:
            return False
    
    async def register_user(self, email: str, password: str) -> User:
        """
        Register a new user with hashed password.
        
        Args:
            email: User email address
            password: Plain text password
            
        Returns:
            Created User object
            
        Raises:
            ValueError: If email already exists
        """
        # Check if user already exists
        if await self.user_repo.exists_by_email(email):
            raise ValueError("Email already registered")

        # Hash password
        hashed_password = self.hash_password(password)

        # Create user
        user = await self.user_repo.create(email=email, hashed_password=hashed_password)

        return user
    
    async def authenticate_user(self, email: str, password: str) -> Optional[User]:
        """
        Authenticate user with email and password.
        
        Args:
            email: User email address
            password: Plain text password
            
        Returns:
            User object if authentication successful, None otherwise
        """
        user = await self.user_repo.get_by_email(email)
        
        if user is None:
            return None
        
        if not self.verify_password(password, user.hashed_password):
            return None
        
        return user
    
    def create_access_token(self, user_id: str, email: str = None) -> str:
        """
        Create JWT access token with 15-minute expiration.
        
        Args:
            user_id: User ID to include in token payload
            email: User email to include in token payload (optional)
            
        Returns:
            Encoded JWT token string
        """
        expire = datetime.utcnow() + timedelta(minutes=settings.access_token_expire_minutes)
        
        payload = {
            "sub": str(user_id),
            "exp": expire,
            "type": "access"
        }
        
        # Add email to payload if provided
        if email:
            payload["email"] = email
        
        token = jwt.encode(payload, settings.jwt_secret_key, algorithm=self.jwt_algorithm)
        return token
    
    def create_refresh_token(self, user_id: str) -> str:
        """
        Create JWT refresh token with 7-day expiration.
        
        Args:
            user_id: User ID to include in token payload
            
        Returns:
            Encoded JWT token string
        """
        expire = datetime.utcnow() + timedelta(days=settings.refresh_token_expire_days)
        
        payload = {
            "sub": str(user_id),
            "exp": expire,
            "type": "refresh"
        }
        
        token = jwt.encode(payload, settings.jwt_refresh_secret_key, algorithm=self.jwt_algorithm)
        return token
    
    def verify_token(self, token: str, token_type: str = "access") -> Optional[str]:
        """
        Verify and decode JWT token.
        
        Args:
            token: JWT token string to verify
            token_type: Type of token ("access" or "refresh")
            
        Returns:
            User ID from token payload if valid, None otherwise
        """
        try:
            # Select appropriate secret based on token type
            secret = settings.jwt_secret_key if token_type == "access" else settings.jwt_refresh_secret_key
            
            # Decode token
            payload = jwt.decode(token, secret, algorithms=[self.jwt_algorithm])
            
            # Verify token type
            if payload.get("type") != token_type:
                return None
            
            # Extract user_id
            user_id: str = payload.get("sub")
            
            if user_id is None:
                return None
            
            return user_id
            
        except JWTError:
            return None

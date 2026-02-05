"""
User repository for database operations on User model.
"""
from typing import Optional
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.user import User


class UserRepository:
    """Repository for User database operations."""
    
    def __init__(self, db: AsyncSession):
        self.db = db
    
    async def create(self, email: str, hashed_password: str) -> User:
        """
        Create a new user in the database.
        
        Args:
            email: User email address
            hashed_password: Hashed password
            
        Returns:
            Created User object
        """
        user = User(
            email=email,
            hashed_password=hashed_password
        )
        
        self.db.add(user)
        await self.db.flush()
        await self.db.refresh(user)
        
        return user
    
    async def get_by_email(self, email: str) -> Optional[User]:
        """
        Get user by email address.
        
        Args:
            email: User email address
            
        Returns:
            User object if found, None otherwise
        """
        stmt = select(User).where(User.email == email)
        result = await self.db.execute(stmt)
        user = result.scalar_one_or_none()
        
        return user
    
    async def get_by_id(self, user_id: str) -> Optional[User]:
        """
        Get user by ID.
        
        Args:
            user_id: User UUID
            
        Returns:
            User object if found, None otherwise
        """
        stmt = select(User).where(User.id == user_id)
        result = await self.db.execute(stmt)
        user = result.scalar_one_or_none()
        
        return user
    
    async def exists_by_email(self, email: str) -> bool:
        """
        Check if user with email exists.
        
        Args:
            email: User email address
            
        Returns:
            True if user exists, False otherwise
        """
        user = await self.get_by_email(email)
        return user is not None

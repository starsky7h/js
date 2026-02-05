"""
Requirements:
- Test AuthService password hashing with various password lengths.
- Verify bcrypt 72-byte limit handling with automatic truncation.
- Test registration with short, normal, and edge-case passwords.
- Password requirements: minimum 4 characters, no complexity requirements.

Unit tests for AuthService password hashing and registration.
Feature: backend-auth-jira-settings
"""
import pytest
from app.services.auth_service import AuthService
from app.repositories.user_repository import UserRepository


@pytest.mark.asyncio
async def test_hash_password_minimum_length(test_db):
    """Test hashing a minimum length password (4 characters)."""
    # Arrange
    user_repo = UserRepository(test_db)
    auth_service = AuthService(user_repo)
    password = "test"
    
    # Act
    hashed = auth_service.hash_password(password)
    
    # Assert
    assert hashed is not None
    assert len(hashed) > 0
    assert hashed != password
    assert auth_service.verify_password(password, hashed)


@pytest.mark.asyncio
async def test_hash_password_short(test_db):
    """Test hashing a short password (8 characters) - reproduces user issue."""
    # Arrange
    user_repo = UserRepository(test_db)
    auth_service = AuthService(user_repo)
    # Exact password from user's example
    password = "Ab123456"
    
    # Act
    hashed = auth_service.hash_password(password)
    
    # Assert
    assert hashed is not None
    assert len(hashed) > 0
    assert hashed != password
    assert auth_service.verify_password(password, hashed)


@pytest.mark.asyncio
async def test_register_user_exact_example(test_db):
    """Test registration with exact data from user's example."""
    # Arrange
    user_repo = UserRepository(test_db)
    auth_service = AuthService(user_repo)
    email = "user@example.com"
    password = "Ab123456"
    
    # Act
    user = await auth_service.register_user(email, password)
    
    # Assert
    assert user is not None
    assert user.email == email
    assert user.hashed_password != password
    assert len(user.hashed_password) > 0
    
    # Verify can authenticate
    authenticated = await auth_service.authenticate_user(email, password)
    assert authenticated is not None
    assert authenticated.id == user.id


@pytest.mark.asyncio
async def test_hash_password_normal(test_db):
    """Test hashing a normal length password (20 characters)."""
    # Arrange
    user_repo = UserRepository(test_db)
    auth_service = AuthService(user_repo)
    password = "SecurePassword123456"
    
    # Act
    hashed = auth_service.hash_password(password)
    
    # Assert
    assert hashed is not None
    assert len(hashed) > 0
    assert hashed != password
    assert auth_service.verify_password(password, hashed)


@pytest.mark.asyncio
async def test_hash_password_at_72_byte_limit(test_db):
    """Test hashing a password exactly at the 72-byte limit."""
    # Arrange
    user_repo = UserRepository(test_db)
    auth_service = AuthService(user_repo)
    # Create a 72-character ASCII password (72 bytes)
    password = "A" * 70 + "b1"
    
    # Act
    hashed = auth_service.hash_password(password)
    
    # Assert
    assert hashed is not None
    assert len(hashed) > 0
    assert hashed != password
    assert auth_service.verify_password(password, hashed)


@pytest.mark.asyncio
async def test_hash_password_exceeds_72_bytes_truncated(test_db):
    """Test hashing a password that exceeds 72 bytes gets truncated."""
    # Arrange
    user_repo = UserRepository(test_db)
    auth_service = AuthService(user_repo)
    # Create a 100-character ASCII password (100 bytes, exceeds bcrypt limit)
    password = "A" * 98 + "b1"
    
    # Act
    hashed = auth_service.hash_password(password)
    
    # Assert: hash should be created successfully
    assert hashed is not None
    assert len(hashed) > 0
    assert hashed != password
    
    # The first 72 bytes should verify correctly
    truncated_password = password[:72]
    assert auth_service.verify_password(truncated_password, hashed)


@pytest.mark.asyncio
async def test_register_user_with_short_password(test_db):
    """Test user registration with a short valid password."""
    # Arrange
    user_repo = UserRepository(test_db)
    auth_service = AuthService(user_repo)
    email = "test@example.com"
    password = "Ab123456"
    
    # Act
    user = await auth_service.register_user(email, password)
    
    # Assert
    assert user is not None
    assert user.email == email
    assert user.hashed_password != password
    assert len(user.hashed_password) > 0


@pytest.mark.asyncio
async def test_register_user_with_long_password(test_db):
    """Test user registration with a long password (72+ characters)."""
    # Arrange
    user_repo = UserRepository(test_db)
    auth_service = AuthService(user_repo)
    email = "longpass@example.com"
    # Create a 80-character password
    password = "A" * 78 + "b1"
    
    # Act
    user = await auth_service.register_user(email, password)
    
    # Assert
    assert user is not None
    assert user.email == email
    assert user.hashed_password != password
    
    # Should authenticate with truncated version
    truncated_password = password[:72]
    authenticated = await auth_service.authenticate_user(email, truncated_password)
    assert authenticated is not None
    assert authenticated.id == user.id

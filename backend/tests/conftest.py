"""
Requirements:
- Provide isolated async database fixtures for tests.
- Ensure required environment variables are set for settings initialization.
- Avoid relying on external services during tests.
"""
import os
import secrets

from cryptography.fernet import Fernet
import pytest
import asyncio
from typing import AsyncGenerator
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy.pool import NullPool

from app.models.base import Base


def _ensure_test_env() -> None:
    os.environ.setdefault("DATABASE_URL", TEST_DATABASE_URL)
    os.environ.setdefault("JWT_SECRET_KEY", secrets.token_urlsafe(32))
    os.environ.setdefault("JWT_REFRESH_SECRET_KEY", secrets.token_urlsafe(32))
    os.environ.setdefault("ENCRYPTION_KEY", Fernet.generate_key().decode())


# Test database URL (use in-memory SQLite for tests or separate test database)
TEST_DATABASE_URL = "sqlite+aiosqlite:///:memory:"

_ensure_test_env()

@pytest.fixture(scope="session")
def event_loop():
    """Create event loop for async tests."""
    loop = asyncio.get_event_loop_policy().new_event_loop()
    yield loop
    loop.close()


@pytest.fixture(scope="function")
async def test_engine():
    """Create test database engine."""
    engine = create_async_engine(
        TEST_DATABASE_URL,
        echo=False,
        poolclass=NullPool,
    )
    
    # Create tables
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    
    yield engine
    
    # Drop tables
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
    
    await engine.dispose()


@pytest.fixture(scope="function")
async def test_db(test_engine) -> AsyncGenerator[AsyncSession, None]:
    """Create test database session."""
    async_session = async_sessionmaker(
        test_engine,
        class_=AsyncSession,
        expire_on_commit=False,
    )
    
    async with async_session() as session:
        yield session
        await session.rollback()

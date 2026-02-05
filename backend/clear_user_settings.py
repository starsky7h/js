"""
Script to clear corrupted JIRA settings for a user.
Run this if decryption fails due to encryption key change.

Usage:
    python clear_user_settings.py <user_email>
"""
import asyncio
import sys
from sqlalchemy import select
from app.core.database import async_session_maker
from app.models.user import User
from app.models.jira_settings import JiraSettings
from app.models.jira_project_board import JiraProjectBoard


async def clear_user_settings(email: str):
    """Clear JIRA settings and project/board for a user."""
    async with async_session_maker() as session:
        # Find user by email
        result = await session.execute(
            select(User).where(User.email == email)
        )
        user = result.scalar_one_or_none()
        
        if not user:
            print(f"User with email '{email}' not found")
            return
        
        print(f"Found user: {user.email} (ID: {user.id})")
        
        # Delete JIRA settings
        settings_result = await session.execute(
            select(JiraSettings).where(JiraSettings.user_id == user.id)
        )
        settings = settings_result.scalar_one_or_none()
        
        if settings:
            await session.delete(settings)
            print(f"Deleted JIRA settings for user {user.email}")
        else:
            print(f"No JIRA settings found for user {user.email}")
        
        # Delete project/board selection
        pb_result = await session.execute(
            select(JiraProjectBoard).where(JiraProjectBoard.user_id == user.id)
        )
        project_board = pb_result.scalar_one_or_none()
        
        if project_board:
            await session.delete(project_board)
            print(f"Deleted project/board selection for user {user.email}")
        else:
            print(f"No project/board selection found for user {user.email}")
        
        await session.commit()
        print(f"\nSuccessfully cleared all settings for user {user.email}")
        print("User can now reconfigure JIRA connection from scratch")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        print("Usage: python clear_user_settings.py <user_email>")
        sys.exit(1)
    
    email = sys.argv[1]
    asyncio.run(clear_user_settings(email))

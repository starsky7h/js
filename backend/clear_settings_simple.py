"""
Simple script to clear corrupted JIRA settings using direct SQL.
Does not require app imports.

Usage:
    python clear_settings_simple.py
"""
import asyncio
import asyncpg
import os
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

async def clear_settings():
    """Clear JIRA settings for user with corrupted credentials."""
    # Get database URL from environment
    db_url = os.getenv('DATABASE_URL', 'postgresql+asyncpg://jira:jira@localhost:5432/jira_metrics')
    
    # Convert SQLAlchemy URL to asyncpg format
    # postgresql+asyncpg://user:pass@host:port/db -> postgresql://user:pass@host:port/db
    db_url = db_url.replace('postgresql+asyncpg://', 'postgresql://')
    
    print(f"Connecting to database...")
    
    try:
        # Connect to database
        conn = await asyncpg.connect(db_url)
        
        # Find users with email containing 's.ignatov'
        users = await conn.fetch(
            "SELECT id, email FROM users WHERE email LIKE '%s.ignatov%'"
        )
        
        if not users:
            print("No users found with email containing 's.ignatov'")
            await conn.close()
            return
        
        for user in users:
            print(f"\nFound user: {user['email']} (ID: {user['id']})")
            
            # Delete JIRA settings
            deleted_settings = await conn.execute(
                "DELETE FROM jira_settings WHERE user_id = $1",
                user['id']
            )
            print(f"Deleted JIRA settings: {deleted_settings}")
            
            # Delete project/board selection
            deleted_pb = await conn.execute(
                "DELETE FROM jira_project_boards WHERE user_id = $1",
                user['id']
            )
            print(f"Deleted project/board selection: {deleted_pb}")
            
            print(f"\n✓ Successfully cleared all settings for {user['email']}")
            print("  User can now reconfigure JIRA connection from scratch")
        
        await conn.close()
        print("\nDone!")
        
    except Exception as e:
        print(f"Error: {e}")
        print("\nTroubleshooting:")
        print("1. Make sure PostgreSQL is running")
        print("2. Check DATABASE_URL in backend/.env")
        print("3. Verify database credentials")


if __name__ == "__main__":
    asyncio.run(clear_settings())

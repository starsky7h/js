# Installation Guide for WSL (Windows Subsystem for Linux)

## Problem
`asyncpg` and `pydantic-core` require C compiler and PostgreSQL development headers to build from source.

## Solution

### Step 1: Install System Dependencies

```bash
# Update package list
sudo apt-get update

# Install build tools and PostgreSQL development headers
sudo apt-get install -y python3-dev build-essential libpq-dev

# Optional: Install PostgreSQL client tools
sudo apt-get install -y postgresql-client
```

### Step 2: Upgrade pip and setuptools

```bash
# Make sure you're in the backend directory
cd backend

# Activate virtual environment (if not already activated)
source venv/bin/activate

# Upgrade pip, setuptools, and wheel
pip install --upgrade pip setuptools wheel
```

### Step 3: Install Python Dependencies

```bash
# Install dependencies
pip install -r requirements.txt
```

## Alternative: Use Pre-built Wheels

If you still have issues, try installing packages one by one:

```bash
# Install core packages first
pip install fastapi uvicorn[standard]

# Install database packages
pip install sqlalchemy[asyncio] alembic

# Try asyncpg with pre-built wheel
pip install asyncpg --only-binary :all:

# If asyncpg fails, use psycopg (alternative PostgreSQL driver)
# pip install psycopg[binary]

# Install remaining packages
pip install python-jose[cryptography] passlib[bcrypt]
pip install pydantic pydantic-settings
pip install cryptography slowapi python-dotenv
pip install pytest pytest-asyncio hypothesis
```

## Alternative Database Driver: psycopg

If `asyncpg` continues to fail, you can use `psycopg` instead:

### 1. Modify requirements.txt

Replace:
```
asyncpg==0.29.0
```

With:
```
psycopg[binary]==3.1.13
```

### 2. Update database URL in .env

Change from:
```
DATABASE_URL=postgresql+asyncpg://user:password@localhost:5432/jira_metrics
```

To:
```
DATABASE_URL=postgresql+psycopg://user:password@localhost:5432/jira_metrics
```

## Verify Installation

```bash
# Check if packages are installed
pip list | grep -E "asyncpg|pydantic|fastapi"

# Try importing in Python
python -c "import asyncpg; import pydantic; import fastapi; print('All packages imported successfully!')"
```

## Common Issues

### Issue: "pg_config not found"
**Solution:** Install PostgreSQL development headers
```bash
sudo apt-get install -y libpq-dev
```

### Issue: "Python.h not found"
**Solution:** Install Python development headers
```bash
sudo apt-get install -y python3-dev
```

### Issue: "gcc not found"
**Solution:** Install build tools
```bash
sudo apt-get install -y build-essential
```

### Issue: Permission denied
**Solution:** Make sure you're using virtual environment
```bash
source venv/bin/activate
```

## Docker Alternative

If installation continues to fail, consider using Docker:

```bash
# Build Docker image (includes all dependencies)
docker build -t jira-metrics-backend .

# Run container
docker run -p 8000:8000 --env-file .env jira-metrics-backend
```

## Need Help?

If you continue to have issues:
1. Check Python version: `python3 --version` (should be 3.11+)
2. Check pip version: `pip --version`
3. Try creating a fresh virtual environment
4. Consider using Docker for development

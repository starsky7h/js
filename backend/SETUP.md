# Backend Setup Guide

## Quick Start

### 1. Prerequisites
- Python 3.11+
- PostgreSQL 15+
- pip or poetry

### 2. Installation

```bash
# Navigate to backend directory
cd backend

# Create virtual environment
python -m venv venv

# Activate virtual environment
# On Windows:
venv\Scripts\activate
# On Linux/Mac:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt
```

### 3. Configuration

```bash
# Copy environment template
cp .env.example .env

# Edit .env with your configuration
# IMPORTANT: Generate encryption key:
python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"
```

Required environment variables:
- `DATABASE_URL` - PostgreSQL connection string
- `JWT_SECRET_KEY` - Secret for access tokens
- `JWT_REFRESH_SECRET_KEY` - Secret for refresh tokens
- `ENCRYPTION_KEY` - Fernet key for encrypting Jira credentials
- `CORS_ORIGINS` - Allowed origins (e.g., http://localhost:3000)

### 4. Database Setup

```bash
# Run migrations
alembic upgrade head
```

### 5. Run Server

```bash
# Development mode with auto-reload
python run.py

# Or using uvicorn directly
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Server will be available at:
- API: http://localhost:8000
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## Testing

```bash
# Run all tests
pytest

# Run with coverage
pytest --cov=app --cov-report=html

# Run property-based tests only
pytest -m property_test

# Run specific test file
pytest tests/test_auth_properties.py
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login and get tokens
- `POST /api/auth/refresh` - Refresh access token

### Settings (Protected)
- `GET /api/settings` - Get user's Jira settings
- `POST /api/settings` - Create Jira settings
- `PUT /api/settings` - Update Jira settings
- `DELETE /api/settings` - Delete Jira settings

## Development

### Database Migrations

```bash
# Create new migration
alembic revision --autogenerate -m "description"

# Apply migrations
alembic upgrade head

# Rollback one migration
alembic downgrade -1
```

### Code Quality

```bash
# Format code (if using black)
black app/

# Lint code (if using ruff)
ruff check app/
```

## Troubleshooting

### Database Connection Issues
- Verify PostgreSQL is running
- Check DATABASE_URL in .env
- Ensure database exists: `createdb jira_metrics`

### Import Errors
- Ensure virtual environment is activated
- Reinstall dependencies: `pip install -r requirements.txt`

### Migration Errors
- Check database connection
- Verify alembic/env.py configuration
- Try: `alembic stamp head` then `alembic upgrade head`

## Production Deployment

1. Set `APP_ENV=production` in .env
2. Use strong secrets for JWT and encryption keys
3. Configure HTTPS
4. Set up proper logging
5. Use production WSGI server (e.g., gunicorn with uvicorn workers)
6. Set up database backups
7. Configure rate limiting appropriately

```bash
# Production server example
gunicorn app.main:app -w 4 -k uvicorn.workers.UvicornWorker --bind 0.0.0.0:8000
```

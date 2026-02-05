# Jira Metrics Backend

Backend service for Jira Metrics application providing user authentication and Jira settings storage.

## Features

- User registration and authentication with JWT tokens
- Secure storage of Jira connection settings (Server and Cloud)
- Password hashing with bcrypt
- Sensitive data encryption with Fernet (AES-256)
- PostgreSQL database with async support
- CORS and rate limiting for security

## Technology Stack

- **Framework**: FastAPI 0.104+
- **Database**: PostgreSQL 15+ with asyncpg
- **ORM**: SQLAlchemy 2.0+ (async mode)
- **Authentication**: python-jose (JWT), passlib (bcrypt)
- **Encryption**: cryptography (Fernet)
- **Testing**: pytest, pytest-asyncio, hypothesis

## Setup

### Prerequisites

- Python 3.11+
- PostgreSQL 15+
- pip or poetry

### Installation

1. Create virtual environment:
```bash
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

2. Install dependencies:
```bash
pip install -r requirements.txt
```

3. Configure environment variables:
```bash
cp .env.example .env
# Edit .env with your configuration
```

4. Generate encryption key:
```python
from cryptography.fernet import Fernet
print(Fernet.generate_key().decode())
```

5. Run database migrations:
```bash
alembic upgrade head
```

6. Start the server:
```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

## API Documentation

Once the server is running, visit:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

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

## Testing

Run all tests:
```bash
pytest
```

Run with coverage:
```bash
pytest --cov=app --cov-report=html
```

Run property-based tests only:
```bash
pytest -m property_test
```

## Environment Variables

See `.env.example` for all available configuration options.

Required variables:
- `DATABASE_URL` - PostgreSQL connection string
- `JWT_SECRET_KEY` - Secret for access tokens
- `JWT_REFRESH_SECRET_KEY` - Secret for refresh tokens
- `ENCRYPTION_KEY` - Fernet key for encrypting sensitive data

## Project Structure

```
backend/
├── app/
│   ├── core/           # Configuration and utilities
│   ├── models/         # SQLAlchemy models
│   ├── repositories/   # Data access layer
│   ├── routers/        # API endpoints
│   ├── schemas/        # Pydantic schemas
│   ├── services/       # Business logic
│   └── main.py         # Application entry point
├── tests/              # Test suite
├── alembic/            # Database migrations
├── requirements.txt    # Python dependencies
└── .env.example        # Environment variables template
```

## Development

### Database Migrations

Create new migration:
```bash
alembic revision --autogenerate -m "description"
```

Apply migrations:
```bash
alembic upgrade head
```

Rollback migration:
```bash
alembic downgrade -1
```

## Security

- Passwords are hashed with bcrypt (cost factor 12)
- Jira tokens/passwords are encrypted with Fernet (AES-256)
- JWT tokens for stateless authentication
- Rate limiting on authentication endpoints
- CORS configured for allowed origins only
- No sensitive data in logs

## License

See main project LICENSE file.

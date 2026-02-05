# Backend Local Development Setup

## Prerequisites
- Docker Desktop (для PostgreSQL)
- Python 3.11+

## Quick Start

### 1. Запустить PostgreSQL в Docker
```bash
# В корне проекта
docker-compose up -d
```

Проверить, что база работает:
```bash
docker ps
# Должен быть jira-metrics-db с статусом "healthy"
```

### 2. Установить зависимости Python (Windows workaround)

Если возникают ошибки компиляции при `pip install -r requirements.txt`:

**Вариант A: Использовать готовые wheels (рекомендуется)**
```bash
cd backend
python -m pip install --upgrade pip wheel setuptools
pip install --only-binary :all: -r requirements.txt
```

**Вариант Б: Установить каждый пакет отдельно**
```bash
cd backend
pip install fastapi uvicorn[standard] sqlalchemy asyncpg pydantic pydantic-settings python-jose[cryptography] passlib[bcrypt] python-multipart cryptography alembic slowapi pytest pytest-asyncio hypothesis aiosqlite
```

### 3. Настроить окружение
```bash
cd backend
cp .env.example .env
```

Проверь, что в `.env` правильный `DATABASE_URL`:
```
DATABASE_URL=postgresql+asyncpg://jira:jira@localhost:5432/jira_metrics
```

### 4. Запустить миграции
```bash
cd backend
alembic upgrade head
```

### 5. Запустить backend
```bash
cd backend
python run.py
```

Backend будет доступен:
- API: http://localhost:8000
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## Остановка

```bash
# Остановить backend: Ctrl+C в терминале

# Остановить PostgreSQL:
docker-compose down

# Удалить данные БД:
docker-compose down -v
```

## Troubleshooting

### Ошибка: "connection refused" при старте backend
Убедись, что PostgreSQL контейнер запущен:
```bash
docker ps | grep jira-metrics-db
```

### Ошибка компиляции asyncpg/pydantic-core
Используй `--only-binary :all:` при установке (см. шаг 2).

### Изменения в коде не подхватываются
`run.py` использует `reload=True`, изменения должны применяться автоматически.
Если нет — перезапусти `python run.py`.

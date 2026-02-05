# JIRA Project and Board Storage

## Overview

Реализована функциональность сохранения выбранного проекта и доски в отдельной таблице БД. Это позволяет часто обновляемым данным (выбор проекта/доски) храниться отдельно от редко меняющихся данных (JIRA credentials).

## Architecture

### Database Schema

**Таблица `jira_project_board`** - хранит выбранный проект и доску пользователя:
- `id` (UUID) - первичный ключ
- `user_id` (UUID) - внешний ключ на пользователя (уникальный)
- `project_id` (String) - ID проекта из JIRA
- `project_key` (String) - ключ проекта (например, "AI")
- `project_name` (String) - название проекта
- `project_data` (Text/JSON) - полный объект проекта из JIRA API
- `board_id` (Integer) - ID доски из JIRA
- `board_name` (String) - название доски
- `board_type` (String) - тип доски (kanban, scrum, etc.)
- `board_data` (Text/JSON) - полный объект доски из JIRA API
- `created_at` (DateTime) - время создания
- `updated_at` (DateTime) - время последнего обновления

### Backend Components

#### Models
- `JiraProjectBoard` (`backend/app/models/jira_project_board.py`) - SQLAlchemy модель

#### Schemas
- `ProjectBoardRequest` - Pydantic схема для сохранения проекта/доски
- `ProjectBoardResponse` - Pydantic схема для ответа

#### Repositories
- `ProjectBoardRepository` (`backend/app/repositories/project_board_repository.py`) - CRUD операции

#### Services
- `ProjectBoardService` (`backend/app/services/project_board_service.py`) - бизнес-логика

#### API Endpoints
В `backend/app/routers/settings.py`:
- `GET /api/settings/project-board` - получить выбранный проект и доску
- `POST /api/settings/project-board` - сохранить/обновить проект и доску
- `DELETE /api/settings/project-board` - удалить выбор проекта и доски

### Frontend Components

#### API Client Methods
В `src/services/apiClient.js`:
- `getProjectBoard()` - получить проект и доску
- `saveProjectBoard(data)` - сохранить проект и доску
- `deleteProjectBoard()` - удалить проект и доску

#### Pages
- `RegisterPage.jsx` - после регистрации перенаправляет на `/setup`
- `LoginPage.jsx` - после входа проверяет наличие проекта/доски:
  - Если есть → перенаправляет на `/` (главная страница)
  - Если нет → перенаправляет на `/setup` (страница настройки)
- `SetupPage.jsx` - обновлена логика загрузки и сохранения:
  - При загрузке проверяет бэкенд на наличие проекта/доски
  - При выборе доски сохраняет выбор на бэкенде
  - Сохраняет также в localStorage для обратной совместимости

## User Scenarios

### Scenario 1: Новый пользователь
1. Пользователь регистрируется
2. Перенаправляется на `/setup`
3. Подключается к JIRA (credentials сохраняются на бэкенде)
4. Выбирает проект и доску (сохраняются на бэкенде)
5. Перенаправляется на главную страницу

### Scenario 2: Возвращающийся пользователь (с сохраненными данными)
1. Пользователь входит в систему
2. Система проверяет наличие проекта/доски на бэкенде
3. Если есть → перенаправляется на главную страницу
4. Если нет → перенаправляется на `/setup` для выбора проекта/доски

### Scenario 3: Пользователь хочет изменить проект/доску
1. На странице `/setup` нажимает "Start Over"
2. Выбирает новый проект и доску
3. Новый выбор сохраняется на бэкенде

## Database Migration

Миграция `002_add_project_board_table.py` создает таблицу `jira_project_board`.

Применить миграцию:
```bash
alembic upgrade head
```

Откатить миграцию:
```bash
alembic downgrade -1
```

## API Examples

### Save Project and Board
```bash
POST /api/settings/project-board
Authorization: Bearer <token>
Content-Type: application/json

{
  "selected_project": {
    "id": "24617",
    "key": "AI",
    "name": "AI",
    "expand": "description,lead,url,projectKeys",
    "self": "https://jira.2gis.ru/rest/api/2/project/24617",
    "avatarUrls": {...},
    "projectTypeKey": "software",
    "archived": false
  },
  "selected_board": {
    "id": 1463,
    "self": "https://jira.2gis.ru/rest/agile/1.0/board/1463",
    "name": "AI Daily Board",
    "type": "kanban"
  }
}
```

### Get Project and Board
```bash
GET /api/settings/project-board
Authorization: Bearer <token>
```

Response:
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "project_id": "24617",
  "project_key": "AI",
  "project_name": "AI",
  "project_data": {...},
  "board_id": 1463,
  "board_name": "AI Daily Board",
  "board_type": "kanban",
  "board_data": {...},
  "created_at": "2024-01-15T10:30:00",
  "updated_at": "2024-01-15T10:30:00"
}
```

### Delete Project and Board
```bash
DELETE /api/settings/project-board
Authorization: Bearer <token>
```

## Backward Compatibility

Система сохраняет выбор проекта и доски также в localStorage для обратной совместимости со старыми версиями приложения, которые работают без бэкенда.

При загрузке SetupPage:
1. Сначала проверяет бэкенд на наличие проекта/доски
2. Если на бэкенде ничего нет, проверяет localStorage
3. Если и там ничего нет, начинает с шага 0 (подключение к JIRA)

## Implementation Details

### JSON Storage
Полные объекты проекта и доски хранятся как JSON в текстовых полях:
- `project_data` - полный объект проекта из JIRA API
- `board_data` - полный объект доски из JIRA API

Это позволяет сохранить всю информацию для последующего использования без дополнительных запросов к JIRA.

### Validation
`ProjectBoardService` валидирует наличие обязательных полей:
- Для проекта: `id`, `key`, `name`
- Для доски: `id`, `name`, `type`

### Error Handling
- 404 Not Found - если проект/доска не найдены для пользователя
- 400 Bad Request - если данные не прошли валидацию
- 401 Unauthorized - если пользователь не аутентифицирован

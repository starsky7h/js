# Quick Start Guide: Project and Board Storage Feature

## What Was Implemented

Система теперь сохраняет выбранный проект и доску в отдельной таблице БД, отделенной от JIRA credentials. Это позволяет часто обновляемым данным (выбор проекта/доски) храниться отдельно от редко меняющихся данных (JIRA credentials).

## Key Changes

### Backend
- ✅ New model: `JiraProjectBoard`
- ✅ New repository: `ProjectBoardRepository`
- ✅ New service: `ProjectBoardService`
- ✅ New schema: `ProjectBoardRequest/Response`
- ✅ 3 new API endpoints in `/api/settings/project-board`
- ✅ Database migration: `002_add_project_board_table.py`

### Frontend
- ✅ 3 new API methods in `apiClient.js`
- ✅ Updated `RegisterPage.jsx` - redirect to setup after registration
- ✅ Updated `LoginPage.jsx` - check project/board and redirect appropriately
- ✅ Updated `SetupPage.jsx` - load and save project/board from backend

## Getting Started

### 1. Apply Database Migration

```bash
cd backend
alembic upgrade head
```

### 2. Restart Backend

```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### 3. Restart Frontend

```bash
npm start
```

### 4. Test the Feature

#### New User Flow
1. Go to http://localhost:3000/register
2. Register new account
3. Should redirect to `/setup` page
4. Connect to JIRA
5. Select project and board
6. Should redirect to main page

#### Returning User Flow
1. Go to http://localhost:3000/login
2. Login with existing account
3. If project/board exist → redirect to main page
4. If project/board don't exist → redirect to setup page

## API Endpoints

### GET /api/settings/project-board
Get user's selected project and board

```bash
curl -X GET http://localhost:8000/api/settings/project-board \
  -H "Authorization: Bearer <token>"
```

### POST /api/settings/project-board
Save or update project and board

```bash
curl -X POST http://localhost:8000/api/settings/project-board \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "selected_project": {...},
    "selected_board": {...}
  }'
```

### DELETE /api/settings/project-board
Delete project and board selection

```bash
curl -X DELETE http://localhost:8000/api/settings/project-board \
  -H "Authorization: Bearer <token>"
```

## Database Schema

New table: `jira_project_board`

```sql
CREATE TABLE jira_project_board (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL UNIQUE,
    project_id VARCHAR(255) NOT NULL,
    project_key VARCHAR(255) NOT NULL,
    project_name VARCHAR(500) NOT NULL,
    project_data TEXT NOT NULL,
    board_id INTEGER NOT NULL,
    board_name VARCHAR(500) NOT NULL,
    board_type VARCHAR(50) NOT NULL,
    board_data TEXT NOT NULL,
    created_at TIMESTAMP NOT NULL,
    updated_at TIMESTAMP NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
```

## User Workflows

### Workflow 1: New User
```
Register → Setup (step 0) → Connect JIRA → Select Project → Select Board → Main Page
```

### Workflow 2: Returning User (with saved data)
```
Login → Check Backend → Found → Main Page
```

### Workflow 3: Returning User (without saved data)
```
Login → Check Backend → Not Found → Setup Page
```

### Workflow 4: Change Project/Board
```
Setup Page → Start Over → Select New Project → Select New Board → Main Page
```

## Files Created

### Backend
- `backend/app/models/jira_project_board.py`
- `backend/app/repositories/project_board_repository.py`
- `backend/app/services/project_board_service.py`
- `backend/app/schemas/project_board.py`
- `backend/alembic/versions/002_add_project_board_table.py`

### Frontend
- (No new files, only modifications to existing files)

### Documentation
- `JIRA_PROJECT_BOARD_STORAGE.md` - Full technical documentation
- `TESTING_PROJECT_BOARD_FEATURE.md` - Testing guide
- `IMPLEMENTATION_SUMMARY.md` - Implementation details
- `IMPLEMENTATION_CHECKLIST.md` - Deployment checklist
- `QUICK_START_GUIDE.md` - This file

## Files Modified

### Backend
- `backend/app/models/user.py` - Added relationship
- `backend/app/models/__init__.py` - Added import
- `backend/app/routers/settings.py` - Added 3 endpoints

### Frontend
- `src/services/apiClient.js` - Added 3 methods
- `src/pages/RegisterPage.jsx` - Updated redirect
- `src/pages/LoginPage.jsx` - Added project/board check
- `src/pages/SetupPage.jsx` - Updated load/save logic

## Testing

See `TESTING_PROJECT_BOARD_FEATURE.md` for comprehensive testing guide.

Quick test:
1. Register new user
2. Connect to JIRA
3. Select project and board
4. Verify redirect to main page
5. Logout and login again
6. Verify redirect to main page (not setup)

## Troubleshooting

### Migration fails
```bash
# Check migration status
alembic current

# Downgrade and retry
alembic downgrade -1
alembic upgrade head
```

### API returns 404
- Verify user is authenticated
- Verify project/board exists for user
- Check database: `SELECT * FROM jira_project_board WHERE user_id = '<user_id>';`

### Frontend doesn't redirect
- Check browser console for errors
- Check network tab for API responses
- Verify backend is running and accessible

### Data not persisting
- Check database connection
- Verify migration was applied
- Check database logs

## Rollback

If needed to rollback:

```bash
# Downgrade database
alembic downgrade -1

# Revert code changes
git checkout HEAD~1 -- backend/app/models/user.py
git checkout HEAD~1 -- backend/app/models/__init__.py
git checkout HEAD~1 -- backend/app/routers/settings.py
git checkout HEAD~1 -- src/services/apiClient.js
git checkout HEAD~1 -- src/pages/RegisterPage.jsx
git checkout HEAD~1 -- src/pages/LoginPage.jsx
git checkout HEAD~1 -- src/pages/SetupPage.jsx

# Restart services
```

## Performance Notes

- Project/board data stored as JSON (preserves full JIRA objects)
- Queries indexed on `user_id` for fast lookups
- Each user can have only one project/board selection (unique constraint)
- No N+1 queries (single query per user)

## Security Notes

- All endpoints require JWT authentication
- User can only access their own data
- Credentials stored separately in `jira_settings` table
- Project/board data is not encrypted (can be viewed in database)

## Next Steps

1. ✅ Apply migration
2. ✅ Restart services
3. ✅ Test all workflows
4. ✅ Deploy to production
5. ✅ Monitor for issues

## Support

For issues or questions:
1. Check `TESTING_PROJECT_BOARD_FEATURE.md` for test scenarios
2. Check `JIRA_PROJECT_BOARD_STORAGE.md` for technical details
3. Check database logs
4. Check application logs

---

**Status:** ✅ Ready for deployment
**Last Updated:** 2024-01-15

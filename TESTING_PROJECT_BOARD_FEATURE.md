# Testing Project and Board Storage Feature

## Prerequisites

1. Backend running: `uvicorn app.main:app --reload --host 0.0.0.0 --port 8000`
2. Frontend running: `npm start`
3. PostgreSQL database with migrations applied: `alembic upgrade head`

## Test Scenarios

### Test 1: New User Registration and Setup

**Steps:**
1. Open http://localhost:3000/register
2. Register new user:
   - Email: `test@example.com`
   - Password: `password123`
   - Confirm Password: `password123`
3. Click "Зарегистрироваться"
4. Should redirect to `/setup` page

**Expected Result:**
- User is created in database
- User is redirected to setup page
- Setup page shows step 0 (Connect to JIRA)

**Verify in Database:**
```sql
SELECT * FROM users WHERE email = 'test@example.com';
```

---

### Test 2: JIRA Connection and Settings Save

**Steps:**
1. On setup page, fill JIRA connection form:
   - JIRA Type: Cloud
   - JIRA URL: https://jira.example.com
   - Email: jira@example.com
   - API Token: your_token_here
2. Click "Connect"

**Expected Result:**
- Settings are saved to backend
- Page advances to step 1 (Select Project)
- No errors in console

**Verify in Database:**
```sql
SELECT * FROM jira_settings WHERE user_id = (SELECT id FROM users WHERE email = 'test@example.com');
```

---

### Test 3: Project and Board Selection

**Steps:**
1. On step 1, select a project from the list
2. Click "Select"
3. On step 2, select a board from the list
4. Click "Select"
5. On step 3, verify selections are displayed
6. Click "Перейти к дашборду"

**Expected Result:**
- Project and board are saved to backend
- Page redirects to main page (/)
- No errors in console

**Verify in Database:**
```sql
SELECT * FROM jira_project_board WHERE user_id = (SELECT id FROM users WHERE email = 'test@example.com');
```

---

### Test 4: Login with Existing Project/Board

**Steps:**
1. Logout from current session
2. Go to http://localhost:3000/login
3. Login with same credentials:
   - Email: `test@example.com`
   - Password: `password123`
4. Click "Войти"

**Expected Result:**
- User is authenticated
- System checks for project/board on backend
- User is redirected to main page (/) since project/board exist
- No redirect to setup page

**Console Output:**
```
Project and board found, redirecting to main page
```

---

### Test 5: Login without Project/Board

**Steps:**
1. Create new user or delete project/board for existing user:
   ```sql
   DELETE FROM jira_project_board WHERE user_id = (SELECT id FROM users WHERE email = 'test@example.com');
   ```
2. Logout and login again
3. Login with credentials

**Expected Result:**
- User is authenticated
- System checks for project/board on backend
- Project/board not found
- User is redirected to setup page (/setup)

**Console Output:**
```
No project and board, redirecting to setup page
```

---

### Test 6: Change Project/Board

**Steps:**
1. On setup page, click "Start Over"
2. Select different project and board
3. Click "Перейти к дашборду"

**Expected Result:**
- New project and board are saved to backend
- Old values are replaced
- User is redirected to main page

**Verify in Database:**
```sql
SELECT * FROM jira_project_board WHERE user_id = (SELECT id FROM users WHERE email = 'test@example.com');
```

---

### Test 7: API Endpoints

#### Get Project and Board
```bash
curl -X GET http://localhost:8000/api/settings/project-board \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json"
```

#### Save Project and Board
```bash
curl -X POST http://localhost:8000/api/settings/project-board \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "selected_project": {
      "id": "24617",
      "key": "AI",
      "name": "AI Project"
    },
    "selected_board": {
      "id": 1463,
      "name": "AI Daily Board",
      "type": "kanban"
    }
  }'
```

#### Delete Project and Board
```bash
curl -X DELETE http://localhost:8000/api/settings/project-board \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json"
```

---

## Error Cases

### Test 8: Missing Required Fields

**Steps:**
1. Try to save project/board with missing fields:
```bash
curl -X POST http://localhost:8000/api/settings/project-board \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "selected_project": {
      "id": "24617"
    },
    "selected_board": {
      "id": 1463
    }
  }'
```

**Expected Result:**
- 400 Bad Request error
- Error message: "Project data missing required field: key"

---

### Test 9: Unauthorized Access

**Steps:**
1. Try to access project/board endpoint without token:
```bash
curl -X GET http://localhost:8000/api/settings/project-board \
  -H "Content-Type: application/json"
```

**Expected Result:**
- 401 Unauthorized error

---

### Test 10: Not Found

**Steps:**
1. Try to get project/board for user that doesn't have one:
```bash
curl -X GET http://localhost:8000/api/settings/project-board \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json"
```

**Expected Result:**
- 404 Not Found error
- Error message: "Project and board selection not found"

---

## Database Cleanup

To reset test data:

```sql
-- Delete all project/board selections
DELETE FROM jira_project_board;

-- Delete all JIRA settings
DELETE FROM jira_settings;

-- Delete all users
DELETE FROM users;
```

Or use Alembic to reset database:

```bash
alembic downgrade base
alembic upgrade head
```

---

## Debugging

### Check Backend Logs
Look for console output in backend terminal for:
- Request/response details
- Validation errors
- Database operation logs

### Check Frontend Logs
Open browser DevTools (F12) and check:
- Console for JavaScript errors
- Network tab for API requests/responses
- Application tab for localStorage data

### Check Database
Use PostgreSQL client to verify data:
```bash
psql -U postgres -d jira_metrics -c "SELECT * FROM jira_project_board;"
```

---

## Performance Notes

- Project and board data is stored as JSON, allowing full JIRA object preservation
- Queries are indexed on `user_id` for fast lookups
- Each user can have only one project/board selection (unique constraint on `user_id`)

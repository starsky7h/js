# localStorage Security Cleanup

## Problem

Previously, sensitive JIRA credentials (baseUrl, username, password, apiToken) were being stored in browser localStorage, which is a security risk:

- localStorage is accessible to any JavaScript code on the page
- Credentials could be exposed through XSS attacks
- Data persists even after browser restart
- No encryption at rest

## Solution

Implemented a secure architecture where:

1. **Sensitive credentials** → Stored ONLY in backend database (encrypted with Fernet AES-256)
2. **Non-sensitive selections** → Stored in localStorage (project, board selections only)

## Changes Made

### 1. Updated `storageService.js`

- Added `saveJiraSelections()` - saves only project/board selections
- Added `migrateJiraConfig()` - removes sensitive data from existing localStorage
- Deprecated `saveJiraConfig()` with warning for backward compatibility

### 2. Updated `JiraConnectionForm.jsx`

- Removed localStorage save of credentials
- Credentials are passed to parent component only (saved to backend in SetupPage)

### 3. Updated `SetupPage.jsx`

- Changed to use `saveJiraSelections()` instead of `saveJiraConfig()`
- Only saves project/board selections to localStorage
- Credentials are saved to backend via `apiClient.createSettings()`

### 4. Updated `JiraDataContext.jsx`

- Added `getJiraCredentials()` helper function
- Fetches credentials from backend instead of localStorage
- Updates baseUrl from backend settings automatically

### 5. Updated `App.jsx`

- Calls `migrateJiraConfig()` on app mount
- Automatically cleans up existing localStorage on first load
- Logs migration for debugging

### 6. Added Tests

- Created `storageService.test.js` with comprehensive test coverage
- Tests verify sensitive data is never saved to localStorage
- Tests verify migration removes sensitive data

## Migration Process

When users load the app after this update:

1. `App.jsx` calls `storageService.migrateJiraConfig()`
2. Migration checks for sensitive fields in localStorage
3. If found, removes: `baseUrl`, `username`, `password`, `apiToken`, `serverType`
4. Keeps only: `selectedProject`, `selectedBoard`
5. Logs migration for debugging

## localStorage Structure

### Before (INSECURE):
```json
{
  "baseUrl": "https://jira.2gis.ru",
  "username": "s.ignatov",
  "password": "%yRNa7QU+HFQtgE",
  "apiToken": "",
  "serverType": "server",
  "selectedProject": { "id": "11911", "key": "ERM", "name": "ERM" },
  "selectedBoard": { "id": 1128, "name": "ERM Kanban", "type": "kanban" }
}
```

### After (SECURE):
```json
{
  "selectedProject": { "id": "11911", "key": "ERM", "name": "ERM" },
  "selectedBoard": { "id": 1128, "name": "ERM Kanban", "type": "kanban" }
}
```

## Backend Storage

Credentials are now stored securely in PostgreSQL:

- Passwords/tokens encrypted with Fernet (AES-256)
- Accessed only via authenticated API calls
- JWT token required for all settings operations
- Automatic token expiration and refresh

## Data Flow

### Setup Flow:
1. User enters credentials in `JiraConnectionForm`
2. Credentials validated against JIRA API
3. Credentials saved to backend via `apiClient.createSettings()`
4. Only project/board selections saved to localStorage

### Usage Flow (After Login):
1. User logs in and gets JWT token
2. `App.jsx` checks backend for saved JIRA settings
3. If settings exist, app is marked as configured
4. `JiraDataContext` automatically loads:
   - Credentials from backend via `getJiraCredentials()`
   - Project/board selections from localStorage
5. JIRA API calls made with backend credentials
6. User can immediately start using the app without re-entering credentials

### Auto-Loading on Mount:
- `App.jsx` checks both backend settings AND localStorage selections
- `JiraDataContext` fetches baseUrl from backend automatically
- If both exist, user is redirected to MainPage
- If only backend settings exist, user goes to SetupPage to select project/board

## Testing

Run tests:
```bash
npm test -- src/services/__tests__/storageService.test.js
```

All 6 tests pass:
- ✓ should save only non-sensitive data
- ✓ should remove sensitive credentials from existing config
- ✓ should return false if no migration needed
- ✓ should handle empty localStorage
- ✓ should load saved config
- ✓ should return null if no config exists

## Security Benefits

1. **XSS Protection**: Credentials not accessible via localStorage
2. **Encryption at Rest**: Backend encrypts sensitive data
3. **Access Control**: JWT authentication required
4. **Audit Trail**: Backend can log credential access
5. **Centralized Management**: Admin can revoke/update credentials
6. **Session Expiration**: Tokens expire, forcing re-authentication

## Backward Compatibility

- Migration runs automatically on app load
- Existing users' localStorage cleaned up transparently
- No manual intervention required
- Project/board selections preserved

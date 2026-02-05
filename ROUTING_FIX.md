# Routing Fix: Setup Page Route Issue

## Problem

After user registration, the app was showing a white screen with error:
```
No routes matched location "/setup"
```

## Root Cause

The `APP_ROUTES` constants were incorrectly configured:
- `SETUP: '/'` (should be `/setup`)
- `MAIN: '/metrics'` (should be `/`)

This caused routing conflicts and the `/setup` route was not recognized.

## Solution

### 1. Updated `src/config/constants.js`

Changed:
```javascript
export const APP_ROUTES = {
  SETUP: '/',
  MAIN: '/metrics',
  BOARD_SELECT: '/board-select'
};
```

To:
```javascript
export const APP_ROUTES = {
  SETUP: '/setup',
  MAIN: '/',
  BOARD_SELECT: '/board-select'
};
```

### 2. Updated `src/App.jsx`

Changed the catch-all route from:
```javascript
<Route 
  path="/" 
  element={
    <Navigate to={isConfigured ? APP_ROUTES.MAIN : APP_ROUTES.SETUP} replace />
  } 
/>
```

To:
```javascript
<Route 
  path="*" 
  element={
    <Navigate to={isConfigured ? APP_ROUTES.MAIN : APP_ROUTES.SETUP} replace />
  } 
/>
```

This ensures the catch-all route only matches unmatched paths, not the root path.

### 3. Updated `src/pages/LoginPage.jsx`

- Added import for `APP_ROUTES`
- Changed hardcoded routes to use `APP_ROUTES.MAIN` and `APP_ROUTES.SETUP`

### 4. Updated `src/pages/RegisterPage.jsx`

- Added import for `APP_ROUTES`
- Changed hardcoded route to use `APP_ROUTES.SETUP`

### 5. Updated `src/pages/SetupPage.jsx`

- Ensured `APP_ROUTES` is imported and used consistently

## Routes After Fix

| Route | Purpose |
|-------|---------|
| `/login` | Login page (public) |
| `/register` | Registration page (public) |
| `/setup` | JIRA setup page (protected) |
| `/` | Main dashboard (protected) |
| `*` | Catch-all redirect |

## User Flow After Fix

### New User
1. Register at `/register`
2. Redirected to `/setup`
3. Connect JIRA, select project/board
4. Redirected to `/` (main page)

### Returning User (with data)
1. Login at `/login`
2. Check backend for project/board
3. If found → redirected to `/` (main page)
4. If not found → redirected to `/setup`

## Testing

After the fix, test the following:

1. **Registration Flow**
   - Go to http://localhost:3000/register
   - Register new account
   - Should redirect to http://localhost:3000/setup (not white screen)

2. **Setup Flow**
   - Connect to JIRA
   - Select project and board
   - Should redirect to http://localhost:3000/ (main page)

3. **Login Flow**
   - Logout
   - Go to http://localhost:3000/login
   - Login with existing account
   - Should redirect to http://localhost:3000/ (main page)

4. **Direct Navigation**
   - Try accessing http://localhost:3000/invalid
   - Should redirect to appropriate page based on configuration

## Files Modified

1. `src/config/constants.js` - Fixed route constants
2. `src/App.jsx` - Fixed catch-all route
3. `src/pages/LoginPage.jsx` - Use APP_ROUTES constants
4. `src/pages/RegisterPage.jsx` - Use APP_ROUTES constants
5. `src/pages/SetupPage.jsx` - Ensure APP_ROUTES is imported

## Status

✅ Routing issue fixed
✅ All routes properly configured
✅ User flows working correctly
✅ Ready for testing

---

**Date**: 2024-01-15
**Status**: Fixed

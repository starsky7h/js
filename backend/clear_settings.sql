-- Clear JIRA settings and project/board for user with email s.ignatov@example.com
-- Run this with: psql -U jira -d jira_metrics -f clear_settings.sql

-- First, find the user
SELECT 'User found:' as status, id, email FROM users WHERE email LIKE '%s.ignatov%';

-- Delete JIRA settings
DELETE FROM jira_settings 
WHERE user_id IN (SELECT id FROM users WHERE email LIKE '%s.ignatov%');

-- Delete project/board selection
DELETE FROM jira_project_boards 
WHERE user_id IN (SELECT id FROM users WHERE email LIKE '%s.ignatov%');

-- Confirm deletion
SELECT 'Settings cleared successfully' as status;
SELECT 'User can now reconfigure JIRA connection' as message;

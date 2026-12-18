IE DAILY — USERS & TEAM ACCESS FIX

This patch restores the database management controls that were hidden by the hardcodedUsersV1Style CSS rule.

Replace the root index.html with this file, then deploy/restart the app and press Ctrl+F5.

Restored controls:
- Add User (writes to Supabase users + user_team_roles)
- Import / Template (App Admin only)
- Add Team (writes to Supabase teams)
- Edit / Delete actions in the user table
- Show in reports toggle for App Admin

The existing 20-multiTeamRolesV1 logic already implements these operations. This patch removes the CSS rule that forcibly hid the buttons and disabled the Show toggle. It does not alter the database schema.

Note: Team edit/delete is not present in the current application code; this patch restores Create Team only. Team edit/delete requires a separate safe cascade design because team codes are referenced by user memberships and operational records.


UPDATE 2026-12-18
1. Run SUPABASE_MIGRATION_20261218.sql in Supabase SQL Editor before deploying. It adds public.tasks.note and adds Hank's secondary Cover Drawing membership (existing Hank account, password set to 8762).
2. Hank already exists in data/users_rows.csv as a PE member. His password is updated to 8762. The app uses one login per person, so do not create a duplicate Hank login. The SQL migration adds Cover Drawing as his secondary team membership through public.user_team_roles.
3. Task form includes Note; notes are stored in public.tasks.note and displayed in Daily Tracking / My Tasks.
4. Completed Date (Actual Date) is constrained to be on or after Start Date.

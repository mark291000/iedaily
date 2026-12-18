IE DAILY - PATCH: TWO HANK LOGINS + TASK NOTE

Upload ONLY these files to the same GitHub paths:
  index.html
  js/core/02-app-core.js
  data/users_rows.csv

Supabase SQL Editor (run once if public.tasks.note does not exist):
  SUPABASE_MIGRATION_20261218.sql
Do not upload the SQL file to GitHub unless you maintain migrations there.

Accounts:
  Hank / 8762 => PE (existing account unchanged)
  Hank / 4567 => Cover Drawing (new account, CSV id 114)
Login matches BOTH name and password.

Note:
  Save/edit/import -> public.tasks.note -> Daily Tracking and My Tasks.
  Verify SQL migration and Supabase RLS if writes fail.
  Clear cache with Ctrl+F5 after GitHub deployment.

IMPORTANT: This app stores passwords in public CSV/client JavaScript.
Do not treat this as secure authentication; migrate to Supabase Auth before sensitive deployment.

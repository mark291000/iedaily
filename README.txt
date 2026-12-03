APP V1.5.0 OVERWRITE PATCH

Copy the contents of this ZIP into the repository root and allow overwrite.
Required exact paths:
- js/core/02-app-core.js
- js/modules/45-hardcodedUsersV1.js

Both files register version 1.5.0 in window.__appFiles.
The hardcoded login module reads accounts, passwords, Team, Role and permissions from data/users_rows.csv.
Keep your current data/users_rows.csv on the server. It must include a password column.

HARDCODED CSV AUTH REPLACEMENT

Replace files using the exact paths in this ZIP.

Main changes:
- Login account, password, Team, Role, status and report visibility come from data/users_rows.csv.
- No Supabase Auth/session lookup is used.
- Supabase remains only as the application data database for tasks, projects, capacity and time off.
- App Admin can switch all teams. Team Admin can edit the assigned CSV team and view other teams read-only.

Important:
- Serve through HTTP/HTTPS (GitHub Pages is supported). Opening index.html directly with file:// may block CSV fetch.
- To change access, edit data/users_rows.csv and redeploy.

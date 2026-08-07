Doctor Panel - HealPoint

This is a standalone React (Vite) application for doctors.

Run locally:
1. cd doctor-panel
2. npm install
3. npm run dev

Default dev server: http://localhost:5175

Notes:
- The frontend calls backend endpoints at the same host by default (relative paths). When running backend separately (server-with-client), ensure CORS or proxy settings allow requests from port 5175 to the server port (default 8080).
- Login endpoint used by the scaffold: POST /api/v1/doctor-auth/login
- Protected APIs should use Authorization: Bearer <token> header returned from login.

Next steps:
- Expand pages (appointments, patients, earnings, schedule)
- Implement full UI and server integration for each feature
- Add tests and deploy scripts

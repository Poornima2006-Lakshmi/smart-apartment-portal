# Apartment Management System (Frontend Only)

Modern role-based Apartment Management System using:
- HTML + CSS + Vanilla JavaScript
- JSON files for initial seed data
- localStorage for runtime updates

## Folder Structure

```text
FSD_smart_residency/
├── index.html
├── login.html
├── signup.html
├── user-dashboard.html
├── admin-dashboard.html
├── css/
│   ├── base.css
│   ├── auth.css
│   └── dashboard.css
├── js/
│   ├── storage.js
│   ├── common.js
│   ├── theme.js
│   ├── auth.js
│   ├── user.js
│   └── admin.js
└── data/
    ├── users.json
    ├── complaints.json
    ├── notifications.json
    └── voting.json
```

## Demo Credentials

- Admin: `admin@residency.com` / `admin123`
- Family User: `rahul@residency.com` / `user123`

## Features Included

- Login/Signup with role-based redirects
- Family dashboard:
  - Raise complaint with priority
  - View complaint status (color badges)
  - View notifications + scrolling announcement banner
  - Vote once only
  - Emergency alert button
  - Dark mode toggle
- Admin dashboard:
  - View/manage all complaints
  - Update complaint status
  - High-priority complaint highlighting
  - Add/delete notifications
  - Create/update voting candidates
  - Activate/deactivate voting
  - Reset votes
  - View live vote results
- Persistent client-side data via `localStorage`

## Run

Use a local server (important for loading JSON through `fetch`):

- VS Code Live Server, or
- `npx serve .` in this folder

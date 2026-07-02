# Multi-Tenant Feature Flag Management System

A SaaS-like feature-flag management system with a Node.js/Express backend and three separate frontend applications.

## Architecture

```
┌────────────────────┐  ┌────────────────────┐  ┌────────────────────┐
│  Super Admin App   │  │    Admin App        │  │    User App        │
│  (Login + Orgs)    │  │  (Signup/Login +    │  │  (Check flag       │
│                    │  │   Flag Management)  │  │   status)          │
└────────┬───────────┘  └────────┬───────────┘  └────────┬───────────┘
         │                       │                       │
         └───────────────────────┼───────────────────────┘
                                 │  HTTP / REST
                    ┌────────────▼────────────┐
                    │   Express.js Backend    │
                    │   (JWT Auth + RBAC)     │
                    │                         │
                    │   SQLite Database       │
                    └─────────────────────────┘
```

## Tech Stack

| Layer      | Technology                  |
|------------|-----------------------------|
| Backend    | Node.js + Express           |
| Database   | SQLite (via sql.js - pure WASM) |
| Auth       | Custom JWT (jsonwebtoken)   |
| Passwords  | bcryptjs                    |
| Frontend   | React + Vite + Vanilla CSS (Glassmorphism UI) |

## Quick Start

### 1. One-Command Setup & Launch (Recommended)

Thanks to the root monorepo setup, you can install dependencies for both the backend and frontend, seed the database, and start **both servers simultaneously** with a single command from the project root:

```bash
npm install
npm run seed     # (Optional) Seed SQLite DB with sample organizations & flags
npm run dev
```

This will automatically launch:
- **Backend API Server**: http://localhost:3000
- **React Vite Frontend**: http://localhost:5173

*(Alternatively, you can run them individually by entering the `backend/` and `frontend/` folders and running `npm start` and `npm run dev`).*

### 3. Test the Flow

1. **Super Admin** — Login with `superadmin@system.com` / `SuperAdmin123!`
2. **Super Admin** — Create an organization (e.g., "Acme Corp") → note the org ID
3. **Admin** — Sign up with the org ID from step 2
4. **Admin** — Create feature flags (e.g., `dark_mode`) and toggle them
5. **User** — Enter org name + feature key → see if the feature is enabled

## API Endpoints

### Authentication

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/super-admin/login` | None | Super admin login (static creds) |
| POST | `/api/auth/admin/signup` | None | Register org admin |
| POST | `/api/auth/admin/login` | None | Org admin login |

### Organizations (Super Admin only)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/organizations` | Super Admin | Create organization |
| GET  | `/api/organizations` | Super Admin | List all organizations |

### Feature Flags

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST   | `/api/flags` | Admin | Create flag for admin's org |
| GET    | `/api/flags` | Admin | List flags for admin's org |
| PATCH  | `/api/flags/:id` | Admin | Toggle flag enabled/disabled |
| DELETE | `/api/flags/:id` | Admin | Delete a flag |
| GET    | `/api/flags/check?org_name=X&feature_key=Y` | None | Public: check flag status |

## Database Schema

Three tables: `organizations`, `users`, `feature_flags`.

- **Super Admin** is NOT stored in the DB — authenticates via static config
- **Feature flags** are scoped per organization (unique constraint on `feature_key + organization_id`)
- **Users** have a `role` field (currently only `admin`) and belong to one organization

## Design Decisions

1. **SQLite** — Zero-config, no separate DB server, perfect for a self-contained assignment
2. **Static Super Admin** — No DB record needed; credentials in config/env vars
3. **Public flag check endpoint** — No auth for the user-facing check (in production, you'd use API keys)
4. **JWT tokens** — Stateless auth with role + org_id embedded in the payload
5. **Monorepo** — All apps in one repository for easy setup

## Project Structure

```
multi-tenant-feature-flags/
├── backend/
│   ├── package.json
│   ├── server.js            # Express entry point
│   ├── seed.js              # Database seeding script
│   ├── config.js            # Configuration (JWT, super admin creds, DB)
│   ├── db.js                # SQLite setup & schema
│   ├── middleware/
│   │   └── auth.js          # JWT verification & role guards
│   └── routes/
│       ├── auth.routes.js   # Login & signup
│       ├── org.routes.js    # Organization CRUD
│       └── flags.routes.js  # Feature flag CRUD + check
├── frontend/
│   ├── package.json
│   ├── index.html
│   └── src/
│       ├── main.jsx
│       ├── App.jsx
│       ├── index.css            # Design tokens & glassmorphism UI
│       ├── components/
│       │   ├── Navbar.jsx       # Portal switcher header
│       │   └── Alert.jsx        # Feedback banners
│       ├── context/
│       │   └── AuthContext.jsx  # JWT token & session state
│       └── apps/
│           ├── User/            # End User Portal
│           ├── Admin/           # Org Admin Portal
│           └── SuperAdmin/      # Super Admin Portal
└── README.md
```

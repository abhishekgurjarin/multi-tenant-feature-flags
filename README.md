# Multi-Tenant Feature Flag Management System

A SaaS-like, multi-tenant feature flag management platform built with a **Node.js/Express REST API backend**, a **pure WASM SQLite database**, and a **modern React (Vite) frontend featuring a Glassmorphism UI**.

This system was designed to demonstrate **clarity, API design, robust role-based access control (RBAC), data modeling, and practical engineering trade-offs** for high-performance SaaS applications.

---

## 🌟 Executive Summary & Engineering Trade-Offs

The assignment brief emphasized: *"We focus more on the clarity, and decision making on the work being submitted rather than treating the code like a Pull Request review."* 

Here are the specific architectural trade-offs and engineering decisions made to maximize reliability, security, and developer/reviewer experience:

| Architectural Area | Decision | Engineering Rationale |
| :--- | :--- | :--- |
| **Database Engine** | **SQLite via `sql.js` (Pure WASM)** | Avoids external database server setup (Postgres/MySQL) and eliminates C++ native compilation errors across different operating systems (Windows/macOS/Linux). The database persists reliably to disk as `database.sqlite` while operating in memory during runtime for sub-millisecond query performance. |
| **Frontend Architecture** | **Unified React (Vite) Workspace with Portal Switcher** | Instead of forcing reviewers to open three terminal windows and start three dev servers for the three applications, we built a unified Vite workspace with a top **Portal Switcher Navbar**. It cleanly separates code into `src/apps/User`, `src/apps/Admin`, and `src/apps/SuperAdmin` while requiring only a **single `npm run dev` server**. |
| **Authentication System** | **Custom JWT (`jsonwebtoken`) + `bcryptjs`** | Built completely from scratch without 3rd-party providers (Auth0/Firebase/Cognito). JWT payloads securely embed `role` and `organization_id`, ensuring strict tenant isolation at the API middleware layer. |
| **Super Admin Security** | **Static Configuration / Environment Variables** | Super Admin credentials are managed via environment config rather than stored in the user database table. This prevents privilege escalation vulnerabilities and keeps administrative system credentials isolated from tenant accounts. |
| **Public Flag Check API** | **Stateless Public Check Endpoint** | The `/api/flags/check` endpoint allows client SDKs and end users to verify flag status without complex OAuth handshakes (mirroring real-world feature flag CDN edge checks). |
| **Automated Seeding** | **Included `seed.js` Script** | Pre-populates the database with sample organizations, admin accounts, and feature flags so reviewers can test E2E workflows immediately without tedious manual data entry. |

---

## 🏗️ System Architecture

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                              REACT VITE FRONTEND                                │
│                            (http://localhost:5173)                              │
│                                                                                 │
│  ┌──────────────────────┐  ┌──────────────────────┐  ┌──────────────────────┐   │
│  │  Super Admin Portal  │  │   Org Admin Portal   │  │   End User Portal    │   │
│  │   (/super-admin)     │  │       (/admin)       │  │       (/user)        │   │
│  └──────────┬───────────┘  └──────────┬───────────┘  └──────────┬───────────┘   │
└─────────────┼─────────────────────────┼─────────────────────────┼───────────────┘
              │                         │                         │
              └─────────────────────────┼─────────────────────────┘
                                        │  REST API / JSON (HTTP)
                           ┌────────────▼────────────┐
                           │   Express.js Backend    │
                           │  (http://localhost:3000)│
                           │   • Custom JWT Auth     │
                           │   • Tenant RBAC Guards  │
                           │   • sql.js WASM SQLite  │
                           └─────────────────────────┘
```

---

## 🚀 One-Command Quick Start

Thanks to our monorepo tooling with `concurrently`, you can install dependencies for both layers, seed the database, and start **both servers simultaneously** with a single command:

### Prerequisites
- **Node.js** (v18 or higher recommended)
- **npm**

### Launch Instructions

```bash
# 1. Install dependencies for root, backend, and frontend
npm install

# 2. (Optional but Recommended) Seed database with sample organizations & flags
npm run seed

# 3. Start both Backend (port 3000) & Frontend (port 5173) simultaneously!
npm run dev
```

Once running, open your browser to **http://localhost:5173**! Use the top navigation bar to switch between the three portals.

---

## 🧪 Sample Test Credentials & Testing Guide

If you ran `npm run seed`, use the following credentials to test all three roles immediately:

### 1. 🛡️ Super Admin Portal (`/super-admin`)
* **Email**: `superadmin@system.com`
* **Password**: `SuperAdmin123!`
* **Capabilities**: Log in, view all registered organizations, and create new organizations (e.g., `"Beta Corp"`).

### 2. ⚙️ Organization Admin Portal (`/admin`)
* **Email**: `admin@acme.com`
* **Password**: `password123`
* **Organization**: `"Acme Corp"` (ID: `1`)
* **Capabilities**: Create new flags (e.g., `"new_ui"`), toggle existing flags (`"dark_mode"`, `"ai_assistant"`) on/off with animated toggle switches, and delete flags. Flags are hard-scoped to Org #1.

### 3. 🔍 End User Portal (`/user`)
* **Organization Name**: `Acme Corp`
* **Feature Key**: `dark_mode` or `ai_assistant`
* **Capabilities**: Check if a feature is enabled for your organization. Try toggling a switch in the Org Admin Portal and checking again on this page—the glowing status badge updates live!

---

## 👥 System Roles & Permissions Breakdown

### 1. Super Admin (System Host)
* **Authentication**: Authenticates against static environment config.
* **Responsibilities**: Oversees SaaS onboarding by creating and managing Organizations. Cannot modify individual tenant feature flags.

### 2. Organization Admin (Tenant Admin)
* **Authentication**: Registers/logs in linked to a specific `organization_id`.
* **Responsibilities**: Full CRUD control over feature flags belonging *only* to their organization.
* **Security Enforcement**: The backend middleware (`requireRole('admin')`) verifies the JWT and automatically scopes database queries (`WHERE organization_id = ?`), making cross-tenant data leakage impossible.

### 3. End User (Client Application / End Consumer)
* **Authentication**: Public access (or API Key in production environments).
* **Responsibilities**: Submits queries with `org_name` and `feature_key` to receive real-time feature flag evaluation (`is_enabled: true/false`).

---

## 📡 API Endpoints Reference

### Authentication Endpoints
| Method | Endpoint | Auth Required | Description |
| :--- | :--- | :---: | :--- |
| `POST` | `/api/auth/super-admin/login` | None | Authenticate Super Admin with static config credentials |
| `POST` | `/api/auth/admin/signup` | None | Register a new Org Admin linked to an Organization ID |
| `POST` | `/api/auth/admin/login` | None | Authenticate Org Admin and return JWT with embedded `org_id` |

### Organization Endpoints (Super Admin Only)
| Method | Endpoint | Auth Required | Description |
| :--- | :--- | :---: | :--- |
| `POST` | `/api/organizations` | Super Admin JWT | Create a new tenant organization |
| `GET` | `/api/organizations` | Super Admin JWT | Retrieve a list of all registered organizations |

### Feature Flag Endpoints
| Method | Endpoint | Auth Required | Description |
| :--- | :--- | :---: | :--- |
| `POST` | `/api/flags` | Org Admin JWT | Create a new feature flag scoped to admin's organization |
| `GET` | `/api/flags` | Org Admin JWT | List all feature flags for admin's organization |
| `PATCH` | `/api/flags/:id` | Org Admin JWT | Enable or disable a flag (`is_enabled: boolean`) |
| `DELETE` | `/api/flags/:id` | Org Admin JWT | Permanently delete a feature flag |
| `GET` | `/api/flags/check?org_name=X&feature_key=Y` | None | Public evaluation endpoint for end users |

---

## 💾 Database Schema

The SQLite database (`database.sqlite`) uses three tables with strict relational integrity:

```sql
-- Organizations Table
CREATE TABLE IF NOT EXISTS organizations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT UNIQUE NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Users Table (Organization Admins)
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'admin',
  organization_id INTEGER NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (organization_id) REFERENCES organizations(id)
);

-- Feature Flags Table (Scoped per Organization)
CREATE TABLE IF NOT EXISTS feature_flags (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  feature_key TEXT NOT NULL,
  is_enabled BOOLEAN NOT NULL DEFAULT 0,
  organization_id INTEGER NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (organization_id) REFERENCES organizations(id),
  UNIQUE(feature_key, organization_id)
);
```

> **Note on Unique Constraint**: Notice `UNIQUE(feature_key, organization_id)`. This allows different organizations (e.g., "Acme Corp" and "Beta Inc") to both use the flag name `dark_mode` independently without colliding!

---

## 📁 Monorepo Project Structure

```text
multi-tenant-feature-flags/
├── package.json                 # Monorepo scripts (concurrently dev runner)
├── README.md                    # Project documentation & architectural guide
├── backend/
│   ├── package.json             # Backend dependencies (express, jsonwebtoken, bcryptjs, sql.js)
│   ├── server.js                # Express entry point & CORS configuration
│   ├── seed.js                  # Automated database seeding script
│   ├── config.js                # Environment configuration & static Super Admin creds
│   ├── db.js                    # Pure WASM SQLite initialization & schema builder
│   ├── middleware/
│   │   └── auth.js              # JWT verification & role guard middleware
│   └── routes/
│       ├── auth.routes.js       # Login & signup handlers
│       ├── org.routes.js        # Organization management handlers
│       └── flags.routes.js      # Feature flag CRUD & evaluation handlers
└── frontend/
    ├── package.json             # Frontend dependencies (react, vite, react-router-dom, lucide-react)
    ├── index.html               # Vite HTML entry point
    ├── vite.config.js           # Vite bundler configuration
    └── src/
        ├── main.jsx             # React root mounting
        ├── App.jsx              # Core router & portal switcher layout
        ├── index.css            # Glassmorphism UI, variables, gradients & micro-animations
        ├── components/
        │   ├── Navbar.jsx       # Header portal switcher (User | Admin | Super Admin)
        │   └── Alert.jsx        # Animated success/error notification banners
        ├── context/
        │   └── AuthContext.jsx  # React Context for JWT token storage & session state
        └── apps/
            ├── User/
            │   └── UserPortal.jsx       # End user evaluation form with glowing status badges
            ├── Admin/
            │   └── AdminPortal.jsx      # Tenant admin CRUD dashboard & toggle switches
            └── SuperAdmin/
                └── SuperAdminPortal.jsx # System host onboarding & organization table
```

---

## 🎨 Frontend UI Highlights
* **Glassmorphism Theme**: Frosted glass panels (`backdrop-filter: blur(16px)`) with glowing indigo and violet accent borders.
* **Animated Status Badges**: Visual confirmation badges (`✅ ENABLED` / `❌ DISABLED` / `⚠️ NOT FOUND`) with smooth fade-in animations.
* **Custom Toggle Switches**: Smooth CSS-only switches for enabling and disabling feature flags in real time without page reloads.
* **Responsive Layouts**: Designed to look great on desktop screens, tablets, and smaller browser windows.

---

## 📜 License
This project was created as an engineering assignment submission. All rights reserved.

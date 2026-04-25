# Shamba Records

Shamba Records is a full-stack field monitoring platform for coordinators and field agents.

It supports role-based access, field assignment, live map monitoring, stage progression updates, photo evidence uploads, and update history review.

---

## What is currently implemented

### Roles

- `admin` (Coordinator)
- `field_agent` (Field Agent)
- `user` (treated like assignable field user where applicable)

### Field workflow

- Create fields with geolocation and optional image
- Assign fields to agents
- Update stages (`Planted`, `Growing`, `Ready`, `Harvested`)
- Add notes on each update
- Attach photo evidence on field updates
- View latest update + full history (including images)

### Dashboards

- **Coordinator (`/coordinator`)**
  - Field records table
  - Field map view
  - Agent management (promote/demote admin, delete user)
  - Update history modal with image preview
- **Field Agent (`/field-agent`)**
  - Assigned fields list
  - Dedicated update modal (stage, notes, photo upload)
  - History modal + full-screen image preview

### Backend/data

- Firestore-backed persistence (`users`, `fields`, `fieldUpdates`, plus legacy collections)
- JWT-based auth middleware
- Role-aware route protection
- Computed field status logic (`Active`, `At Risk`, `Completed`)

---

## Tech stack

- **Frontend:** Next.js (App Router), React, TypeScript, Tailwind
- **Backend:** Node.js, Express
- **Database:** Firebase Firestore (Firebase Admin SDK)
- **Auth:** JWT + Firebase login support
- **Map:** Leaflet / React-Leaflet
- **Uploads:** UploadThing

---

## Repository structure

- `frontend/` — Next.js app
- `backend/` — Express API server
- `README.md` — project documentation

---

## Quick start

## 1) Install dependencies

In two terminals:

```bash
# Terminal 1
cd backend
npm install

# Terminal 2
cd frontend
npm install
```

## 2) Configure environment variables

### Backend (`backend/.env`)

Required:

```env
PORT=5001
JWT_SECRET=replace_with_strong_secret

FIREBASE_PROJECT_ID=your_project_id
FIREBASE_CLIENT_EMAIL=your_service_account_email
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
```

Optional (email/password reset flow):

```env
FRONTEND_URL=http://localhost:3000
EMAIL_USER=your_email_username
EMAIL_PASS=your_email_password_or_app_password
```

Notes:

- `FIREBASE_PRIVATE_KEY` must preserve escaped newlines (`\n`) in `.env`.
- The backend can run on any port, but align it with frontend `NEXT_PUBLIC_API_URL`.

### Frontend (`frontend/.env`)

Required for API:

```env
NEXT_PUBLIC_API_URL=http://localhost:5001/api
```

Required for Firebase client auth (values from your Firebase web app):

```env
NEXT_PUBLIC_FIREBASE_API_KEY=...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=...
NEXT_PUBLIC_FIREBASE_PROJECT_ID=...
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=...
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=...
NEXT_PUBLIC_FIREBASE_APP_ID=...
NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID=...
```

Required for UploadThing:

```env
UPLOADTHING_TOKEN=your_uploadthing_token
```

Security note: never commit real secrets/tokens to git.

## 3) Run the apps

```bash
# backend
cd backend
npm run dev

# frontend
cd frontend
npm run dev
```

Expected local URLs:

- Frontend: `http://localhost:3000`
- Backend: `http://localhost:5001` (if `PORT=5001`)

---

## Scripts

### Backend

- `npm run dev` — start with nodemon
- `npm start` — start production server

### Frontend

- `npm run dev` — start Next dev server
- `npm run build` — build app
- `npm run start` — run production build
- `npm run lint` — run ESLint

---

## Auth and roles

- New registered users default to role `field_agent`.
- Protected routes use JWT bearer token via `Authorization: Bearer <token>`.
- Admin-only routes are gated in backend middleware.

---

## Field status logic

Defined in `backend/services/fieldStatus.js`:

- `Completed` when stage is `Harvested`
- `At Risk` based on recency/progression risk conditions
- `Active` otherwise

---

## API overview

Base URL: `${NEXT_PUBLIC_API_URL}` (typically `http://localhost:5001/api`)

### Auth

- `POST /auth/register`
- `POST /auth/login`
- `POST /auth/firebase-login`
- `GET /auth/me` (protected)
- `PUT /auth/change-password` (protected)
- `GET /auth/users` (admin)
- `PATCH /auth/users/:id/role` (admin)
- `DELETE /auth/users/:id` (admin)
- `POST /auth/forgot-password`
- `POST /auth/reset-password/:token`

### Fields

- `POST /fields` (admin)
- `GET /fields` (admin/all, non-admin filtered)
- `GET /fields/my`
- `PATCH /fields/:id/assign` (admin)
- `PATCH /fields/:id/stage`
- `POST /fields/:id/updates` (supports `stage`, `notes`, `imageUrl`)
- `GET /fields/:id/updates`

### Dashboard

- `GET /dashboard/summary`

### Legacy (still mounted)

- `/plantings`
- `/analytics`
- `/community`

---

## UI routes

- `/` — landing page
- `/login` — sign in
- `/register` — sign up
- `/coordinator` — coordinator/admin dashboard
- `/field-agent` — field agent dashboard

---

## Notes and troubleshooting

- If the frontend cannot reach API, verify `NEXT_PUBLIC_API_URL` matches backend port.
- If Firebase fails at startup, verify all `FIREBASE_*` backend env vars are set.
- If uploads fail, verify `UPLOADTHING_TOKEN` in frontend env.
- If map styles look broken, ensure frontend global styles are loading and app started cleanly.

---

## Suggested local test flow

1. Register/login two accounts.
2. Promote one user to `admin` (via Firestore or admin tools).
3. Login as admin and create + assign fields.
4. Login as field agent and submit updates with notes + photos.
5. Return to coordinator view and verify latest update thumbnails and full history previews.

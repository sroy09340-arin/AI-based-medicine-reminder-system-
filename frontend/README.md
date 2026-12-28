# MediRemind — Frontend (`frontend/`)

React.js (Vite) frontend for the **AI Based Medicine Reminder System** (**Team CSE4104-7F-T04**, Course **CSE4104**, Section **7F**), built to match the approved Week 05 UI/UX wireframes (`CSE4104-7F-T04_UIDesign(1).pdf`) and integrated with the Week 06 Django REST Framework backend.

## Technology Stack

| Layer | Package / Tool |
|---|---|
| Framework | React 18 + Vite 6 |
| Routing | React Router v6 (`react-router-dom`) |
| HTTP & Auth | Axios with JWT Bearer interceptor & auto-refresh |
| Styling | Tailwind CSS v4 (`@tailwindcss/vite`) |
| Icons | Lucide React (`lucide-react`) |
| Design Tokens | Teal `#0F888D`, Navy `#1B365D`, Green `#2E9E5B`, Amber `#E8A317`, Red `#C0392B`, Inter |

## Project Structure

```text
frontend/
├── .env.example
├── index.html
├── package.json
├── vite.config.js               # Dev proxy (/api -> http://127.0.0.1:8000)
├── documentation/
│   ├── CSE4104-7F-T04_FrontendProgress.pdf
│   └── CSE4104-7F-T04_UI_Screenshots.pdf
├── screenshots/                 # Desktop, tablet, mobile & API verification captures
└── src/
    ├── api/
    │   ├── client.js            # Axios instance, JWT attach, 401 refresh queue, error parser
    │   ├── authApi.js           # /auth/register/, /auth/login/, /auth/refresh/, /auth/me/
    │   ├── medicinesApi.js      # CRUD /medicines/
    │   ├── remindersApi.js      # CRUD /reminders/schedules/ & /reminders/logs/
    │   └── extendedApi.js       # Week 08–09 routes with honest local preview fallback
    ├── components/
    │   ├── common/              # Logo, Button, Card, ToggleSwitch, StatusBadge, ProgressRing, Guards
    │   └── layout/              # PublicHeader, AppLayout (sidebar + mobile bottom bar), AdminLayout
    ├── context/
    │   ├── AuthContext.jsx      # Session state, login, register, logout, role helper
    │   ├── ToastContext.jsx     # Success / error / info feedback toasts
    │   └── ConfirmContext.jsx   # Reusable confirmation modal
    ├── pages/                   # All 12 wireframe screens + Unauthorized + NotFound
    └── utils/
        ├── doseUtils.js         # Today's doses, adherence %, risk heuristic, water formula
        ├── storage.js           # Safe localStorage helpers
        └── validation.js        # Client-side form validation rules
```

## Setup & Run Locally

1. Start the Django REST Framework backend (`http://127.0.0.1:8000/api/`).
2. Configure environment variables:
   ```bash
   cd frontend
   cp .env.example .env    # Windows PowerShell: Copy-Item .env.example .env
   ```
3. Install dependencies and start Vite:
   ```bash
   npm install
   npm run dev
   ```
4. Open `http://localhost:5173`.

To build for production:
```bash
npm run build
npm run preview
```

## Completed Screens & Week 05 Wireframe Mapping

| Route | Screen | Wireframe | Backend Integration |
|---|---|---|---|
| `/` | Landing / Home Page | WF-1 | Public |
| `/register` | Registration Page | WF-2 | `POST /api/auth/register/` + auto login |
| `/login` | Login Page | WF-3 | `POST /api/auth/login/` + `GET /api/auth/me/` |
| `/dashboard` | Dashboard | WF-4 | Live medicines, schedules, logs & adherence + quick log |
| `/medicines` | Medicines List | WF-5 | `GET /api/medicines/`, `DELETE /api/medicines/{id}/` |
| `/medicines/new`, `/medicines/:id/edit` | Add / Edit Medicine | WF-6 | Medicine CRUD + schedule sync (`/api/reminders/schedules/`) |
| `/history` | Dose History | WF-7 | `GET /api/reminders/logs/` with filters & pagination |
| `/water` | Water Intake | WF-8 | Calls `/api/water/*` with Week 09 local preview fallback |
| `/smart-reminders` | Smart Reminders (AI) | WF-9 | Calls `/api/ai/predict-risk/` or FastAPI service; falls back to live log heuristic |
| `/profile` | Profile & Caregiver | WF-10 | Reads `GET /api/auth/me/`; attempts `PATCH /api/auth/me/` & `PUT /api/caregiver/` |
| `/notifications` | Notifications | WF-11 | Calls `/api/notifications/`; derives live alerts from Django schedules & logs |
| `/admin/users`, `/admin/activity` | Admin Panel | WF-12 | Role-guarded via `AdminRoute`; calls `/api/admin/users/` (Week 09 preview fallback) |

## Authentication Flow

- Access and refresh JWT tokens returned by `POST /api/auth/login/` are stored in `localStorage`.
- Every protected Axios request attaches `Authorization: Bearer <access>`.
- On `401 Unauthorized`, a queued interceptor calls `POST /api/auth/refresh/` once and replays the pending request transparently. If refresh fails, tokens are cleared and the user is redirected to `/login` with a session-expired notice.
- `ProtectedRoute` guards user pages and `AdminRoute` guards `/admin/*` (non-admin accounts redirect to `/unauthorized`).

## Backend Alignment Notes

- **Live in Week 06 Django starter:** Authentication (`register`, `login`, `refresh`, `me`), Medicines CRUD, Reminder Schedules CRUD, and Dose Logs (`GET`/`POST`). Because Django SimpleJWT authenticates with `username`, both Register and Login include a visible `Username` field aligned with the backend contract.
- **Scheduled for Weeks 08–09:** Profile update (`PATCH /api/auth/me/`), Water intake APIs, Caregiver alerts, Notifications endpoint, ML FastAPI risk prediction service, and Admin user management APIs. The frontend attempts the real REST endpoint first and transparently displays a subtle notice when falling back to local preview mode on `404`/`405`.

## Documentation & Screenshots

- [CSE4104-7F-T04_FrontendProgress.pdf](documentation/CSE4104-7F-T04_FrontendProgress.pdf) — Complete Week 07 Frontend Progress Report
- [CSE4104-7F-T04_UI_Screenshots.pdf](documentation/CSE4104-7F-T04_UI_Screenshots.pdf) — Desktop, tablet, mobile & API verification screenshots
- Individual PNG screenshots are saved in [screenshots/](screenshots/).

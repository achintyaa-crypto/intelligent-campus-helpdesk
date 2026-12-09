# Campus Helpdesk

A support ticket system for a campus IT or facilities desk. Students and staff raise issues, agents work a shared queue, and admins watch SLA compliance from a dashboard. Built as a full-stack project with React on the front end and an Express + MongoDB API behind it.

## What it does

- **Three roles.** Admin, agent and requester, enforced on both the API (JWT + role middleware) and the client routes.
- **Ticket lifecycle.** Create a ticket with category, priority and up to five attachments; agents pick it up, add public replies or internal notes, change status, and reassign.
- **SLA tracking.** Each priority has a response and resolution target. A cron job sweeps open tickets, marks breaches, fires escalations and writes notifications.
- **AI triage.** Ticket text is classified into a category and priority with Hugging Face zero-shot inference (`facebook/bart-large-mnli`). When no API key is configured the service falls back to a keyword heuristic, so triage still works offline.
- **Notifications.** In-app notifications on assignment, status change and SLA breach, with read/unread state.
- **Admin tools.** User management, SLA policy editor, and an analytics dashboard with ticket volume, resolution time and breach rate.

## Stack

| Layer | Choice |
| --- | --- |
| Front end | React 19, Vite, React Router, Axios, lucide-react |
| API | Node.js (ESM), Express 4, Mongoose 8 |
| Auth | JWT, bcryptjs, role-based route guards |
| AI | Hugging Face Inference API with a local heuristic fallback |
| Files | Multer uploads, Cloudinary storage |
| Mail | Nodemailer over SMTP |
| Jobs | node-cron for the SLA sweep |
| Tests | node:test with mongodb-memory-server |
| CI | GitHub Actions: install, Vite build, syntax check, test suite on Node 18 and 20 |

## Layout

```
campus-helpdesk/
├── client/                  React SPA
│   └── src/
│       ├── pages/           auth, dashboard, tickets, admin, notifications
│       ├── components/      layout and shared UI
│       ├── context/         auth, theme, notifications
│       └── services/        one module per API resource
└── server/                  Express API
    └── src/
        ├── config/          env validation, database connection
        ├── models/          User, Ticket, SLA, Notification
        ├── controllers/     request handlers
        ├── routes/          route definitions and guards
        ├── services/        AI triage, SLA engine, mail, storage
        └── middleware/      auth, rate limiting, uploads, errors
```

## Running it locally

Node 18 or newer and a MongoDB instance (local or Atlas).

```bash
npm run install:all

# server
cp server/.env.example server/.env     # then fill in MONGODB_URI and JWT_SECRET
npm run dev:server                     # http://localhost:5000

# client
cp client/.env.example client/.env
npm run dev:client                     # http://localhost:5173
```

On the first boot against an empty database the server seeds SLA policies, sample tickets and three demo accounts. They exist so the UI can be explored without registering; replace them before any real deployment.

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@smartsupport.com` | `Password123!` |
| Agent | `agent1@smartsupport.com` | `Password123!` |
| Requester | `customer1@smartsupport.com` | `Password123!` |

`server/src/config/env.js` refuses to start in production if `JWT_SECRET` is missing, short, or still the development default, or if `MONGODB_URI` is unset. Optional integrations (Hugging Face, Cloudinary, SMTP) degrade gracefully when their keys are absent: AI triage uses the heuristic path, uploads stay on local disk, and mail is logged instead of sent.

## API

All routes are under `/api`. Anything not marked public requires a `Bearer` token.

| Method | Route | Notes |
| --- | --- | --- |
| GET | `/health` | public liveness check |
| POST | `/auth/register`, `/auth/login` | public, rate limited |
| GET | `/auth/me` | current user |
| PUT | `/auth/profile`, `/auth/password` | self service |
| GET | `/auth/agents` | agent or admin |
| POST | `/tickets/preview-ai` | classify a draft before submitting |
| POST/GET | `/tickets` | create with attachments, list with filters |
| GET/PATCH/DELETE | `/tickets/:id` | detail, update, delete (delete is admin only) |
| PATCH | `/tickets/:id/assign` | agent or admin |
| POST | `/tickets/:id/notes` | public reply or internal note |
| POST/DELETE | `/tickets/:id/attachments` | add or remove a file |
| GET | `/sla`, `/sla/metrics` | policies, breach metrics |
| POST/PUT | `/sla`, `/sla/:id` | admin only |
| GET/PATCH/DELETE | `/notifications` | list, mark read, delete |
| GET | `/admin/dashboard`, `/admin/users` | admin only |
| PATCH/DELETE | `/admin/users/:id` | admin only |

Responses share one envelope: `{ success, message, data }`, with errors handled centrally.

## Tests

```bash
npm test
```

The suite covers environment validation, JWT and password hashing, SLA deadline maths, AI classification on both the API and fallback paths, ticket and user models, and role guards. It connects to `MONGODB_URI` when one is reachable and otherwise spins up an in-memory MongoDB, so it runs without any external service.

## License

MIT

# TaskFlow

A full-stack task management web application for creating, updating, and tracking tasks. Built to demonstrate authentication, REST API integration, real-time updates, and responsive UI design.

## Features

- **User authentication** — Register, login, and JWT-based protected routes
- **Task CRUD** — Create, read, update, and delete tasks with status, priority, and due dates
- **Real-time updates** — WebSocket sync via Socket.IO (tasks update live across tabs)
- **Filtering & search** — Filter by status/priority and search by title or description
- **Responsive design** — Works on desktop, tablet, and mobile screens

## Tech Stack

| Layer    | Technology                          |
|----------|-------------------------------------|
| Frontend | React 18, TypeScript, Vite, React Router |
| Backend  | Node.js, Express                    |
| Database | SQLite (better-sqlite3)             |
| Auth     | JWT + bcrypt                        |
| Real-time| Socket.IO                           |

## Project Structure

```
taskflow/
├── backend/
│   └── src/
│       ├── index.js          # Server entry + WebSocket setup
│       ├── db.js             # SQLite schema & connection
│       ├── middleware/auth.js
│       └── routes/
│           ├── auth.js       # Register, login, me
│           └── tasks.js      # Task CRUD endpoints
├── frontend/
│   └── src/
│       ├── api/client.ts     # API client layer
│       ├── context/          # Auth state management
│       ├── hooks/            # WebSocket hook
│       ├── components/       # UI components
│       └── pages/            # Login, Register, Dashboard
└── package.json              # Root scripts
```

## Getting Started

### Prerequisites

- Node.js 18+

### Installation

```bash
cd taskflow
npm run install:all
```

Copy environment variables for the backend (defaults are included for development):

```bash
cp backend/.env.example backend/.env
```

### Development

Run both servers (in separate terminals, or use the combined script):

```bash
# Terminal 1 — API + WebSockets on :3001
npm run dev:backend

# Terminal 2 — Frontend on :5173
npm run dev:frontend
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

### Production Build

```bash
npm run build        # Build frontend
npm start            # Start backend (serve frontend separately)
```

## API Reference

### Auth

| Method | Endpoint           | Description        |
|--------|--------------------|--------------------|
| POST   | `/api/auth/register` | Create account   |
| POST   | `/api/auth/login`    | Sign in          |
| GET    | `/api/auth/me`       | Current user     |

### Tasks (requires `Authorization: Bearer <token>`)

| Method | Endpoint         | Description              |
|--------|------------------|--------------------------|
| GET    | `/api/tasks`     | List tasks (with filters)|
| GET    | `/api/tasks/:id` | Get single task          |
| POST   | `/api/tasks`     | Create task              |
| PUT    | `/api/tasks/:id` | Update task              |
| DELETE | `/api/tasks/:id` | Delete task              |

**Query filters:** `?status=todo|in_progress|done&priority=low|medium|high&search=keyword`

### WebSocket Events

Connect with JWT in `auth.token`. Events emitted to your user room:

- `task:created` — New task added
- `task:updated` — Task modified
- `task:deleted` — Task removed

## Learning Outcomes

This project covers:

1. **Full-stack structure** — Separated frontend/backend with clear API boundaries
2. **API integration** — Typed fetch client, error handling, auth headers
3. **Dynamic data** — React state, filters, optimistic UI patterns
4. **Authentication flow** — JWT storage, protected routes, middleware
5. **Real-time sync** — Socket.IO rooms scoped per user

## License

MIT

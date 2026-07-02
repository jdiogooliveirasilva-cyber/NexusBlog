# CommunityHub

A full-stack community platform (forum + social network) with real-time updates via Socket.IO.

## Features

- **Two roles**: Owner (admin) and Member
- **Owners can**: create/edit/delete posts, pin/highlight posts, ban/unban users, manage all content, access admin panel, customize the entire site appearance
- **Members can**: view posts, react with emojis, comment, reply to comments, edit their own profile, receive real-time notifications
- **Real-time**: everything updates live via Socket.IO (posts, comments, reactions, bans, site settings)
- **Site customization**: owners can change colors, fonts, logo, banner, and add decorative PNG overlays via the customization panel
- **Security**: JWT + refresh tokens (httpOnly cookies), bcrypt passwords, Helmet, rate limiting, CORS, XSS protection, input sanitization, SQL injection protection

## Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 19 + Vite + TypeScript |
| Backend | Node.js 24 + Express 5 |
| Database | PostgreSQL (Neon) + Drizzle ORM |
| Real-time | Socket.IO |
| Auth | JWT + Refresh Tokens (httpOnly cookies) |
| Security | Helmet, express-rate-limit, bcryptjs, xss |
| Uploads | Multer (disk storage) |

## Quick Start

### Prerequisites

- Node.js 20+
- pnpm 10+
- A [Neon](https://neon.tech) PostgreSQL database

### Setup

```bash
# 1. Clone the repo
git clone https://github.com/your-username/communityhub.git
cd communityhub

# 2. Install dependencies
pnpm install

# 3. Configure environment
cp .env.example .env
# Edit .env with your DATABASE_URL and JWT_SECRET

# 4. Push the database schema
pnpm --filter @workspace/db run push

# 5. Start development servers
pnpm --filter @workspace/api-server run dev
pnpm --filter @workspace/community run dev
```

## Deploying to Render

### Step 1: Push to GitHub

```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/your-username/communityhub.git
git push -u origin main
```

### Step 2: Create services on Render

**Backend (API Server):**
- **Type**: Web Service
- **Build Command**: `pnpm install && pnpm --filter @workspace/db run push && pnpm --filter @workspace/api-server run build`
- **Start Command**: `node --enable-source-maps artifacts/api-server/dist/index.mjs`
- **Environment Variables**:
  - `DATABASE_URL` — your Neon connection string
  - `JWT_SECRET` — a long random secret (generate with `openssl rand -hex 32`)
  - `NODE_ENV` = `production`
  - `PORT` = `8080` (Render sets this automatically)
  - `ALLOWED_ORIGINS` — your frontend URL

**Frontend (React App):**
- **Type**: Static Site
- **Build Command**: `pnpm install && pnpm --filter @workspace/community run build`
- **Publish Directory**: `artifacts/community/dist/public`
- **Environment Variables**:
  - `VITE_API_URL` — your backend URL (e.g. `https://communityhub-api.onrender.com`)

### Step 3: Configure frontend to point to backend

Set `VITE_API_URL` in the frontend environment to your Render backend URL.

### First Owner Account

The **first user to register** automatically becomes an owner. Subsequent users are members. Register immediately after deployment.

## Project Structure

```
├── artifacts/
│   ├── api-server/          # Express backend
│   │   └── src/
│   │       ├── config/      # App configuration
│   │       ├── middleware/  # Auth, rate limit, upload, sanitize
│   │       ├── routes/      # Route handlers
│   │       ├── services/    # Business logic
│   │       └── sockets/     # Socket.IO handlers
│   └── community/           # React + Vite frontend
│       └── src/
│           ├── components/  # UI components
│           ├── pages/       # Page components
│           ├── context/     # Auth & settings context
│           └── hooks/       # Custom hooks
├── lib/
│   ├── api-spec/            # OpenAPI specification
│   ├── api-client-react/    # Generated React Query hooks
│   ├── api-zod/             # Generated Zod schemas
│   └── db/                  # Drizzle ORM schema
└── .env.example
```

## Security Features

- JWT access tokens (15min expiry) + httpOnly refresh tokens (7 days)
- bcrypt password hashing (12 rounds)
- Helmet security headers
- Rate limiting (auth: 20/15min, api: 200/min, comments: 10/min)
- XSS sanitization on all inputs
- CORS with allowlist
- SQL injection protection via parameterized queries (Drizzle ORM)
- All authorization checked server-side — never trust the client

## API Reference

Base URL: `/api`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | /auth/register | — | Register new user |
| POST | /auth/login | — | Login |
| POST | /auth/logout | — | Logout |
| POST | /auth/refresh | — | Refresh token |
| GET | /auth/me | ✓ | Get current user |
| GET | /posts | opt | List posts |
| POST | /posts | owner | Create post |
| PATCH | /posts/:id/pin | owner | Toggle pin |
| PATCH | /posts/:id/highlight | owner | Toggle highlight |
| GET | /posts/:postId/comments | opt | List comments |
| POST | /posts/:postId/comments | ✓ | Create comment |
| POST | /posts/:id/reactions | ✓ | Add reaction |
| GET | /users | owner | List users |
| POST | /users/:id/ban | owner | Ban user |
| GET | /admin/stats | owner | Dashboard stats |
| GET | /admin/logs | owner | Audit logs |
| GET | /settings | — | Get site settings |
| PATCH | /settings | owner | Update settings |
| POST | /uploads | ✓ | Upload file |

## Socket.IO Events

Connect to the socket at `/api/socket.io` with your JWT in `auth.token`.

| Event | Direction | Data |
|-------|-----------|------|
| `post:created` | Server → Client | Post object |
| `post:updated` | Server → Client | Post object |
| `post:deleted` | Server → Client | `{ id }` |
| `comment:created` | Server → Client | `{ postId, comment }` |
| `comment:updated` | Server → Client | `{ postId, comment }` |
| `comment:deleted` | Server → Client | `{ postId, commentId }` |
| `reaction:updated` | Server → Client | `{ postId, summary }` |
| `notification:new` | Server → Client | Notification object |
| `user:banned` | Server → User | `{ reason }` |
| `settings:updated` | Server → Client | SiteSettings object |
| `user:online-count` | Server → Client | `{ count }` |

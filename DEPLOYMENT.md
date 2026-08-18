# Deploying LeadNest

Two supported paths: **Docker Compose** (everything on one machine — good for
a VPS) or **split hosting** (managed platforms — good for zero server
maintenance). Either way, start from `backend/.env.example`.

## Pre-deploy checklist

- [ ] `JWT_SECRET` — a long random string (32+ characters). Generate one with
      `openssl rand -hex 32`.
- [ ] `MONGO_URI` — a production database (MongoDB Atlas free tier is enough
      to start).
- [ ] `SMTP_HOST` / `SMTP_USER` / `SMTP_PASS` — a real transactional email
      provider (SendGrid, Mailgun, Postmark). Without this, verification,
      password reset, and campaign emails are only logged to the console.
- [ ] `ANTHROPIC_API_KEY` — required for the AI assistant and auto-reply
      drafting. The rest of the app works without it.
- [ ] `CLIENT_URL` — the frontend's real public URL (used for CORS and links
      in emails).
- [ ] `API_URL` — the backend's real public URL (used to build email
      tracking pixel/click links).
- [ ] `NODE_ENV=production`

## Option A — Docker Compose (single server / VPS)

```bash
cp backend/.env.example backend/.env
# edit backend/.env with production values

docker compose up -d --build
```

This starts three containers: MongoDB, the API (port 5000), and the frontend
served by Nginx (port 80, which also proxies `/api` and `/track` to the API
container — see `frontend/nginx.conf`).

Put this behind a reverse proxy with TLS (Caddy, Nginx + certbot, or
Cloudflare) for HTTPS in production; browsers will otherwise refuse to send
auth cookies over plain HTTP.

To update after a code change:

```bash
docker compose up -d --build
```

## Option B — Split hosting (managed platforms)

**Backend** → Render, Railway, or Fly.io:
1. Point the service at the `backend/` folder.
2. Build command: `npm install`. Start command: `node server.js`.
3. Add all variables from `backend/.env.example` in the platform's
   environment settings.
4. Note the backend's public URL — you'll need it for the frontend.

**Frontend** → Vercel or Netlify:
1. Point the project at the `frontend/` folder.
2. Build command: `npm run build`. Output directory: `dist`.
3. Since this build calls `/api/...` as a relative path (see
   `frontend/src/api/axios.js`), either:
   - add a rewrite/proxy rule on the frontend host forwarding `/api/*` and
     `/track/*` to the backend's URL (Vercel: `vercel.json` rewrites), **or**
   - change `baseURL` in `axios.js` to the backend's full public URL and
     make sure the backend's `CLIENT_URL` matches the frontend's origin for
     CORS.

**Database** → MongoDB Atlas (free M0 tier is fine to start).

## Keeping the campaign scheduler running

The email drip scheduler (`backend/services/scheduler.js`) runs inside the
Node process via `node-cron`, so as long as the backend process stays alive
it works with no extra setup — on Docker, Render, Railway, or Fly.io alike.
If you ever move to serverless functions (which cold-start and don't stay
running), swap this for a platform cron trigger that calls
`processDueEnrollments()` on a schedule instead.

## Security notes already built in

- Passwords hashed with bcrypt; login lockout after 5 failed attempts.
- JWT in an httpOnly cookie (falls back to `Authorization: Bearer` for API
  clients).
- `helmet()` security headers, rate limiting on auth/AI endpoints, CORS
  locked to `CLIENT_URL`.
- All data queries scoped by `agency` — no cross-tenant access is possible
  through the API surface.
- Environment validation (`backend/config/validateEnv.js`) refuses to boot
  without required secrets, and rejects a weak `JWT_SECRET` in production.

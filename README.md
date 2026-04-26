# URL Shortener

Production-ready URL shortener SaaS. Single Docker image containing NestJS (API) + Next.js (frontend) + nginx (reverse proxy), managed by supervisord.

Live: [r.nflu.dev](https://r.nflu.dev)

---

## Architecture

```
Internet → Coolify Proxy (Traefik) → Container :80
                                         ├── nginx  (port 80 internally)
                                         │     ├── /api/*        → NestJS :3005
                                         │     ├── /dashboard/*  → Next.js :3000
                                         │     └── /:shortCode   → NestJS :3005
                                         ├── NestJS  (port 3005, internal only)
                                         └── Next.js (port 3000, internal only)
External:
  PostgreSQL (Coolify DB or external)
  Redis      (Coolify DB or external)
```

---

## Coolify Deployment (Recommended)

### Step 1 — Add GitHub App in Coolify

1. Go to **Coolify dashboard → Sources → Add**
2. Choose **GitHub App**
3. Follow the GitHub OAuth flow to install the Coolify app on your GitHub account/org
4. Select the repositories Coolify is allowed to access (or all)

### Step 2 — Add PostgreSQL Database

1. **New Resource → Database → PostgreSQL**
2. Choose version 16
3. Set a strong password
4. Click **Start**
5. Copy the **Internal Connection URL** (used as `DATABASE_URL`)

### Step 3 — Add Redis Database

1. **New Resource → Database → Redis**
2. Click **Start**
3. Copy the **Internal Connection URL** (used as `REDIS_URL`)

### Step 4 — Add the Application

1. **New Resource → Application → Private Repository (via GitHub App)**
2. Select your repository and branch (`main`)
3. **Build Pack: `Dockerfile`** ← important, not Nixpacks
4. Dockerfile path: `./Dockerfile` (default)
5. Port: **80**

> **Why Dockerfile?** The repo's Dockerfile builds both the backend and frontend into a single image and handles everything at startup (migrations, nginx config, service launch). Coolify just builds the image and runs it — no manual steps needed.

### Step 5 — Set Environment Variables

In the application's **Environment Variables** tab, add:

**Required:**
```
DATABASE_URL        postgresql://postgres:<password>@<coolify-db-host>:<port>/urlshortener
REDIS_URL           redis://default:<password>@<coolify-redis-host>:<port>
JWT_SECRET          <random 64-char string>
COOKIE_SECRET       <random 64-char string>
APP_URL             https://r.nflu.dev
```

**Email (SMTP):**
```
SMTP_HOST           smtp.example.com
SMTP_PORT           587
SMTP_SECURE         false
SMTP_USER           your@email.com
SMTP_PASS           yourpassword
SMTP_FROM           noreply@r.nflu.dev
```

**OAuth (optional):**
```
GOOGLE_CLIENT_ID        <from Google Cloud Console>
GOOGLE_CLIENT_SECRET    <from Google Cloud Console>
GITHUB_CLIENT_ID        <from GitHub OAuth App>
GITHUB_CLIENT_SECRET    <from GitHub OAuth App>
```

**Optional overrides:**
```
PORT                    80          # nginx listen port (default: 80)
JWT_EXPIRES_IN          24h
MAX_FILE_SIZE_MB        100
MAX_IMAGES_PER_USER     7
```

> **PORT note:** Leave at 80 unless Coolify specifically requires a different value. The internal backend (3005) and frontend (3000) ports are hardcoded and not affected by this variable.

### Step 6 — Deploy

1. Click **Deploy**
2. Watch the build logs — the Dockerfile build takes 3–5 minutes (Next.js compile)
3. After deployment, the startup logs will show:
   ```
   nginx configured on port 80
   Database ready
   Migrations complete
   Starting services...
   ```
4. Health check endpoint: `GET /api/health` — Coolify polls this to confirm the container is up

### Step 7 — Create Admin User

After the first deploy, SSH into your Coolify server and run:

```bash
docker exec -it <container-name> node /app/db admin your@email.com
```

Or locally using the `./db` script (requires `.env` file):

```bash
./db admin your@email.com
```

---

## Domain Setup in Coolify

1. Go to your application → **Domains**
2. Add your domain (e.g., `r.nflu.dev`)
3. Enable **HTTPS** (Coolify auto-provisions Let's Encrypt)
4. Make sure your DNS has an A record pointing to the Coolify server IP

---

## Local Development with Docker Compose

```bash
# Copy and edit environment
cp .env.example .env
# Edit .env: set JWT_SECRET, COOKIE_SECRET, APP_URL=http://localhost, etc.

# Start everything (app + postgres + redis)
docker compose up --build

# App will be at http://localhost:80
```

Postgres is available at `localhost:5432` (user: `postgres`, password from `.env DB_PASSWORD`).

---

## DB Management Script

The `./db` script connects to your database using `DATABASE_URL` from `.env` and provides a full admin CLI:

```bash
./db help                              # Show all commands
./db admin you@example.com             # Create admin or promote user
./db users                             # List all users
./db user you@example.com              # User details
./db reset-pw you@example.com          # Reset password
./db ban spammer@evil.com "Spam" 7d    # Ban for 7 days
./db stats                             # Usage overview
./db health                            # Database connection check
./db top-links 20                      # Top 20 most clicked links
./db cleanup                           # Remove expired links/bans/resets
./db backup                            # pg_dump to timestamped .sql file
./db shell                             # Interactive psql session
```

**Inside Coolify container:**
```bash
docker exec -it <container> node /app/db stats
docker exec -it <container> node /app/db admin you@email.com
```

Requirements: `cd backend && npm install` (for `pg` and `bcrypt` modules). Reads `DATABASE_URL` from `.env` automatically.

---

## Environment Variable Reference

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `DATABASE_URL` | Yes | — | PostgreSQL connection string |
| `REDIS_URL` | Yes | — | Redis connection string |
| `JWT_SECRET` | Yes | — | JWT signing secret (min 32 chars) |
| `COOKIE_SECRET` | Yes | — | Cookie signing secret |
| `APP_URL` | Yes | — | Public URL (e.g. `https://r.nflu.dev`) |
| `APP_NAME` | No | `urlShortener` | Application name |
| `PORT` | No | `80` | Nginx listen port |
| `JWT_EXPIRES_IN` | No | `24h` | JWT token expiry |
| `SMTP_HOST` | No | — | SMTP server (email required for registration) |
| `SMTP_PORT` | No | `587` | SMTP port |
| `SMTP_SECURE` | No | `false` | Use TLS |
| `SMTP_USER` | No | — | SMTP username |
| `SMTP_PASS` | No | — | SMTP password |
| `SMTP_FROM` | No | — | From address |
| `GOOGLE_CLIENT_ID` | No | — | Google OAuth |
| `GOOGLE_CLIENT_SECRET` | No | — | Google OAuth |
| `GITHUB_CLIENT_ID` | No | — | GitHub OAuth |
| `GITHUB_CLIENT_SECRET` | No | — | GitHub OAuth |
| `MAX_FILE_SIZE_MB` | No | `100` | Max upload size |
| `MAX_IMAGES_PER_USER` | No | `7` | Max images per user |
| `RATE_LIMIT_WINDOW_MS` | No | `900000` | Rate limit window (15 min) |
| `RATE_LIMIT_MAX` | No | `100` | Max requests per window |
| `AUTH_RATE_LIMIT_MAX` | No | `10` | Max auth requests per window |

---

## Startup Sequence (automatic)

On every container start, the entrypoint runs in order:

1. Generate `nginx.conf` from template (injects `$PORT`)
2. Wait for PostgreSQL to accept connections (retries for 60s)
3. Run `prisma migrate deploy` (applies any pending migrations)
4. Start supervisord which launches nginx + NestJS + Next.js

No manual intervention needed. If the database is not reachable after 60 seconds, the container exits with an error (Coolify will show this in logs).

---

## Updating / Redeploying

Coolify auto-deploys on push to `main` if you enable **Auto Deploy** in the application settings.

Manual redeploy: click **Redeploy** in the Coolify dashboard. The container restarts with a zero-downtime swap after the new image is built.

---

## Generating Secrets

```bash
# JWT_SECRET and COOKIE_SECRET
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"

# or with openssl
openssl rand -hex 48
```

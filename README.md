# URL Shortener

Production-ready self-hosted URL shortener. Single Docker image: NestJS API + Next.js frontend + nginx reverse proxy, managed by supervisord.

**Features:** Custom short codes · Click analytics · Custom domains · Password-protected links · QR codes · Preview images (Open Graph) · Link expiry · Tags · API keys · Google & GitHub OAuth · Email verification · Admin panel · Rate limiting · Cloudflare Turnstile support

---

## Architecture

```
Internet → Reverse Proxy (Traefik/nginx) → Container :80
                                              ├── nginx  (port 80, internal)
                                              │     ├── /api/*        → NestJS  :3005
                                              │     ├── /brand/*      → /app/brand/ (local files)
                                              │     ├── /uploads/*    → /app/uploads/
                                              │     ├── /dashboard    → Next.js  :3000
                                              │     └── /:shortCode   → NestJS  :3005
                                              ├── NestJS  (port 3005, internal only)
                                              └── Next.js (port 3000, internal only)

External services (managed separately):
  PostgreSQL 16+
  Redis 7+
```

---

## Table of Contents

- [Local Deployment (Docker Compose)](#local-deployment-docker-compose)
- [Coolify Deployment](#coolify-deployment)
- [Dokploy Deployment](#dokploy-deployment)
- [First-Time Setup](#first-time-setup)
- [Branding & White-label](#branding--white-label)
- [Environment Variable Reference](#environment-variable-reference)
- [DB Management CLI](#db-management-cli)
- [Updating](#updating)
- [Generating Secrets](#generating-secrets)

---

## Local Deployment (Docker Compose)

The `docker-compose.yml` includes the app, PostgreSQL, and Redis — everything needed to run locally.

### 1. Clone and configure

```bash
git clone <your-repo-url>
cd urlShortener
cp .env.example .env
```

Edit `.env` at minimum:

```env
APP_URL=http://localhost
JWT_SECRET=<generate — see Generating Secrets>
COOKIE_SECRET=<generate — different from JWT_SECRET>
DB_PASSWORD=postgres

# Branding (optional)
NEXT_PUBLIC_APP_NAME=MyApp
```

### 2. Build and start

```bash
docker compose up --build
```

Build takes 3–5 minutes on first run (Next.js compile). On subsequent starts it uses the cache.

### 3. Access

| URL | What |
|-----|------|
| `http://localhost` | App |
| `http://localhost/api/docs` | Swagger API docs |

PostgreSQL is also exposed at `localhost:5432` (user: `postgres`, password from `DB_PASSWORD`).

### 4. Stop

```bash
docker compose down          # keep data
docker compose down -v       # also delete database and redis volumes
```

### Custom brand assets (local files)

To use a local favicon or logo, uncomment the brand volume in `docker-compose.yml`:

```yaml
volumes:
  - uploads:/app/uploads
  - ./brand:/app/brand        # add this line
```

Place your file in `./brand/logo.svg`, then set:

```env
NEXT_PUBLIC_FAVICON_URL=/brand/logo.svg
```

Rebuild after changing any `NEXT_PUBLIC_*` variable: `docker compose up --build`.

---

## Coolify Deployment

Coolify builds the image from your repository and manages the container lifecycle. No SSH access needed for normal operations.

### Step 1 — Connect your repository

1. **Coolify dashboard → Sources → Add**
2. Choose **GitHub App** (or GitLab, Gitea)
3. Complete the OAuth flow and grant repository access

### Step 2 — Create PostgreSQL database

1. **New Resource → Database → PostgreSQL 16**
2. Set a strong password
3. Click **Start**
4. Go to the database → **Connection** tab → copy the **Internal Connection URL**

   It looks like: `postgresql://postgres:<password>@<hostname>:<port>/postgres`

   Change the database name to `urlshortener`:
   `postgresql://postgres:<password>@<hostname>:<port>/urlshortener`

### Step 3 — Create Redis database

1. **New Resource → Database → Redis 7**
2. Click **Start**
3. Copy the **Internal Connection URL**: `redis://default:<password>@<hostname>:<port>`

### Step 4 — Create the application

1. **New Resource → Application → Private Repository (via GitHub App)**
2. Select your repository, branch: `main`
3. **Build Pack: `Dockerfile`** ← must be Dockerfile, not Nixpacks
4. Dockerfile path: `./Dockerfile` (default)
5. Published port: **80**

> The Dockerfile builds both services into a single image and handles migrations + startup automatically. Coolify only needs to build and run it.

### Step 5 — Set environment variables

Go to **Application → Environment Variables** and add:

**Required:**
```
APP_URL             https://yourdomain.com
DATABASE_URL        postgresql://postgres:<pw>@<host>:<port>/urlshortener
REDIS_URL           redis://default:<pw>@<host>:<port>
JWT_SECRET          <64-char random string>
COOKIE_SECRET       <64-char random string — different from above>
```

**Email (required for registration/verification):**
```
SMTP_HOST           smtp.example.com
SMTP_PORT           587
SMTP_SECURE         false
SMTP_USER           your@email.com
SMTP_PASS           yourpassword
SMTP_FROM           noreply@yourdomain.com
```

**Branding (optional, requires rebuild after change):**
```
NEXT_PUBLIC_APP_NAME        MyApp
NEXT_PUBLIC_FAVICON_URL     https://yourdomain.com/icon.png
```

**OAuth (optional):**
```
GOOGLE_CLIENT_ID            <Google Cloud Console>
GOOGLE_CLIENT_SECRET        <Google Cloud Console>
GITHUB_CLIENT_ID            <GitHub OAuth App>
GITHUB_CLIENT_SECRET        <GitHub OAuth App>
```

**Optional overrides:**
```
PORT                80
JWT_EXPIRES_IN      24h
MAX_FILE_SIZE_MB    100
MAX_IMAGES_PER_USER 7
```

### Step 6 — Configure domain

1. Application → **Domains**
2. Add your domain (e.g., `yourdomain.com`)
3. Enable **HTTPS** — Coolify provisions Let's Encrypt automatically
4. Set DNS: A record → Coolify server IP

### Step 7 — Deploy

1. Click **Deploy**
2. Watch **Build Logs** — takes 3–5 minutes
3. After build, watch **Runtime Logs** for:
   ```
   nginx configured on port 80
   Database ready
   Schema ready
   Starting services...
   ```
4. Health check: Coolify polls `GET /api/health` — green when all services are up

### Step 8 — Create admin user

```bash
docker exec -it <container-name> node /app/db admin your@email.com
```

Find the container name in **Coolify → Application → Container** or via `docker ps`.

### Custom brand assets in Coolify

To serve a local favicon from disk, you need a persistent volume mounted to `/app/brand/`.

1. **Application → Storages → Add Storage**
2. Source path (on host): e.g., `/data/myapp/brand`
3. Destination path: `/app/brand`
4. Upload your file to `/data/myapp/brand/logo.svg` on the Coolify server (via SSH)
5. Set env var: `NEXT_PUBLIC_FAVICON_URL=/brand/logo.svg`
6. Redeploy

---

## Dokploy Deployment

Dokploy is a self-hosted PaaS alternative. Setup is similar to Coolify.

### Step 1 — Connect your repository

1. **Dokploy dashboard → Settings → Git Providers**
2. Add **GitHub** (or GitLab/Bitbucket) via OAuth
3. Authorize Dokploy for your account/organization

### Step 2 — Create PostgreSQL database

1. **Projects → your project → Create Service → Database → PostgreSQL**
2. Set version: `16`, set a strong password
3. **Deploy** the database
4. Click the database → **Connection** tab → note the **Internal Host** and port

   Build your connection string:
   `postgresql://postgres:<password>@<internal-host>:<port>/urlshortener`

   The database `urlshortener` will be created automatically by Prisma on first run.

### Step 3 — Create Redis database

1. **Create Service → Database → Redis**
2. Deploy it
3. Note connection: `redis://default:<password>@<internal-host>:<port>`

### Step 4 — Create the application

1. **Create Service → Application**
2. Choose **GitHub** → select repository and branch `main`
3. **Build Type: `Dockerfile`**
4. Dockerfile location: `./Dockerfile`
5. Published port: `80`
6. Click **Save**

### Step 5 — Set environment variables

Go to **Application → Environment** tab, add in bulk (paste all at once):

```env
APP_URL=https://yourdomain.com
DATABASE_URL=postgresql://postgres:<pw>@<host>:<port>/urlshortener
REDIS_URL=redis://default:<pw>@<host>:<port>
JWT_SECRET=<64-char random string>
COOKIE_SECRET=<64-char random string>
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your@email.com
SMTP_PASS=yourpassword
SMTP_FROM=noreply@yourdomain.com
NEXT_PUBLIC_APP_NAME=MyApp
```

Click **Save**.

### Step 6 — Configure domain

1. Application → **Domains** → **Add Domain**
2. Enter your domain
3. Enable **HTTPS** (Dokploy uses Traefik + Let's Encrypt)
4. Set DNS: A record → Dokploy server IP

### Step 7 — Deploy

1. Click **Deploy**
2. Monitor **Logs** tab — build takes 3–5 minutes
3. Wait for:
   ```
   Database ready
   Schema ready
   Starting services...
   ```
4. Green status = container is up and health check passed

### Step 8 — Create admin user

```bash
docker exec -it <container-name> node /app/db admin your@email.com
```

Find the container name in Dokploy → Application → **Containers**, or run `docker ps` on your server.

### Custom brand assets in Dokploy

1. Application → **Mounts** → **Add Mount**
2. Type: **Bind Mount**
3. Host path: e.g., `/data/myapp/brand`
4. Container path: `/app/brand`
5. Upload your file to `/data/myapp/brand/logo.svg` via SSH
6. Set env var: `NEXT_PUBLIC_FAVICON_URL=/brand/logo.svg`
7. Redeploy

---

## First-Time Setup

After deployment, regardless of platform:

### 1. Create the admin user

```bash
# Coolify / Dokploy
docker exec -it <container-name> node /app/db admin your@email.com

# Local Docker Compose
docker exec -it url-shortener node /app/db admin your@email.com
```

This either creates a new admin user (you'll be prompted to set a password) or promotes an existing user to admin.

### 2. Log in

Go to `https://yourdomain.com/login` and sign in with the admin account.

### 3. Verify email (if SMTP is configured)

If you registered via the UI, check your inbox for the verification email. Admin-created users via `./db admin` are pre-verified.

---

## Branding & White-label

These variables let you fully rebrand the app without modifying source code.

### App name

```env
NEXT_PUBLIC_APP_NAME=MyApp
```

Replaces "nFlu" everywhere: logo text, page titles, Open Graph metadata, footer copyright, auth pages, password pages.

### Favicon / Logo

**Option A — Remote URL:**
```env
NEXT_PUBLIC_FAVICON_URL=https://example.com/icon.png
```

**Option B — Local file (Docker mount):**

1. Mount a directory or file into `/app/brand/` in the container:

   *Docker Compose* — uncomment in `docker-compose.yml`:
   ```yaml
   volumes:
     - uploads:/app/uploads
     - ./brand:/app/brand
   ```

   *Coolify* — Application → Storages → mount host path to `/app/brand`

   *Dokploy* — Application → Mounts → Bind Mount to `/app/brand`

2. Place your file there (any format: `.svg`, `.png`, `.ico`):
   - Local: `./brand/logo.svg`
   - Coolify/Dokploy: `/your/host/path/logo.svg`

3. Set the env var:
   ```env
   NEXT_PUBLIC_FAVICON_URL=/brand/logo.svg
   ```

The file is served by nginx at `/brand/<filename>` directly from disk — no backend involved, no rebuild needed for the file itself.

> **Important:** `NEXT_PUBLIC_*` variables are baked into the Next.js build. After changing them, you must rebuild the image (`docker compose up --build` locally, or click **Redeploy** in Coolify/Dokploy).

---

## Environment Variable Reference

### Core

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `APP_URL` | Yes | — | Public URL, e.g. `https://yourdomain.com` |
| `DATABASE_URL` | Yes | — | PostgreSQL connection string |
| `REDIS_URL` | Yes | — | Redis connection string |
| `JWT_SECRET` | Yes | — | JWT signing secret (min 32 chars) |
| `COOKIE_SECRET` | Yes | — | Cookie signing secret (different from JWT) |
| `PORT` | No | `80` | nginx listen port |
| `JWT_EXPIRES_IN` | No | `24h` | JWT token lifetime |

### Branding

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `NEXT_PUBLIC_APP_NAME` | No | `nFlu` | Brand name shown throughout the UI |
| `NEXT_PUBLIC_FAVICON_URL` | No | built-in SVG | Favicon URL — remote (`https://...`) or local (`/brand/file.svg`) |
| `NEXT_PUBLIC_APP_URL` | No | same as `APP_URL` | Base URL used in metadata (overrides APP_URL for frontend meta) |

### Email

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `SMTP_HOST` | No* | — | SMTP server hostname |
| `SMTP_PORT` | No | `587` | SMTP port |
| `SMTP_SECURE` | No | `false` | Use TLS (`true` for port 465) |
| `SMTP_USER` | No* | — | SMTP username |
| `SMTP_PASS` | No* | — | SMTP password |
| `SMTP_FROM` | No* | — | From address, e.g. `noreply@yourdomain.com` |

*Email is optional but required for user registration with email verification and password reset.

### OAuth

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `GOOGLE_CLIENT_ID` | No | — | Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | No | — | Google OAuth client secret |
| `GITHUB_CLIENT_ID` | No | — | GitHub OAuth App client ID |
| `GITHUB_CLIENT_SECRET` | No | — | GitHub OAuth App client secret |

### Limits & Rate Limiting

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `MAX_FILE_SIZE_MB` | No | `100` | Max upload size in MB |
| `MAX_IMAGES_PER_USER` | No | `7` | Max preview images per user |
| `RATE_LIMIT_WINDOW_MS` | No | `900000` | Rate limit window in ms (15 min) |
| `RATE_LIMIT_MAX` | No | `100` | Max requests per window |
| `AUTH_RATE_LIMIT_MAX` | No | `10` | Max auth requests per window |

### Cloudflare Turnstile (optional)

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | No | — | Turnstile site key (enables CAPTCHA on auth + password forms) |
| `TURNSTILE_SECRET_KEY` | No | — | Turnstile secret key (backend verification) |

---

## DB Management CLI

The `./db` script provides an admin CLI that connects via `DATABASE_URL`.

```bash
./db help                               # Show all commands

# User management
./db admin you@example.com              # Create admin or promote existing user
./db users                              # List all users
./db user you@example.com               # Show user details
./db reset-pw you@example.com           # Reset password (prompts for new password)
./db ban spammer@evil.com "Spam" 7d     # Ban user for duration (1h, 7d, 30d, permanent)

# Analytics
./db stats                              # Platform-wide usage overview
./db top-links 20                       # Top 20 most clicked links

# Maintenance
./db cleanup                            # Remove expired links, bans, password resets
./db backup                             # pg_dump to timestamped .sql file
./db health                             # Database connection check
./db shell                              # Interactive psql session
```

**Running inside a deployed container (Coolify / Dokploy):**

```bash
docker exec -it <container-name> node /app/db stats
docker exec -it <container-name> node /app/db admin you@email.com
docker exec -it <container-name> node /app/db top-links 10
```

**Prerequisites for local `./db` script:** run `cd backend && npm install` once to install `pg` and `bcrypt`.

---

## Startup Sequence

Every container start runs automatically in order:

1. Generate `nginx.conf` from template (injects `PORT` and `APP_HOST`)
2. Wait for PostgreSQL — retries every 2s for up to 60s
3. Run `prisma migrate deploy` — applies pending migrations (safe, idempotent)
4. Start `supervisord` → launches nginx + NestJS + Next.js

If PostgreSQL is unreachable after 60 seconds, the container exits with an error visible in platform logs.

---

## Updating

### Coolify

Push to `main` — if **Auto Deploy** is enabled, Coolify rebuilds and redeploys automatically.

Manual: **Application → Redeploy**. The old container stays up until the new one passes its health check.

### Dokploy

Push to your branch — if **Auto Deploy** is enabled in the application settings, Dokploy triggers a rebuild.

Manual: **Application → Deploy**.

### Local Docker Compose

```bash
git pull
docker compose up --build -d
```

---

## Generating Secrets

```bash
# Recommended — Node.js
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"

# Alternative — openssl
openssl rand -hex 48
```

Run twice to get two different values for `JWT_SECRET` and `COOKIE_SECRET`.

---

## OAuth Setup

### Google

1. [Google Cloud Console](https://console.cloud.google.com) → **APIs & Services → Credentials**
2. **Create Credentials → OAuth 2.0 Client ID** → Web application
3. Authorized redirect URI: `https://yourdomain.com/api/auth/google/callback`
4. Copy Client ID and Client Secret to env vars

### GitHub

1. GitHub → **Settings → Developer settings → OAuth Apps → New OAuth App**
2. Homepage URL: `https://yourdomain.com`
3. Authorization callback URL: `https://yourdomain.com/api/auth/github/callback`
4. Copy Client ID and Client Secret to env vars

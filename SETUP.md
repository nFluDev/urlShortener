# URL Shortener — Setup Guide

## Quick Start (Docker / Coolify)

1. Copy env file and configure:
   ```bash
   cp .env.example .env
   # Edit .env with your values
   ```

2. Build and run:
   ```bash
   docker-compose up -d
   ```

## Development Setup

### Backend
```bash
cd backend
npm install
cp ../.env.example .env   # edit DATABASE_URL and Redis
npx prisma migrate dev --name init
npm run start:dev
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

## Environment Variables

| Variable | Description |
|----------|-------------|
| `JWT_SECRET` | Long random string (32+ chars) |
| `COOKIE_SECRET` | Different long random string |
| `DATABASE_URL` | PostgreSQL connection string |
| `REDIS_URL` | Redis connection string |
| `SMTP_*` | Email settings for password reset |
| `GOOGLE_CLIENT_ID/SECRET` | Google OAuth (from Google Cloud Console) |
| `GITHUB_CLIENT_ID/SECRET` | GitHub OAuth (from GitHub Developer Settings) |

## OAuth Setup

### Google
1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Create OAuth 2.0 credentials
3. Add authorized redirect: `https://r.nflu.dev/api/auth/google/callback`

### GitHub
1. Go to GitHub → Settings → Developer Settings → OAuth Apps
2. Add callback: `https://r.nflu.dev/api/auth/github/callback`

## Architecture

```
┌─────────────────────────────────────────┐
│             Docker Container            │
│                                         │
│  ┌────────┐  ┌─────────┐  ┌──────────┐ │
│  │ Nginx  │  │ NestJS  │  │ Next.js  │ │
│  │  :80   │  │  :3005  │  │  :3000   │ │
│  └───┬────┘  └────┬────┘  └────┬─────┘ │
│      │            │             │       │
│      └────────────┴─────────────┘       │
└─────────────────────────────────────────┘

Nginx routing:
  /api/*         → NestJS backend
  /uploads/*     → Static files
  /{shortCode}   → NestJS redirect handler
  /dashboard*    → Next.js frontend
  /login, etc.   → Next.js frontend
  /              → Next.js home page
```

## API Documentation

Available at `http://localhost:3005/api/docs` (development only)

## Background Workers

- **Analytics Aggregation**: Runs daily at 1am, aggregates click stats per link
- **Cleanup**: Runs every 6h, deactivates expired links; runs daily to clean password resets; runs weekly to expire bans

## First Admin User

After starting, register normally then run:
```bash
# Connect to PostgreSQL and run:
UPDATE users SET role = 'ADMIN' WHERE email = 'your@email.com';
```

## Coolify Deployment

1. Create a new service in Coolify
2. Use `docker-compose.yml` (Coolify supports Docker Compose natively)
3. Set all environment variables in Coolify's env editor
4. Deploy

The app listens on port 80 inside the container.
Map it to your desired external port in Coolify.

# CALA Setup Guide

## Quick Start

### 1. Clone and Install

```bash
git clone <your-repo-url>
cd CALA
npm install
```

### 2. Configure Environment

```bash
cp .env.example .env
```

Edit `.env` with your settings:

```env
# Database (PostgreSQL)
DATABASE_URL="postgresql://cala:password@localhost:5432/cala"

# NextAuth (generate a secret: openssl rand -base64 32)
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="your-secret-here"

# OmniRoute (get from OmniRoute dashboard after setup)
OMNIROUTE_URL="http://localhost:20128"
OMNIROUTE_API_KEY="your-omniroute-api-key"

# Encryption key for cookies (change this!)
CALA_SECRET="your-encryption-secret"
```

### 3. Setup Database

```bash
# Generate migration
npm run db:generate

# Apply to database
npm run db:push
```

### 4. Start with Docker Compose

```bash
# Start PostgreSQL + OmniRoute + CALA
docker compose up -d

# Or run CALA in dev mode (requires local PostgreSQL)
docker compose up postgres omniroute -d
npm run dev
```

### 5. Create Your First Account

1. Open http://localhost:3000/register
2. Create an account (you'll be the admin)
3. Save your API key (shown once!)
4. Go to http://localhost:3000/admin/accounts
5. Add your ChatGPT Plus/Pro session cookie

### 6. Get Your ChatGPT Cookie

1. Open https://chatgpt.com in Chrome
2. Sign in to your ChatGPT Plus/Pro account
3. Open DevTools (F12) → Application → Cookies
4. Find `__Secure-next-auth.session-token`
5. Copy the full value
6. Paste into CALA admin dashboard

### 7. Test the API

```bash
curl http://localhost:3000/v1/chat/completions \
  -H "Authorization: Bearer cala_YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "gpt-4o",
    "messages": [{"role": "user", "content": "Hello!"}]
  }'
```

## Architecture

```
Client (Python/Node/curl)
    ↓ CALA API Key auth
CALA (port 3000)
    ↓ Credits check + usage logging
OmniRoute (port 20128)
    ↓ TLS fingerprint + Sentinel PoW
ChatGPT.com backend-api
```

## Docker Services

| Service | Port | Description |
|---------|------|-------------|
| `cala` | 3000 | API gateway + dashboard |
| `omniroute` | 20128 | AI routing engine |
| `postgres` | 5432 | Database |

## Database Schema

- **organizations** — Credit balances, limits
- **users** — Auth, roles (admin/member)
- **api_keys** — Hashed keys, rate limits
- **chatgpt_accounts** — Encrypted cookies, plan type
- **usage_logs** — Per-request tracking
- **credit_transactions** — Balance audit trail

## API Endpoints

| Endpoint | Description |
|----------|-------------|
| `POST /v1/chat/completions` | Chat completions (OpenAI-compatible) |
| `POST /v1/images/generations` | Image generation |
| `GET /v1/models` | List available models |
| `POST /api/register` | Create account |
| `POST /api/auth/callback/credentials` | Login |
| `GET/POST/DELETE /api/api-keys` | Manage API keys |

## Admin Features

- Add/remove ChatGPT accounts
- View all users and organizations
- System-wide usage stats
- Credit management (Phase 2)

## User Features

- Create/revoke API keys
- View usage analytics
- Track credit spending
- OpenAI-compatible API access

## Troubleshooting

### "Invalid session cookie" error
- Your ChatGPT cookie may have expired
- Re-copy from browser DevTools
- Check OmniRoute dashboard for validation status

### Database connection errors
- Ensure PostgreSQL is running: `docker compose ps`
- Check `DATABASE_URL` in `.env`

### OmniRoute not responding
- Check: `curl http://localhost:20128/v1/models`
- View logs: `docker compose logs omniroute`

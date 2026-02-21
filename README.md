# Luma Growth Lab

Marketing website + secure client portal for Luma Growth Lab, a B2B growth-systems consultancy.

## Stack

- **Next.js 14** (App Router) · TypeScript · Tailwind CSS
- **next-auth v4** (Credentials) · bcryptjs
- **react-hook-form** + **zod** · **recharts**

## Getting started

```bash
cp .env.example .env.local   # fill in NEXTAUTH_SECRET at minimum
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Environment variables

| Variable | Required | Description |
|---|---|---|
| `NEXTAUTH_SECRET` | Yes | Long random string for JWT signing |
| `NEXTAUTH_URL` | Yes | Full URL of your deployment (e.g. http://localhost:3000) |
| `DATA_PROVIDER` | No | `local` (default) or `github` |
| `GITHUB_TOKEN` | If github | Personal access token with repo write |
| `GITHUB_OWNER` | If github | GitHub username or org |
| `GITHUB_REPO` | If github | Repository name |
| `GITHUB_BRANCH` | If github | Branch to read/write data (default: main) |
| `EMAIL_PROVIDER` | No | `stub` (default) — swap in Postmark/Resend |

## Data providers

### Local (default)
All data is stored in `src/data/seed/*.json`. Changes persist on disk — ideal for local dev.

### GitHub
Set `DATA_PROVIDER=github`. Data is read from and written to JSON files in your GitHub repo via the REST API. Useful for serverless deployments (Vercel) where the filesystem is read-only.

## Adding a new client

1. Generate a bcrypt hash: `node -e "const b=require('bcryptjs');console.log(b.hashSync('password',12))"`
2. Add an entry to `src/data/seed/clients.json`
3. Add matching entries to `src/data/seed/business.json` and `src/data/seed/metrics.json`

## Demo credentials

| Email | Password |
|---|---|
| rohan@democlient.com | LumaDemo2026! |
| priya@nexusops.in | FounderPass99! |

## Pages

| Route | Description |
|---|---|
| `/` | Home — 9 sections |
| `/about` | About — philosophy, team |
| `/services` | Services — 3 tier cards |
| `/case-studies` | Case Studies — 4 studies |
| `/contact` | Contact — 8-field Growth Diagnosis form |
| `/login` | Client portal login |
| `/dashboard` | Overview + stats |
| `/dashboard/metrics` | Pipeline charts (recharts) |
| `/dashboard/business` | Editable business profile |
| `/dashboard/settings` | Password change + logout |

## Deploying to Vercel

1. Import the repo in Vercel
2. Set all environment variables in Vercel dashboard
3. Set `DATA_PROVIDER=github` and configure GitHub adapter env vars
4. Deploy

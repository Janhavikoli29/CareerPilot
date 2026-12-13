# Deploying CareerPilot to Vercel

CareerPilot is configured to deploy as a **single Vercel project** serving both the React + Vite frontend and the Express REST API on the same domain:
- **Frontend**: Built from `client/` via `npm run build` into `client/dist` and served by Vercel's CDN.
- **Backend**: Exported through [`api/index.mjs`](api/index.mjs) as a Node.js `22.x` Vercel Function delegating to [`server/app.js`](server/app.js) with cached Mongoose connection pooling ([`server/config/db.js`](server/config/db.js)).
- **Routing**: Defined in [`vercel.json`](vercel.json) so `/api` and `/api/*` go to the backend function while all other routes fall back to `/index.html` for React Router.

---

## 1. Prerequisites

1. **GitHub / GitLab / Bitbucket Repository** containing this codebase (make sure `.env` and `server/.env` are **not** committed — `.gitignore` ignores them).
2. **Vercel Account** ([vercel.com](https://vercel.com)).
3. **MongoDB Atlas Cluster** ([mongodb.com/atlas](https://www.mongodb.com/cloud/atlas) — free `M0` tier works):
   - Local MongoDB (`localhost:27017`) cannot be reached from Vercel Functions.
   - Create a database user and password.
   - Under **Network Access**, allow access from anywhere (`0.0.0.0/0`) so dynamic Vercel Function IPs can connect (or configure Vercel Secure Compute / Atlas Peering on Pro/Enterprise).
   - Copy your connection string, e.g.:
     ```text
     mongodb+srv://<username>:<password>@<cluster>.mongodb.net/careerpilot?retryWrites=true&w=majority
     ```

---

## 2. Vercel Project Import Settings

1. Go to the **Vercel Dashboard** → **Add New… → Project** and import your Git repository.
2. Configure **Build & Development Settings** (most are automatically read from [`vercel.json`](vercel.json) and [`package.json`](package.json)):
   - **Root Directory**: `.` *(leave as repository root — do NOT set to `client` or `server`)*
   - **Framework Preset**: `Other` (or `Vite` — `vercel.json` overrides build & output cleanly)
   - **Install Command**: `npm install` (default)
   - **Build Command**: `npm run build` *(configured in `vercel.json`)*
   - **Output Directory**: `client/dist` *(configured in `vercel.json`)*
   - **Node.js Version**: `22.x` *(enforced automatically by `"engines": { "node": "22.x" }` in root `package.json`)*

---

## 3. Environment Variables Configuration

In Vercel **Project Settings → Environment Variables**, add the variables below to **Production** and **Preview** (never prefix any of these with `VITE_`):

| Variable | Required | Example / Value | Purpose |
| :--- | :--- | :--- | :--- |
| `NODE_ENV` | Recommended | `production` | Enables production security checks and disables dev reset links in API responses |
| `MONGODB_URI` | **Yes** | `mongodb+srv://...` | MongoDB Atlas connection URI (rejects `localhost` in production) |
| `JWT_SECRET` | **Yes** | *(32+ random chars)* | Cryptographic secret for signing JWT Bearer tokens (`openssl rand -hex 32`) |
| `JWT_EXPIRES_IN` | Optional | `7d` | JWT token lifetime (defaults to `7d`) |
| `CLIENT_URL` | Recommended | `https://your-app.vercel.app` | Primary frontend origin for CORS and password-reset links (Vercel Preview/Production URLs are also auto-allowed via `VERCEL_URL` / `VERCEL_PROJECT_PRODUCTION_URL`) |
| `GEMINI_API_KEY` | Optional | *(AI Studio key)* | Enables live Google Gemini responses; falls back deterministically if left blank |
| `GEMINI_MODEL` | Optional | `gemini-2.5-flash` | Gemini model ID used by `GeminiService` |
| `SMTP_HOST` | Optional | `smtp.resend.com` | SMTP server for transactional password-reset emails |
| `SMTP_PORT` | Optional | `587` | SMTP port (`465` for implicit TLS, `587` for STARTTLS) |
| `SMTP_SECURE` | Optional | `false` | Set `true` if using port `465`, `false` for `587` |
| `SMTP_USER` | Optional | `resend` / email user | SMTP authentication username |
| `SMTP_PASS` | Optional | *(SMTP password/key)* | SMTP authentication password or provider API key |
| `EMAIL_FROM` | Optional | `CareerPilot <no-reply@yourdomain.com>` | Verified sender address shown on password-reset emails |

---

## 4. Seed the Production Database (Optional Demo Data)

To populate your MongoDB Atlas database with initial admin/officer/student accounts and sample jobs before or after deploying:

1. Temporarily point `MONGODB_URI` in a local terminal (without committing it) to your Atlas URI:
   ```powershell
   # PowerShell example:
   $env:MONGODB_URI="mongodb+srv://<user>:<pass>@<cluster>.mongodb.net/careerpilot?retryWrites=true&w=majority"
   npm run seed
   ```
   *(Be aware `npm run seed` clears existing collections in the target database — only run it on a fresh database!)*

---

## 5. Callback & URL Behavior (Password Reset & Previews)

- **No OAuth callbacks required**: Authentication uses email/password + stateless JWT Bearer tokens (`Authorization: Bearer <token>`).
- **Password Reset Links**: Generated using `CLIENT_URL` (first origin if comma-separated), or automatically derived from the request host / `VERCEL_PROJECT_PRODUCTION_URL` / `VERCEL_URL`, ensuring reset emails work on both custom domains and `.vercel.app` preview URLs.
- **CORS Allow-List**: Configured in [`server/app.js`](server/app.js) to permit `CLIENT_URL`, `VERCEL_URL`, `VERCEL_BRANCH_URL`, and `VERCEL_PROJECT_PRODUCTION_URL`.

---

## 6. Post-Deploy Verification Checklist

1. Visit `https://your-app.vercel.app/api/health` — verify HTTP `200` and `"database": "connected"`.
2. Visit `https://your-app.vercel.app/` and refresh directly on nested routes like `/student/jobs` or `/officer/dashboard` — verify no `404` errors occur.
3. Sign in via `/login` and verify job discovery, Kanban tracker, and resume analysis (<= 4 MB PDF/DOCX).

---

## 7. Troubleshooting

- **`503 Database connection unavailable`**:
  - Verify `MONGODB_URI` is set in Vercel Environment Variables and does not point to `localhost`.
  - Confirm MongoDB Atlas **Network Access** allows `0.0.0.0/0` and your database password has special characters URL-encoded (`encodeURIComponent`).
- **`403 Blocked by CORS policy`**:
  - If using a custom domain not yet reflected in `VERCEL_PROJECT_PRODUCTION_URL`, add it (including `https://`) to `CLIENT_URL` in Vercel Environment Variables and redeploy.
- **`413 FUNCTION_PAYLOAD_TOO_LARGE` on Resume Upload**:
  - Vercel Functions enforce a 4.5 MB standard inbound payload limit. CareerPilot enforces a 4 MB max file size on both client and Multer; compress PDFs larger than 4 MB before uploading.
- **`JWT_SECRET environment variable must be configured in production`**:
  - Add a 32+ character `JWT_SECRET` in Vercel Project Settings and redeploy.
- **Rate Limiter Behavior**:
  - `express-rate-limit` runs in memory per warm serverless instance. For strict globally synchronized rate limits across concurrent lambdas, connect an external store such as Upstash Redis.

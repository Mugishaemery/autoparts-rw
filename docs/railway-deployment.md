# Deploying everything on Railway (one platform, one URL)

**Flow:** Push to GitHub, connect to Railway, set environment variables, deploy.
You will end with ONE public URL (the frontend), for example `https://autoparts-rw.up.railway.app`.

> Honest note: the Dockerfiles and the nginx file were checked for syntax but **not built or run** by me (no Docker in my environment). Do a full trial deployment at least a week before your defense. Variable names such as `RAILWAY_PRIVATE_DOMAIN` and the MongoDB connection variable should be confirmed in your Railway dashboard.

## What runs where

| Railway service | Folder (Root Directory) | Public URL? | Port |
|---|---|---|---|
| `MongoDB` | Railway database template | No | 27017 |
| `backend` | `backend` | No (reached through the frontend) | 5000 |
| `ai-service` | `ai-service` | No | 5001 |
| `frontend` | `frontend` | **Yes (your ONE URL)** | 8080 |

Name the four services exactly like this, so the reference variables in `railway.env.example` work.

## Step 1: Push to GitHub
```bash
cd autoparts-rw
git init && git add . && git commit -m "AutoParts RW"
git branch -M main
git remote add origin https://github.com/YOUR-NAME/autoparts-rw.git
git push -u origin main
```
Before pushing: run `npm install` once inside `backend` and `frontend` and commit the `package-lock.json` files (repeatable builds). Commit `ai-service/data/index.npz` (see `docs/part4-ai-and-chatbot.md`). The `.gitignore` already keeps secrets and photos out.

## Step 2: Create the Railway project and the database
1. railway.com: **New Project > Empty Project**.
2. **Create > Database > MongoDB**. Rename the service to `MongoDB`.

## Step 3: Add the three code services
For each of `backend`, `ai-service`, `frontend`: **Create > GitHub Repo > autoparts-rw**, then open the service **Settings** and set **Root Directory** to `backend`, `ai-service` or `frontend`, and rename the service to match. Railway finds the `Dockerfile` and `railway.json` in that folder.

## Step 4: Set environment variables
Open `railway.env.example` and paste each block into the **Variables** tab of its service:

| Service | Must set |
|---|---|
| backend | `MONGO_URI`, `JWT_SECRET`, `FRONTEND_URL`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL`, `AI_SERVICE_URL`, `AI_INTERNAL_KEY`, `MOMO_API_KEY` (+ the other MoMo/Airtel keys), `AUTO_SEED=true`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `SEED_SELLER_PASSWORD` |
| ai-service | `PORT=5001`, `EMBEDDER=mobilenet`, `AI_INTERNAL_KEY` (same as backend) |
| frontend | `PORT=8080`, `VITE_API_URL=/api`, `BACKEND_URL`, `AI_HEALTH_URL` |

Rules: every address between services uses the **private** `.railway.internal` name through reference variables, never `localhost`. The frontend calls the backend through `VITE_API_URL`, the backend calls the AI service through `AI_SERVICE_URL`.

## Step 5: Get the ONE public URL
1. Open `frontend` > **Settings > Networking > Generate Domain**. If Railway asks for the port, enter `8080`.
2. That address is your website. Keep `backend` and `ai-service` WITHOUT a public domain.

## Step 6: Google login
1. console.cloud.google.com > **APIs & Services > Credentials > Create OAuth client ID > Web application**.
2. **Authorized redirect URI:** `https://<your-frontend-domain>/api/auth/google/callback` (exactly the same as `GOOGLE_CALLBACK_URL`, and a Railway address, not localhost).
3. **Authorized JavaScript origin:** `https://<your-frontend-domain>`.
4. If the consent screen is in **Testing** mode, add every Google account that will log in during the defense (yours and the examiners') under *Test users*.
5. Put the Client ID and Secret into the **backend** variables only.

## Step 7: Deploy
Railway deploys on every push. Deploy order that avoids errors: `MongoDB`, `ai-service`, `backend`, then `frontend` (the frontend stops with a clear message if `BACKEND_URL` is missing). The first AI build is slow because TensorFlow and the MobileNetV2 weights are downloaded.

On the first start with `AUTO_SEED=true` the backend creates the admin, categories, vehicles and the 30 sample products. When the logs say `Seeded 30 parts`, set `AUTO_SEED=false`.

## Step 8: Test the deployment
**a) Logs.** Click each service > **Deployments > View logs**. Expected lines:
- backend: `MongoDB connected`, then `Backend running on port 5000`
- ai-service: gunicorn started; no `Traceback`
- frontend: `nginx: using DNS server ...`

**b) Health endpoints** (replace the address):
- `https://<site>/api/health` returns `{"status":"ok","service":"backend",...}`
- `https://<site>/ai/health` returns `{"status":"ok","service":"ai-service","image":{"ready":true,...}}`. If `ready` is false, read `image.error` (for example `NO_INDEX` means `data/index.npz` was not committed).
- `https://<site>/api/ai/health` is the same check made through the backend.

**c) One command that checks everything:**
```bash
bash scripts/smoke-test.sh https://<site>
bash scripts/api-timing.sh https://<site>      # search speed (target under 500 ms)
```

**d) By hand:** register, log in, Google login, select Toyota > Corolla > 2010, search "feri", add to cart, pay with `0781234567` (in `mock` mode a number ending in `00` fails), open the receipt, log in as the admin.

## Mobile money in the deployment
Start with `MOBILE_MONEY_MODE=mock` to prove the whole flow works. When your MTN and Airtel sandbox keys are ready, switch to `sandbox` and test each provider (see `docs/part5-checkout-payments.md`).

## Troubleshooting

| Problem | Likely cause and fix |
|---|---|
| Website opens but `/api/...` gives **502** | `BACKEND_URL` wrong, or the backend is not running. Check the backend logs; redeploy the frontend after fixing |
| Frontend container stops at start | `BACKEND_URL` is missing (the log says so) |
| Backend: `Authentication failed` | Add `?authSource=admin` to `MONGO_URI` |
| Google: `redirect_uri_mismatch` | The redirect URI in Google Cloud differs from `GOOGLE_CALLBACK_URL` by even one character |
| Google: "access blocked" | The account is not in the *Test users* list |
| Login works but you are logged out on refresh | Not using HTTPS, or `COOKIE_SAMESITE` was changed. Keep `lax` with the `/api` proxy |
| Photo upload fails | Photos over 5 MB or not jpg/png/webp; check the backend log |
| `/ai/health` shows `ready:false` | `NO_INDEX`: commit `ai-service/data/index.npz`. `EMBEDDER_UNAVAILABLE`: TensorFlow did not install. Emergency fallback for a demo only: `EMBEDDER=histogram` and rebuild the index with the same embedder |
| AI service restarts or is killed | Out of memory: raise the service memory limit in Railway |
| Blank page and a "blocked by Content Security Policy" message in the browser console | Edit `frontend/security-headers.conf` |

## Alternative: backend on its own public domain
Possible, but not recommended: set `VITE_API_URL=https://<backend-domain>/api`, `COOKIE_SAMESITE=none`, `FRONTEND_URL` to the frontend address and the Google callback to the backend address. Safari on iPhone may block the cross-site cookie, which would break login (NFR7).

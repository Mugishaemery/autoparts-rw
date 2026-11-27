# START HERE: put the project on GitHub and run it on your computer

Follow the parts in order. Part A takes about 10 minutes, Part B about 20 minutes the first time.

## What is in the folder

```
autoparts-rw/                  <- this folder IS your GitHub repository
├── START-HERE.md              this guide
├── README.md                  project overview
├── railway.env.example        all Railway variables (used later, for deployment)
├── .gitignore, .gitattributes keep secrets out of GitHub, keep Linux line endings
├── frontend/                  the website (React)
├── backend/                   the server (Node.js)
├── ai-service/                photo identification + chatbot (Python)
├── scripts/                   deployment test scripts
└── docs/                      design, deployment, tests, defense, checklist
```

Push this folder's CONTENTS (the folder you get after unzipping), not the .zip file.

---

## Part A: Put it on GitHub

**Windows note:** use PowerShell or the VS Code terminal and type commands one line at a time. `&&` does not work in older PowerShell.

**1. Install Git** (once): https://git-scm.com/downloads, then in a terminal set your name:
```
git config --global user.name "Your Name"
git config --global user.email "you@example.com"
```

**2. Unzip** `autoparts-rw-complete.zip`, and open a terminal INSIDE the `autoparts-rw` folder.
(Windows: open the folder, click the address bar, type `cmd`, press Enter. Or use VS Code: File > Open Folder, then Terminal > New Terminal.)

**3. Create the lock files** (makes later builds repeatable; needs Node.js 20 or newer, see Part B step 1):
Type these one line at a time (Windows PowerShell does not accept `&&`):
```
cd backend
npm install
cd ..
cd frontend
npm install
cd ..
```
This creates `package-lock.json` in both folders. Commit them. (You can do this step now or after Part B.)

**4. Create an empty repository on GitHub:** github.com > **New repository**. Name it `autoparts-rw`. Choose **Private** until your defense is over. Do **not** tick "Add a README" or ".gitignore" (the project already has them).

**5. Push:**
```
git init
git add .
git status
```
Look at the list from `git status`. It must **not** contain `.env` files, `node_modules`, or `reference_images` photos. If it does, stop and ask for help. Then:
```
git commit -m "AutoParts RW: first version"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/autoparts-rw.git
git push -u origin main
```
GitHub does not accept your password in the terminal. A browser window will open to sign in (Git Credential Manager), or create a **Personal Access Token** at github.com > Settings > Developer settings, and paste it as the password.

**6. Later changes:**
```
git add .
git commit -m "describe what you changed"
git push
```

**Never commit real secrets.** `.env` files are already ignored. If you ever push a key by mistake, create a new key at the provider (Google, MTN, Airtel) and delete the old one.

---

## Part B: Run it on your computer

You will open **four things**: MongoDB, the AI service, the backend, and the frontend. First install the tools (once).

### 1. Install the tools
| Tool | Version | Check with |
|---|---|---|
| Node.js | 20 or newer (nodejs.org, "LTS") | `node --version` |
| Python | 3.10 or 3.11 (python.org) | `python --version` (Windows: `py --version`) |
| MongoDB | any recent version | see below |

**MongoDB: choose ONE way**
- **A. Install MongoDB Community Server** (mongodb.com/try/download/community). On Windows choose "Install as a Service". It then runs by itself on port 27017.
- **B. Docker:** `docker run -d -p 27017:27017 --name mongo mongo:7`
- **C. MongoDB Atlas** (free cloud database): create a free cluster, add your IP to Network Access, create a database user, copy the connection string, and use it as `MONGO_URI` below.

### 2. Backend (terminal 1)
```
cd backend
copy .env.local.example .env          (Mac/Linux: cp .env.local.example .env)
npm install
npm run dev
```
Wait for these lines:
```
MongoDB connected
Seeded 30 parts, 15 vehicles          (only the first time)
Backend running on port 5000
```
Check it: open http://localhost:5000/api/health in the browser. You should see `{"status":"ok", ...}`.

### 3. AI service (terminal 2)
```
cd ai-service
pip install -r requirements-local.txt      (Windows: py -m pip install -r requirements-local.txt)
python run_local.py                        (Windows: py run_local.py)
```
Check it: http://localhost:5001/ai/health shows `"status":"ok"`. The first time, `"error":{"code":"NO_INDEX"...}` is normal: it only means no reference photos were added yet (see Part C). **The chatbot works already.**

This quick install uses a tiny test model, so you do not need TensorFlow. For the real model later: `pip install -r requirements.txt` and set `EMBEDDER=mobilenet` (PowerShell: `$env:EMBEDDER="mobilenet"`) (see `docs/part4-ai-and-chatbot.md`).

### 4. Frontend (terminal 3)
```
cd frontend
npm install
npm run dev
```
Open **http://localhost:5173**. The website asks the server through `/api`, and Vite forwards that to port 5000 for you.

### 5. Try the features (10-minute tour)

| Do this | You should see |
|---|---|
| Open the site | Kinyarwanda by default. Click **EN** to switch |
| Choose Toyota, Corolla, 2010 on the home page, then **Parts** | Only parts that fit. Untick "show only parts that fit" to see FITS / DOES NOT FIT |
| **Register** as a Buyer | You are logged in |
| Click the chat button (bottom right; on a phone use the bottom bar) and type `feri zirasakuza` | PartBot answers in Kinyarwanda with brake parts. Tap **Add to cart** |
| Cart, then Checkout. Address: any text. Phone: `0781234567` | A payment screen |
| Pay | "Waiting for your approval", then success after about 4 seconds, then the **receipt** |
| Log out. Log in as the seller `seller.remera@autoparts.rw` / `Seller12345` | Seller dashboard. Open **Orders**, open the order, tap **Mark as shipped** (buy a part sold by the **Remera** shop, for example the Honda Fit brake pads) |
| Log in again as your buyer | A notification (bell) says the order was shipped |
| Log in as the admin `admin@autoparts.rw` / `Admin12345` | Analytics, users, products, orders, categories. Add a category and see it appear in the filters |

Other demo sellers: `seller.nyabugogo@autoparts.rw`, `seller.kicukiro@autoparts.rw` (same password). To see a payment **fail** on purpose, use a number ending in `00`, for example `0780000100`.

### 6. Run the automated tests (optional)
```
cd backend
npm test
cd ..
cd ai-service
python -m unittest discover -s tests -v
```
(Windows PowerShell: first run `$env:EMBEDDER="histogram"`. Mac/Linux: `export EMBEDDER=histogram`.)

---

## Part C: Make photo identification work (optional now, required for the defense)

1. In `ai-service`: `python build_index.py --init-folders`. It creates one folder per part, named by OEM number.
2. Put 5 to 10 photos of each part in its folder (phone photos are fine).
3. Build the index with the same small model you are running: `python build_index.py --embedder histogram`, then restart `python run_local.py`.
4. Open **Identify** on the website and upload a photo.

The small test model is weak. For real accuracy use MobileNetV2 (`pip install -r requirements.txt`, `python build_index.py --embedder mobilenet`, start the service with the variable `EMBEDDER` set to `mobilenet`), then run `python evaluate.py` for your Chapter 4 numbers. Full steps are in `docs/part4-ai-and-chatbot.md`.

---

## Part D: Problems and fixes

| What you see | What to do |
|---|---|
| Backend: `MongooseServerSelectionError` or "ECONNREFUSED 27017" | MongoDB is not running. Start the service (or `docker start mongo`), or fix `MONGO_URI` in `backend/.env` |
| Backend: `node: bad option: --watch` | Node is too old. Install Node 20+ |
| Website opens but pages say "Could not load" or the console shows `ECONNREFUSED` | The backend (terminal 1) is not running |
| Port 5000, 5001 or 5173 already in use | Close the other program, or change `PORT` |
| Chat says it cannot understand messages | The AI service (terminal 2) is not running |
| Identify says "Photo search is not ready" | Normal until you build the index (Part C) |
| "Google login did not work" | Normal on your computer: Google keys are optional. Use email login |
| You changed `backend/.env` | Stop the backend (Ctrl+C) and run `npm run dev` again |
| Want the sample data again | In `backend`: `npm run seed:parts -- --reset` |
| `py` / `python` not found (Windows) | Reinstall Python and tick "Add python.exe to PATH" |

---

## Part E: After it works, deploy it

Open `docs/railway-deployment.md`. In short: the repository is already on GitHub, so you create the Railway project, add MongoDB and the three services, paste the variables from `railway.env.example`, generate the domain for `frontend`, and run `bash scripts/smoke-test.sh https://your-site`.

Then use `docs/chapter4-testing.md` to record your test results and `docs/defense.md` to practise.

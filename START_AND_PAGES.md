# Start commands and Frontend page reference

This file shows the exact commands to start the three services (frontend, Express backend, FastAPI ML server) and documents every page/component present in the frontend.

## 1) Commands to start all services (zsh / macOS)

Prerequisites: MongoDB running locally (mongodb://localhost:27017), Node in PATH, Python venv created at `backend/.venv310`.

Open three terminals/tabs and run one block per service.

### Terminal 1 — Frontend (Vite)
```bash
cd /Users/krisha/Desktop/Bazinga-_KrishilParikh/frontend
# First time only:
npm install
# Start dev server (interactive):
npm run dev
```

Background/log variant:
```bash
cd /Users/krisha/Desktop/Bazinga-_KrishilParikh/frontend
npm install
npm run dev &> ../frontend_dev.log & echo $!  # prints PID; logs at ../frontend_dev.log
tail -f ../frontend_dev.log
```

### Terminal 2 — Express backend
```bash
cd /Users/krisha/Desktop/Bazinga-_KrishilParikh/backend
# Ensure backend/.env exists with MONGO_URI and PORT
npm install
# Start backend (nodemon interactive):
npm run dev
```

Background/log variant:
```bash
cd /Users/krisha/Desktop/Bazinga-_KrishilParikh/backend
npm install
npm run dev &> backend_express.log & echo $!  # prints PID; log at backend_express.log
tail -f backend_express.log
```

### Terminal 3 — FastAPI (Python ML API)
Activate the Python venv and run the server.

```bash
# Activate venv
source /Users/krisha/Desktop/Bazinga-_KrishilParikh/backend/.venv310/bin/activate

# Option A: run the script (it calls uvicorn inside)
python /Users/krisha/Desktop/Bazinga-_KrishilParikh/backend/fastapi_server.py

# Option B: run via uvicorn explicitly (background + log):
cd /Users/krisha/Desktop/Bazinga-_KrishilParikh/backend
uvicorn fastapi_server:app --host 0.0.0.0 --port 8001 &> fastapi.log & echo $!
tail -f fastapi.log
```

### Quick smoke checks
```bash
curl http://127.0.0.1:8001/api/health
curl -i http://127.0.0.1:8000/
curl http://127.0.0.1:5173/
```

## 2) Frontend pages and descriptions
The frontend routes are defined in `frontend/src/App.jsx`. The routes and the components used are listed below with short descriptions and file locations.

- `/` — Auth / Landing page
  - Component: `frontend/src/components/AuthPage/AuthPage.jsx`
  - Supporting: `frontend/src/components/Login/Login.jsx`, `frontend/src/components/Signup/Signup.jsx`, `frontend/src/components/Navbar/Navbar.jsx`
  - Description: Landing page and authentication UI (login/signup). Uses `ProtectedRoute` for guarded pages.

- `/moderator` — Moderator Interface
  - Component: `frontend/src/components/Moderator/Moderator.jsx`
  - Description: Admin/moderator dashboard for elevated actions and moderation tasks.

- `/Hdashboard` — Hospital Dashboard (Overview)
  - Component: `frontend/src/components/Hospital/page.jsx`
  - Layout & parts: `layout.jsx`, `header.jsx`, `sidebar.jsx`, `statistics-cards.jsx`, `charts.jsx`
  - Description: Main hospital overview showing capacity, statistics, alerts, and navigation to hospital-specific features.

- `/HPatient` — Hospital Patient Dashboard
  - Component: `frontend/src/components/Patient/PatientDashboard.jsx`
  - Related components: `AdmittedPatients.jsx`, `PatientQueue.jsx`, `PatientProfile.jsx`, `PatientStats.jsx`, `PatientCharts.jsx`, `PatientNotifications.jsx`
  - Description: Manage and view patients — queues, admitted lists, patient profiles, statistics and charts.

- `/ai` — AI Clinical Decision Support Dashboard
  - Component: `frontend/src/components/AI/AIDashboard.jsx`
  - Related components: `MedicalAnalysis.jsx`, `ImageDiagnosis.jsx`, `SymptomSearch.jsx`
  - Description: Frontend for interacting with FastAPI ML endpoints — triage predictions, image diagnosis (upload MRI/X-ray), symptom-based disease search (FAISS), and medical report analysis.

- `/analytics` — Allocation Analytics
  - Component: `frontend/src/components/Hospital/AllocationAnalytics.jsx`
  - Description: Visualize resource allocation outputs, optimization results and analytics charts.

### Other notable components/pages (non top-level routes)
- `frontend/src/components/Patient/MedicalAnalysis.jsx` — Combined patient case analysis view (image + reports + history)
- `frontend/src/components/Patient/ImageDiagnosis.jsx` — Upload and analyze medical images (brain MRI, chest X-ray)
- `frontend/src/components/Patient/SymptomSearch.jsx` — Symptom search UI backed by FAISS and sentence-transformers
- `frontend/src/components/Patient/ExportReports.jsx` — Export patient reports to file formats
- `frontend/src/components/Hospital/resource-allocation.jsx` — UI to trigger and view resource allocation (PuLP optimizer)
- `frontend/src/components/Moderator/Moderator.jsx` — Admin/moderator tooling

### UI primitives & layout
- `frontend/src/components/Navbar/Navbar.jsx` — global navigation bar
- `frontend/src/components/Sidebar/Sidebar.jsx` — app sidebar
- `frontend/src/components/ui/*` — many small UI primitives (card, table, dialog, etc.) used across pages

## 3) Notes & troubleshooting
- If the frontend cannot reach backend endpoints, ensure `FRONTEND_URL` in `backend/.env` matches `http://localhost:5173`.
- If Express fails to start with a Mongoose URI error, verify `backend/.env` contains `MONGO_URI=mongodb://localhost:27017/bazinga`.
- If you see Node engine warnings during `npm install` (packages requiring Node >=20), they are warnings; try Node 20 via `nvm` or Homebrew if you need to run packages that require it.

---

If you want, I can also add this content to `backend/README.md` or `frontend/README.md` or make a small `scripts/start-dev.sh` that launches all three services with tmux. Tell me which option you prefer.

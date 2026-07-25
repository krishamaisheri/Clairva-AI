# 🏥 Clairva AI — AI Clinical Decision Support System

A full-stack intelligent healthcare platform with **ML prediction models**, **LLM-powered reasoning** (Llama 3.1 via OpenRouter), and **resource optimization** — built with React, Express/MongoDB, and FastAPI.

## Architecture

```
React Frontend (Vite :5173)
       │
       ├── Auth/CRUD ─────→ Express API (:8000) ──→ MongoDB
       │
       └── AI Features ──→ FastAPI   (:8001)
                              │
                              ├── ML Models
                              │     ├ Triage Priority (TF/Keras)
                              │     ├ Pneumonia Detection (TF CNN-LSTM)
                              │     └ Brain Tumor Detection (PyTorch)
                              │
                              ├── Optimization
                              │     └ Resource Allocation (PuLP LP)
                              │
                              ├── Search
                              │     └ Symptom Diagnosis (FAISS + SentenceTransformers)
                              │
                              └── LLM Engine (OpenRouter → Llama 3.1)
                                    ├ Triage Explanation
                                    ├ Patient Case Summary
                                    ├ Treatment Recommendations
                                    └ Medical AI Assistant Chat
```

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | React 18, Vite, Tailwind CSS, shadcn/ui, Redux Toolkit |
| **Auth & Data API** | Node.js, Express, MongoDB, Mongoose, JWT |
| **ML API** | Python, FastAPI, TensorFlow/Keras, PyTorch, PuLP, FAISS |
| **LLM Engine** | OpenRouter API → Llama 3.1 70B (fallback: 8B) |

## Prerequisites

- **Node.js** ≥ 18
- **Python** ≥ 3.9
- **MongoDB** running locally on `localhost:27017`
- **OpenRouter API Key** (free at [openrouter.ai](https://openrouter.ai)) — for LLM features

## Quick Start

### 1. Install Dependencies

```bash
# Backend (Node.js)
cd backend
npm install

# Backend (Python ML + LLM)
pip install -r requirements.txt

# Frontend
cd ../frontend
npm install
```

### 2. Configure Environment

Edit `backend/.env`:
```env
MONGO_URI=mongodb://localhost:27017/bazinga
JWT_SECRET=bazinga_jwt_secret_2024
PORT=8000
FRONTEND_URL=http://localhost:5173
OPENROUTER_API_KEY=sk-or-v1-xxxxxxx     # Get from openrouter.ai
LLM_MODEL=meta-llama/llama-3.1-70b-instruct
LLM_FALLBACK_MODEL=meta-llama/llama-3.1-8b-instruct
FASTAPI_PORT=8001
```

### 3. Start Everything

```bash
# Terminal 1 — MongoDB
mongod

# Terminal 2 — Express API (auth + CRUD)
cd backend
npm run dev

# Terminal 3 — FastAPI AI Server (ML + LLM)
cd backend
python fastapi_server.py

# Terminal 4 — Frontend
cd frontend
npm run dev
```

Visit **http://localhost:5173**

## API Reference

### Express API (`:8000`) — Auth & CRUD

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/auth/signup` | Register new user |
| POST | `/auth/login` | Login (sets JWT cookie) |
| POST | `/auth/logout` | Logout |
| GET | `/auth/check` | Verify auth status |
| POST | `/patient/register` | Register patient |
| GET | `/patient/fetch` | Get all patients |
| POST | `/hospital/deet` | Register hospital |
| GET | `/hospital/fetch` | Get all hospitals |

### FastAPI ML API (`:8001`) — AI Intelligence

#### ML Prediction
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/triage/predict` | ML triage priority prediction |
| GET | `/api/triage/fields` | Valid triage input fields |
| POST | `/api/diagnosis/analyze` | Medical image analysis (brain/chest) |
| POST | `/api/diagnosis/symptoms` | FAISS symptom-based disease matching |

#### LLM Reasoning (OpenRouter + Llama 3.1)
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/triage/explain` | **AI triage explanation** — ML prediction + clinical reasoning |
| POST | `/api/assistant/chat` | **Medical AI chat** — context-aware assistant |
| POST | `/api/patient/summarize` | **Patient case summary** — for physician handoff |
| POST | `/api/diagnosis/recommend` | **Treatment guidelines** — tests, monitoring, referrals |

#### Resource Optimization
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/resource/allocate` | PuLP patient-to-hospital optimizer |
| GET | `/api/resource/hospitals` | Hospital capacity data |
| GET | `/api/resource/suppliers` | Supplier resource data |

#### System
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Module status + LLM availability |

## Example: Triage with AI Explanation

```bash
curl -X POST http://localhost:8001/api/triage/explain \
  -H "Content-Type: application/json" \
  -d '{
    "Age": "64",
    "Gender": "Male",
    "Heart_Rate": "120",
    "Systolic_BP": "170",
    "Symptoms": "chest pain and dizziness",
    "Pain_Level": "8"
  }'
```

**Response:**
```json
{
  "prediction": { "priority": "Immediate", "confidence": 92.3 },
  "ai_explanation": "ASSESSMENT: Patient classified as IMMEDIATE...\n\nCLINICAL REASONING: Tachycardia (HR 120) combined with hypertension (BP 170) and chest pain suggests possible acute coronary syndrome...\n\nRECOMMENDED ACTIONS:\n1. 12-lead ECG immediately\n2. Cardiac enzyme panel (troponin)\n3. Continuous cardiac monitoring..."
}
```

## ML Models

| Model | Type | Task |
|-------|------|------|
| Triage Priority | TF/Keras | Immediate/Urgent/Delayed classification |
| Brain Tumor | PyTorch CNN | Glioma/meningioma/no tumor/pituitary |
| Pneumonia | TF CNN-LSTM | Normal/Pneumonia chest X-ray |
| Symptom Search | FAISS + SentenceTransformers | 130+ disease matching |
| Resource Optimizer | PuLP LP | Patient-to-hospital allocation |

## LLM Model Recommendations

| Task | Model | Provider |
|------|-------|----------|
| Clinical reasoning | Llama 3.1 70B | OpenRouter |
| Fast chat | Llama 3.1 8B | OpenRouter |
| Fallback | Gemini Flash | OpenRouter |

## Notes

- ML models run in **testing mode** (simulated predictions) if model files aren't found
- LLM features require `OPENROUTER_API_KEY` — without it, endpoints return `[LLM unavailable]`
- The LLM engine has **automatic fallback**: primary model → fallback model
- `Diagnosis/` also contains a standalone Flask app (port 5001) for legacy compatibility

"""
Unified FastAPI server for Clairva AI Healthcare Platform
Exposes ML modules (triage, resource allocation, diagnosis) as REST APIs.
Runs on port 8001 alongside the Node.js Express server (port 8000).
"""

import os
import sys
import json
import uuid
import shutil
import random
import traceback
import warnings
import requests as http_requests
from datetime import datetime
from pathlib import Path
from typing import Optional, List, Dict, Any

import numpy as np
import pandas as pd
from dotenv import load_dotenv
from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

warnings.filterwarnings("ignore")

# Windows' default console codepage (cp1252) can't encode the emoji used in
# startup/status log messages below, which crashes the process before it
# ever binds a port. Force UTF-8 stdout/stderr so logging never hard-fails.
for _stream in (sys.stdout, sys.stderr):
    if hasattr(_stream, "reconfigure"):
        try:
            _stream.reconfigure(encoding="utf-8")
        except Exception:
            pass

# Load environment variables
load_dotenv()

# === App Setup ===
app = FastAPI(
    title="Clairva AI Healthcare API",
    description="ML-powered triage, resource allocation, and diagnosis APIs",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

from fastapi.staticfiles import StaticFiles
public_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "public")
os.makedirs(os.path.join(public_dir, "resource_charts"), exist_ok=True)
app.mount("/api/resource/dashboard", StaticFiles(directory=os.path.join(public_dir, "resource_charts")), name="resource_dashboard")

# === Paths & Config ===

# === Paths ===
BASE_DIR = Path(__file__).resolve().parent
TRIAGE_DIR = BASE_DIR / "Triage Flagging"
DIAGNOSIS_DIR = BASE_DIR.parent / "Diagnosis"
DATA_DIR = BASE_DIR / "data related stuff"
UPLOADS_DIR = BASE_DIR / "uploads"
UPLOADS_DIR.mkdir(exist_ok=True)

# CSV data paths
PATIENTS_CSV = TRIAGE_DIR / "final_synthetic_triage_data.csv"
HOSPITALS_CSV = BASE_DIR / "hospitals.csv"
SUPPLIERS_CSV = BASE_DIR / "supplier.csv"

# ML model paths
TRIAGE_MODEL_PATH = TRIAGE_DIR / "triage_priority_model.h5"
TRIAGE_ENCODERS_PATH = TRIAGE_DIR / "label_encoders.pkl"
TRIAGE_SCALER_PATH = TRIAGE_DIR / "scaler.pkl"
PNEUMONIA_MODEL_PATH = DIAGNOSIS_DIR / "pneumonia_detection_cnn_lstm_model.h5"

# Disease data paths
DISEASE_SYMPTOMS_CSV = DIAGNOSIS_DIR / "DiseaseAndSymptoms.csv"
DISEASE_PRECAUTION_CSV = DIAGNOSIS_DIR / "Disease precaution.csv"


def load_keras_model_compat(path: str):
    """
    Load a Keras .h5 model, falling back to a compatibility patch for models
    saved with an older Keras version where InputLayer configs used the now-removed
    'batch_shape' kwarg (raises "Unrecognized keyword arguments: ['batch_shape']"
    on current TF/Keras). In that case, rewrite the embedded model config to use
    'batch_input_shape' instead, rebuild the architecture from JSON, and load the
    saved weights back onto it.
    """
    import tensorflow as tf

    try:
        return tf.keras.models.load_model(path, compile=False)
    except TypeError as e:
        if "batch_shape" not in str(e):
            raise
        import h5py

        with h5py.File(path, "r") as f:
            model_config = f.attrs.get("model_config")
            if model_config is None:
                raise
            if isinstance(model_config, bytes):
                model_config = model_config.decode("utf-8")
            config = json.loads(model_config)

        def patch_batch_shape(node):
            if isinstance(node, dict):
                if node.get("class_name") == "InputLayer":
                    inner = node.get("config", {})
                    if "batch_shape" in inner:
                        inner["batch_input_shape"] = inner.pop("batch_shape")
                for v in node.values():
                    patch_batch_shape(v)
            elif isinstance(node, list):
                for v in node:
                    patch_batch_shape(v)

        patch_batch_shape(config)
        model = tf.keras.models.model_from_json(json.dumps(config))
        model.load_weights(path)
        return model


# ============================================================
# MODULE 1: TRIAGE PREDICTION
# ============================================================

class TriageModule:
    """ML-based triage priority prediction using TensorFlow model."""

    def __init__(self):
        self.model = None
        self.label_encoders = None
        self.scaler = None
        self.testing_mode = True
        self.model_status = "not_initialized"
        self.priority_mapping = {0: "Immediate", 1: "Delayed", 2: "Urgent"}

        self.categorical_fields = [
            "Gender", "Pupil Dilation", "Pupil Reactivity", "Eye Movement",
            "Consciousness Level", "Speech Coherence", "Skin Condition",
            "Known Allergies", "Medication History", "Symptoms",
            "Initial Diagnosis", "Arrival Mode",
        ]
        self.numerical_fields = [
            "Age", "Heart Rate", "Systolic BP", "Diastolic BP",
            "Oxygen Saturation", "Respiratory Rate", "Body Temperature",
            "Glasgow Coma Scale", "Blood Sugar Level", "Pain Level",
        ]
        self.required_fields = self.categorical_fields + self.numerical_fields

        self._load_models()

    def _load_models(self):
        try:
            import pickle
            import tensorflow as tf

            if TRIAGE_MODEL_PATH.exists() and TRIAGE_ENCODERS_PATH.exists() and TRIAGE_SCALER_PATH.exists():
                self.model = load_keras_model_compat(str(TRIAGE_MODEL_PATH))
                with open(TRIAGE_ENCODERS_PATH, "rb") as f:
                    self.label_encoders = pickle.load(f)
                with open(TRIAGE_SCALER_PATH, "rb") as f:
                    self.scaler = pickle.load(f)

                if "Triage Priority" in self.label_encoders:
                    self.priority_mapping = {
                        i: p for i, p in enumerate(self.label_encoders["Triage Priority"].classes_)
                    }
                self.testing_mode = False
                self.model_status = "loaded"
                print("✅ Triage ML model loaded successfully")
            else:
                self.model_status = "model_files_missing"
                print("⚠️ Triage model files not found — running in testing mode")
        except Exception as e:
            self.model_status = f"load_failed: {type(e).__name__} (see server logs for details)"
            print(f"⚠️ Triage model load failed: {e} — running in testing mode")

    def predict(self, patient_data: dict) -> dict:
        if self.testing_mode:
            priority = random.choice(["Immediate", "Urgent", "Delayed"])
            confidence = round(random.uniform(70, 99), 1)
            return {
                "priority": priority,
                "confidence": confidence,
                "probabilities": {"Immediate": 33.3, "Urgent": 33.3, "Delayed": 33.4},
                "testing_mode": True,
                "model_status": self.model_status,
            }

        try:
            df = pd.DataFrame([patient_data])

            # Convert numerical values
            for field in self.numerical_fields:
                if field in df.columns:
                    df[field] = pd.to_numeric(df[field], errors="coerce")

            # Encode categoricals
            for col in self.categorical_fields:
                if col in df.columns and col in self.label_encoders:
                    try:
                        df[col] = self.label_encoders[col].transform(df[col])
                    except Exception:
                        df[col] = 0

            # Scale numerics
            numeric_cols = df.select_dtypes(include=[np.number]).columns
            if not numeric_cols.empty:
                try:
                    df[numeric_cols] = self.scaler.transform(df[numeric_cols])
                except Exception:
                    pass

            # Drop non-feature columns
            for col in ["Triage Priority", "Time of Arrival"]:
                if col in df.columns:
                    df = df.drop(columns=[col])

            # Pad or trim to model input shape
            model_features = self.model.input_shape[1]
            if len(df.columns) > model_features:
                df = df.iloc[:, :model_features]
            elif len(df.columns) < model_features:
                for i in range(model_features - len(df.columns)):
                    df[f"dummy_{i}"] = 0

            prediction = self.model.predict(df)
            predicted_class = int(np.argmax(prediction, axis=1)[0])
            confidence = float(np.max(prediction)) * 100

            return {
                "priority": self.priority_mapping.get(predicted_class, "Unknown"),
                "confidence": round(confidence, 1),
                "probabilities": {
                    self.priority_mapping.get(i, f"Class_{i}"): round(float(prediction[0][i]) * 100, 1)
                    for i in range(len(prediction[0]))
                },
                "testing_mode": False,
                "model_status": self.model_status,
            }
        except Exception as e:
            print(f"Triage prediction error: {e}")
            traceback.print_exc()
            raise HTTPException(status_code=500, detail=f"Prediction failed: {str(e)}")

    def get_fallback_response(self, patient_data: dict, prediction: dict) -> str:
        priority = prediction["priority"]
        confidence = prediction["confidence"]
        age = patient_data.get("Age", "Unknown")
        gender = patient_data.get("Gender", "Unknown")
        symptoms = patient_data.get("Symptoms", "Unknown")

        if priority == "Immediate":
            return (
                f"TRIAGE: IMMEDIATE ({confidence}% confidence)\n"
                f"Patient: {age}yo {gender} | Symptoms: {symptoms}\n"
                f"→ Transfer to emergency area immediately. Notify trauma team. "
                f"Prepare IV access, labs, continuous monitoring."
            )
        elif priority == "Urgent":
            return (
                f"TRIAGE: URGENT ({confidence}% confidence)\n"
                f"Patient: {age}yo {gender} | Symptoms: {symptoms}\n"
                f"→ Monitored bed, vitals q15min. Physician evaluation within 15min. "
                f"Establish IV access. Pain management as appropriate."
            )
        else:
            return (
                f"TRIAGE: DELAYED ({confidence}% confidence)\n"
                f"Patient: {age}yo {gender} | Symptoms: {symptoms}\n"
                f"→ Waiting area, reassess q30-60min. Comfort measures. "
                f"Instruct patient to notify staff if symptoms worsen."
            )


# ============================================================
# MODULE 2: RESOURCE ALLOCATION
# ============================================================

def _numpy_safe(obj):
    """Convert numpy types to native Python for JSON serialization."""
    if isinstance(obj, (np.integer,)):
        return int(obj)
    if isinstance(obj, (np.floating,)):
        return float(obj)
    if isinstance(obj, (np.bool_,)):
        return bool(obj)
    if isinstance(obj, np.ndarray):
        return obj.tolist()
    if hasattr(obj, 'to_dict'):  # pandas DataFrame/Series
        return obj.to_dict()
    return str(obj)

class ResourceModule:
    """Patient-to-hospital resource allocation optimizer using PuLP."""

    def allocate(self) -> dict:
        try:
            # Add the parent dir to import resource_alloc
            sys.path.insert(0, str(BASE_DIR))
            from resource_alloc import HealthcareResourceAllocator

            if not PATIENTS_CSV.exists() or not HOSPITALS_CSV.exists() or not SUPPLIERS_CSV.exists():
                raise HTTPException(
                    status_code=404,
                    detail="CSV data files not found (patients, hospitals, or suppliers)",
                )

            allocator = HealthcareResourceAllocator(
                str(PATIENTS_CSV), str(HOSPITALS_CSV), str(SUPPLIERS_CSV)
            )
            results = allocator.run_full_allocation(update_csv=False, save_json=False)

            # Convert pandas DataFrame to JSON-safe dicts
            alloc_records = json.loads(results["patient_allocation"].to_json(orient="records"))

            raw = {
                "status": "success",
                "patient_allocation": alloc_records,
                "reports": results["reports"],
                "patients_json": results["patients_json"],
            }

            # Deep-convert ALL numpy types to native Python (reports/patients_json contain numpy too)
            return json.loads(json.dumps(raw, default=_numpy_safe))
        except HTTPException:
            raise
        except Exception as e:
            print(f"Resource allocation error: {e}")
            traceback.print_exc()
            raise HTTPException(status_code=500, detail=str(e))

    def get_hospitals(self) -> list:
        if not HOSPITALS_CSV.exists():
            raise HTTPException(status_code=404, detail="hospitals.csv not found")
        df = pd.read_csv(str(HOSPITALS_CSV))
        return json.loads(df.to_json(orient="records"))

    def get_suppliers(self) -> list:
        if not SUPPLIERS_CSV.exists():
            raise HTTPException(status_code=404, detail="supplier.csv not found")
        df = pd.read_csv(str(SUPPLIERS_CSV))
        return json.loads(df.to_json(orient="records"))


# ============================================================
# MODULE 3: DIAGNOSIS (Image + Symptoms)
# ============================================================

class DiagnosisModule:
    """Medical image analysis and symptom-based diagnosis."""

    def __init__(self):
        self.testing_mode = True
        self.model_status = "not_initialized"
        self.brain_model = None
        self.chest_model = None
        self.brain_classes = ["glioma", "meningioma", "no tumor", "pituitary"]
        self.chest_classes = ["NORMAL", "PNEUMONIA"]
        self.embedding_model = None
        self.faiss_index = None
        self.disease_list = []

        self._load_image_models()
        self._load_symptom_models()

    def _load_image_models(self):
        try:
            import tensorflow as tf

            if PNEUMONIA_MODEL_PATH.exists():
                self.chest_model = load_keras_model_compat(str(PNEUMONIA_MODEL_PATH))
                print("✅ Pneumonia detection model loaded")
                self.testing_mode = False
                self.model_status = "loaded"
            else:
                self.model_status = "model_files_missing"
                print("⚠️ Pneumonia model not found — image analysis in testing mode")
        except Exception as e:
            self.model_status = f"load_failed: {type(e).__name__} (see server logs for details)"
            print(f"⚠️ Image model load failed: {e}")

        # Brain tumor model requires PyTorch — load if available
        brain_model_path = DIAGNOSIS_DIR / "brain_tumor.pth"
        if brain_model_path.exists():
            try:
                import torch
                self.brain_model = torch.load(str(brain_model_path), map_location="cpu")
                self.brain_model.eval()
                print("✅ Brain tumor model loaded")
            except Exception as e:
                print(f"⚠️ Brain tumor model load failed: {e}")

    def _load_symptom_models(self):
        try:
            from sentence_transformers import SentenceTransformer
            import faiss

            if DISEASE_SYMPTOMS_CSV.exists():
                df = pd.read_csv(str(DISEASE_SYMPTOMS_CSV))
                unique_diseases = df["Disease"].unique()
                self.disease_list = []

                for disease_name in unique_diseases:
                    rows = df[df["Disease"] == disease_name]
                    symptom_cols = [c for c in df.columns if c.startswith("Symptom")]
                    symptoms = []
                    for _, row in rows.iterrows():
                        for col in symptom_cols:
                            if pd.notna(row[col]) and row[col]:
                                symptoms.append(str(row[col]))
                    self.disease_list.append((disease_name, ", ".join(symptoms)))

                self.embedding_model = SentenceTransformer("all-MiniLM-L6-v2")
                symptom_texts = [d[1] for d in self.disease_list]
                embeddings = self.embedding_model.encode(symptom_texts, convert_to_numpy=True)
                self.faiss_index = faiss.IndexFlatL2(embeddings.shape[1])
                self.faiss_index.add(embeddings.astype(np.float32))
                print(f"✅ Symptom diagnosis loaded ({len(self.disease_list)} diseases)")
            else:
                print("⚠️ Disease symptom CSV not found — symptom diagnosis unavailable")
        except Exception as e:
            print(f"⚠️ Symptom model load failed: {e}")

    def analyze_image(self, image_path: str, image_type: str) -> dict:
        """Analyze a medical image (brain MRI or chest X-ray)."""
        model_available = (
            (image_type == "brain" and self.brain_model is not None)
            or (image_type == "chest" and self.chest_model is not None)
        )

        if self.testing_mode or not model_available:
            classes = self.brain_classes if image_type == "brain" else self.chest_classes
            prediction = random.choice(classes)
            confidence = round(random.uniform(70, 99), 2)
            return {
                "prediction": prediction,
                "confidence": confidence,
                "testing_mode": True,
                "model_status": self.model_status,
                "analysis": self._generate_template_analysis(prediction, confidence, image_type),
            }

        try:
            from PIL import Image

            if image_type == "brain" and self.brain_model is not None:
                import torch
                import torchvision.transforms as transforms

                image = Image.open(image_path).convert("RGB")
                transform = transforms.Compose([
                    transforms.Resize((224, 224)),
                    transforms.ToTensor(),
                    transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225]),
                ])
                tensor = transform(image).unsqueeze(0)
                with torch.no_grad():
                    outputs = self.brain_model(tensor)
                    _, predicted = torch.max(outputs, 1)
                    prediction = self.brain_classes[predicted.item()]
                    confidence = float(torch.softmax(outputs, dim=1)[0][predicted.item()].item()) * 100
            elif image_type == "chest" and self.chest_model is not None:
                image = Image.open(image_path).convert("L").resize((150, 150))
                arr = np.array(image) / 255.0
                arr = np.expand_dims(np.expand_dims(arr, axis=-1), axis=0)
                pred = self.chest_model.predict(arr)
                predicted_class = int(pred[0][0] > 0.5)
                confidence = float(pred[0][0] if predicted_class == 1 else 1 - pred[0][0]) * 100
                prediction = self.chest_classes[predicted_class]
            else:
                classes = self.brain_classes if image_type == "brain" else self.chest_classes
                prediction = random.choice(classes)
                confidence = round(random.uniform(70, 99), 2)

            return {
                "prediction": prediction,
                "confidence": round(confidence, 2),
                "testing_mode": False,
                "model_status": self.model_status,
                "analysis": self._generate_template_analysis(prediction, confidence, image_type),
            }
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Image analysis failed: {str(e)}")

    def diagnose_symptoms(self, symptoms: str) -> dict:
        """Find matching diseases based on symptoms using FAISS similarity search."""
        if self.faiss_index is None or not self.disease_list:
            raise HTTPException(status_code=503, detail="Symptom diagnosis not available")

        input_embedding = self.embedding_model.encode([symptoms], convert_to_numpy=True)
        distances, indices = self.faiss_index.search(input_embedding.astype(np.float32), k=3)

        suggestions = []
        precaution_df = None
        if DISEASE_PRECAUTION_CSV.exists():
            precaution_df = pd.read_csv(str(DISEASE_PRECAUTION_CSV))

        for i in range(len(indices[0])):
            if indices[0][i] < len(self.disease_list) and distances[0][i] < 1.5:
                name, symptom_text = self.disease_list[indices[0][i]]
                precautions = []
                if precaution_df is not None:
                    row = precaution_df[precaution_df["Disease"] == name]
                    if not row.empty:
                        for j in range(1, 5):
                            col = f"Precaution_{j}"
                            if col in row.columns and pd.notna(row.iloc[0][col]):
                                precautions.append(row.iloc[0][col])

                suggestions.append({
                    "disease": name,
                    "confidence": round(float(1 - distances[0][i] / 2), 3),
                    "matched_symptoms": symptom_text[:200],
                    "precautions": precautions,
                })

        return {"input_symptoms": symptoms, "suggestions": suggestions}

    def _generate_template_analysis(self, prediction: str, confidence: float, image_type: str) -> str:
        if prediction.lower() in ("no tumor", "normal"):
            return (
                f"Scan Type: {image_type.upper()} | Result: {prediction} ({confidence:.1f}% confidence)\n"
                f"No significant abnormalities detected. Continue routine check-ups."
            )
        return (
            f"Scan Type: {image_type.upper()} | Result: {prediction} ({confidence:.1f}% confidence)\n"
            f"Findings consistent with {prediction}. Specialist consultation recommended within 7-10 days."
        )


# ============================================================
# MODULE 4: LLM ENGINE (OpenRouter + Llama 3.1)
# ============================================================

class LLMEngine:
    """LLM-powered reasoning engine using OpenRouter API.
    Supports model fallback chain: primary → fallback.
    """

    def __init__(self):
        self.api_key = os.getenv("OPENROUTER_API_KEY", "")
        self.primary_model = os.getenv("LLM_MODEL", "meta-llama/llama-3.1-70b-instruct")
        self.fallback_model = os.getenv("LLM_FALLBACK_MODEL", "meta-llama/llama-3.1-8b-instruct")
        self.api_url = "https://openrouter.ai/api/v1/chat/completions"
        self.available = bool(self.api_key and self.api_key != "your_openrouter_api_key_here")

        if self.available:
            print(f"✅ LLM Engine ready (primary: {self.primary_model})")
        else:
            print("⚠️ LLM Engine unavailable — set OPENROUTER_API_KEY in .env")

    def _call_api(self, messages: list, model: str = None, max_tokens: int = 1000) -> str:
        """Make a single API call to OpenRouter."""
        model = model or self.primary_model
        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
            "HTTP-Referer": "http://localhost:5173",
            "X-Title": "Clairva AI Healthcare",
        }
        payload = {
            "model": model,
            "messages": messages,
            "max_tokens": max_tokens,
            "temperature": 0.7,
        }
        response = http_requests.post(self.api_url, headers=headers, json=payload, timeout=30)
        response.raise_for_status()
        return response.json()["choices"][0]["message"]["content"]

    def ask(self, system_prompt: str, user_prompt: str, max_tokens: int = 1000) -> str:
        """Send a prompt with automatic fallback to secondary model."""
        if not self.available:
            return "[LLM unavailable — set OPENROUTER_API_KEY in backend/.env]"

        messages = [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ]

        # Try primary model, fallback on failure
        try:
            return self._call_api(messages, self.primary_model, max_tokens)
        except Exception as e:
            print(f"⚠️ Primary LLM failed ({self.primary_model}): {e}")
            try:
                return self._call_api(messages, self.fallback_model, max_tokens)
            except Exception as e2:
                print(f"⚠️ Fallback LLM also failed ({self.fallback_model}): {e2}")
                return f"[LLM error: {str(e2)}]"

    def explain_triage(self, patient_data: dict, prediction: dict) -> str:
        """Generate AI explanation for a triage prediction."""
        system = (
            "You are a senior emergency medicine physician AI assistant. "
            "Provide clear, clinical triage explanations. Be concise but thorough. "
            "Structure your response with: Assessment, Clinical Reasoning, "
            "Recommended Actions, and Red Flags to Watch."
        )
        prompt = f"""Patient presented to emergency department:

- Age: {patient_data.get('Age', 'Unknown')}
- Gender: {patient_data.get('Gender', 'Unknown')}
- Heart Rate: {patient_data.get('Heart Rate', 'N/A')} bpm
- Blood Pressure: {patient_data.get('Systolic BP', 'N/A')}/{patient_data.get('Diastolic BP', 'N/A')} mmHg
- O2 Saturation: {patient_data.get('Oxygen Saturation', 'N/A')}%
- Respiratory Rate: {patient_data.get('Respiratory Rate', 'N/A')}
- Temperature: {patient_data.get('Body Temperature', 'N/A')}°C
- GCS: {patient_data.get('Glasgow Coma Scale', 'N/A')}
- Pain Level: {patient_data.get('Pain Level', 'N/A')}/10
- Symptoms: {patient_data.get('Symptoms', 'Not specified')}
- Consciousness: {patient_data.get('Consciousness Level', 'N/A')}
- Arrival Mode: {patient_data.get('Arrival Mode', 'N/A')}

ML Model Triage Result: {prediction.get('priority', 'Unknown')} (confidence: {prediction.get('confidence', 0)}%)
Probabilities: {json.dumps(prediction.get('probabilities', {}))}

Explain the triage classification, clinical reasoning, and recommended immediate actions."""
        return self.ask(system, prompt, max_tokens=800)

    def summarize_patient(self, patient_data: dict) -> str:
        """Generate AI patient case summary."""
        system = (
            "You are a medical AI assistant creating concise patient case summaries. "
            "Format: Brief Overview, Key Findings, Risk Assessment, Differential Diagnoses, "
            "Immediate Recommendations. Be clinical and precise."
        )
        prompt = f"""Create a clinical case summary for this patient:

{json.dumps(patient_data, indent=2, default=str)}

Provide a structured case summary suitable for physician handoff."""
        return self.ask(system, prompt, max_tokens=600)

    def recommend_treatment(self, patient_data: dict, diagnosis: str = "") -> str:
        """Generate AI treatment recommendations (guidelines only, not prescriptions)."""
        system = (
            "You are a clinical decision support AI. Provide evidence-based treatment "
            "GUIDELINES and recommended diagnostic tests. Never prescribe specific medications "
            "or dosages — only suggest categories and testing protocols. "
            "Always include: Recommended Tests, Monitoring Plan, Specialist Referrals, "
            "and General Care Guidelines."
        )
        diag_text = f"\nCurrent Diagnosis/Condition: {diagnosis}" if diagnosis else ""
        prompt = f"""Patient clinical data:
- Age: {patient_data.get('Age', 'Unknown')}
- Gender: {patient_data.get('Gender', 'Unknown')}
- Symptoms: {patient_data.get('Symptoms', 'Not specified')}
- Vitals: HR {patient_data.get('Heart Rate', 'N/A')}, BP {patient_data.get('Systolic BP', 'N/A')}/{patient_data.get('Diastolic BP', 'N/A')}, SpO2 {patient_data.get('Oxygen Saturation', 'N/A')}%
- GCS: {patient_data.get('Glasgow Coma Scale', 'N/A')}
- Pain: {patient_data.get('Pain Level', 'N/A')}/10
- Medical History: {patient_data.get('Medication History', 'None')}
- Allergies: {patient_data.get('Known Allergies', 'None')}{diag_text}

Provide clinical guidelines, recommended tests, and monitoring plan."""
        return self.ask(system, prompt, max_tokens=800)

    def chat(self, message: str, context: dict = None) -> str:
        """General medical AI assistant chat."""
        system = (
            "You are Clairva AI, a medical assistant for healthcare professionals. "
            "You help interpret triage results, explain medical conditions, suggest "
            "diagnostic approaches, and answer clinical questions. "
            "Always remind that AI suggestions require physician confirmation. "
            "Be helpful, precise, and clinically relevant."
        )
        context_text = ""
        if context:
            context_text = f"\n\nCurrent context data:\n{json.dumps(context, indent=2, default=str)}"

        prompt = f"{message}{context_text}"
        return self.ask(system, prompt, max_tokens=1000)


# ============================================================
# Initialize Modules
# ============================================================

print("\n🚀 Initializing Clairva AI Healthcare API modules...")
triage_module = TriageModule()
resource_module = ResourceModule()
diagnosis_module = DiagnosisModule()
llm_engine = LLMEngine()
print("✅ All modules initialized\n")


# ============================================================
# API Endpoints — Triage
# ============================================================

class TriageRequest(BaseModel):
    Age: str
    Gender: str
    Heart_Rate: str = ""
    Systolic_BP: str = ""
    Diastolic_BP: str = ""
    Oxygen_Saturation: str = ""
    Respiratory_Rate: str = ""
    Body_Temperature: str = ""
    Pupil_Dilation: str = "Normal"
    Pupil_Reactivity: str = "Reactive"
    Eye_Movement: str = "Normal"
    Consciousness_Level: str = "Alert"
    Glasgow_Coma_Scale: str = "15"
    Speech_Coherence: str = "Coherent"
    Blood_Sugar_Level: str = ""
    Skin_Condition: str = "Normal"
    Pain_Level: str = "0"
    Known_Allergies: str = "None"
    Medication_History: str = "None"
    Symptoms: str = ""
    Initial_Diagnosis: str = "General Observation"
    Arrival_Mode: str = "Walk-in"


@app.post("/api/triage/predict")
async def predict_triage(req: TriageRequest):
    """Predict triage priority for a patient based on vitals and symptoms."""
    # Convert underscores back to spaces for the ML model
    patient_data = {}
    for key, value in req.dict().items():
        clean_key = key.replace("_", " ")
        patient_data[clean_key] = value

    prediction = triage_module.predict(patient_data)
    response_text = triage_module.get_fallback_response(patient_data, prediction)

    return {
        "status": "success",
        "prediction": prediction,
        "response": response_text,
    }


@app.get("/api/triage/fields")
async def get_triage_fields():
    """Return required fields and valid values for triage prediction."""
    valid_values = {
        "Gender": ["Male", "Female"],
        "Pupil Dilation": ["Unequal", "Constricted", "Dilated", "Normal"],
        "Pupil Reactivity": ["Reactive", "Non-Reactive", "Sluggish"],
        "Eye Movement": ["Normal", "Uncoordinated", "Fixed", "Nystagmus"],
        "Consciousness Level": ["Confused", "Alert", "Unconscious"],
        "Speech Coherence": ["Incomprehensible", "Coherent", "Slurred", "Mute"],
        "Skin Condition": ["Pale", "Cyanotic", "Normal"],
        "Known Allergies": ["Shellfish", "Latex", "Peanuts", "None", "Multiple Allergies", "Pollen", "Penicillin"],
        "Medication History": ["Antibiotics", "Steroids", "Anti-Seizure", "Insulin", "Blood Thinners", "None", "Painkillers"],
        "Arrival Mode": ["Walk-in", "Ambulance", "Referred"],
    }
    return {
        "required_fields": triage_module.required_fields,
        "categorical_fields": triage_module.categorical_fields,
        "numerical_fields": triage_module.numerical_fields,
        "valid_values": valid_values,
    }


# ============================================================
# API Endpoints — Resource Allocation
# ============================================================

@app.post("/api/resource/allocate")
async def allocate_resources():
    """Run the patient-to-hospital resource allocation optimizer."""
    result = resource_module.allocate()
    return result


@app.get("/api/resource/hospitals")
async def get_hospitals():
    """Get list of hospitals and their current capacity."""
    return {"status": "success", "hospitals": resource_module.get_hospitals()}


@app.get("/api/resource/suppliers")
async def get_suppliers():
    """Get list of suppliers and available resources."""
    return {"status": "success", "suppliers": resource_module.get_suppliers()}


# ============================================================
# API Endpoints — Diagnosis
# ============================================================

@app.post("/api/diagnosis/analyze")
async def analyze_image(
    image_file: UploadFile = File(...),
    image_type: str = Form(...),
):
    """Analyze a medical image (brain MRI or chest X-ray)."""
    if image_type not in ("brain", "chest"):
        raise HTTPException(status_code=400, detail="image_type must be 'brain' or 'chest'")

    # Save uploaded file
    file_id = str(uuid.uuid4())
    ext = os.path.splitext(image_file.filename)[1] or ".png"
    save_path = UPLOADS_DIR / f"{file_id}{ext}"

    with open(save_path, "wb") as f:
        content = await image_file.read()
        f.write(content)

    result = diagnosis_module.analyze_image(str(save_path), image_type)

    # Cleanup
    try:
        os.remove(save_path)
    except Exception:
        pass

    return {"status": "success", **result}


@app.post("/api/diagnosis/symptoms")
async def diagnose_symptoms(symptoms: str = Form(...)):
    """Find matching diseases based on symptom description."""
    result = diagnosis_module.diagnose_symptoms(symptoms)
    return {"status": "success", **result}


# ============================================================
# API Endpoints — LLM Intelligence
# ============================================================

class TriageExplainRequest(BaseModel):
    Age: str
    Gender: str
    Heart_Rate: str = ""
    Systolic_BP: str = ""
    Diastolic_BP: str = ""
    Oxygen_Saturation: str = ""
    Respiratory_Rate: str = ""
    Body_Temperature: str = ""
    Glasgow_Coma_Scale: str = "15"
    Pain_Level: str = "0"
    Symptoms: str = ""
    Consciousness_Level: str = "Alert"
    Arrival_Mode: str = "Walk-in"
    Known_Allergies: str = "None"
    Medication_History: str = "None"


@app.post("/api/triage/explain")
async def explain_triage(req: TriageExplainRequest):
    """Get AI-powered explanation for triage classification with clinical reasoning."""
    # Build patient data with clean keys
    patient_data = {}
    for key, value in req.dict().items():
        clean_key = key.replace("_", " ")
        patient_data[clean_key] = value

    # First get ML prediction
    prediction = triage_module.predict(patient_data)

    # Then get LLM explanation
    explanation = llm_engine.explain_triage(patient_data, prediction)

    return {
        "status": "success",
        "prediction": prediction,
        "ai_explanation": explanation,
        "llm_available": llm_engine.available,
    }


class ChatRequest(BaseModel):
    message: str
    context: Optional[Dict[str, Any]] = None


@app.post("/api/assistant/chat")
async def assistant_chat(req: ChatRequest):
    """General-purpose medical AI assistant chat. Combines triage, diagnosis, and hospital data."""
    # Build context from available system data
    system_context = req.context or {}

    # Enrich with hospital data if relevant
    if any(word in req.message.lower() for word in ["hospital", "capacity", "bed", "resource"]):
        try:
            system_context["hospitals"] = resource_module.get_hospitals()
        except Exception:
            pass

    response = llm_engine.chat(req.message, system_context)

    return {
        "status": "success",
        "response": response,
        "llm_available": llm_engine.available,
    }


class PatientSummaryRequest(BaseModel):
    Age: str
    Gender: str
    Symptoms: str = ""
    Heart_Rate: str = ""
    Systolic_BP: str = ""
    Diastolic_BP: str = ""
    Oxygen_Saturation: str = ""
    Body_Temperature: str = ""
    Glasgow_Coma_Scale: str = "15"
    Pain_Level: str = "0"
    Known_Allergies: str = "None"
    Medication_History: str = "None"
    Initial_Diagnosis: str = ""
    Arrival_Mode: str = "Walk-in"


@app.post("/api/patient/summarize")
async def summarize_patient(req: PatientSummaryRequest):
    """Generate AI patient case summary for physician handoff."""
    patient_data = {}
    for key, value in req.dict().items():
        clean_key = key.replace("_", " ")
        patient_data[clean_key] = value

    summary = llm_engine.summarize_patient(patient_data)

    return {
        "status": "success",
        "summary": summary,
        "llm_available": llm_engine.available,
    }


class TreatmentRequest(BaseModel):
    Age: str
    Gender: str
    Symptoms: str = ""
    Heart_Rate: str = ""
    Systolic_BP: str = ""
    Diastolic_BP: str = ""
    Oxygen_Saturation: str = ""
    Glasgow_Coma_Scale: str = "15"
    Pain_Level: str = "0"
    Known_Allergies: str = "None"
    Medication_History: str = "None"
    diagnosis: str = ""


@app.post("/api/diagnosis/recommend")
async def recommend_treatment(req: TreatmentRequest):
    """AI-powered treatment guideline recommendations (tests, monitoring, referrals)."""
    patient_data = {}
    for key, value in req.dict().items():
        if key == "diagnosis":
            continue
        clean_key = key.replace("_", " ")
        patient_data[clean_key] = value

    recommendations = llm_engine.recommend_treatment(patient_data, req.diagnosis)

    return {
        "status": "success",
        "recommendations": recommendations,
        "llm_available": llm_engine.available,
    }

# ============================================================
# MODULE 5: MEDICAL REPORT ANALYSIS 
# ============================================================

from fastapi import File, UploadFile, Form
import tempfile

@app.post("/api/diagnosis/full_analysis")
async def analyze_full_case(
    image_file: Optional[UploadFile] = File(None),
    report_file: Optional[UploadFile] = File(None),
    image_type: Optional[str] = Form(None),
    previous_records: Optional[str] = Form(None)
):
    try:
        sys.path.insert(0, str(BASE_DIR))
        from Diagnosis.medical_analysis_agent import MedicalAnalysisAgent
        
        agent = MedicalAnalysisAgent(api_key=os.getenv("OPENROUTER_API_KEY"))
        
        if os.getenv("OPENROUTER_API_KEY"):
            import openai
            openai.api_base = "https://openrouter.ai/api/v1"
            openai.api_key = os.getenv("OPENROUTER_API_KEY")
        
        image_path = None
        report_path = None
        
        if image_file:
            _, ext = os.path.splitext(image_file.filename)
            with tempfile.NamedTemporaryFile(delete=False, suffix=ext) as tf:
                tf.write(await image_file.read())
                image_path = tf.name
                
        if report_file:
            _, ext = os.path.splitext(report_file.filename)
            with tempfile.NamedTemporaryFile(delete=False, suffix=ext) as tf:
                tf.write(await report_file.read())
                report_path = tf.name
                
        result = agent.process_case(
            image_path=image_path,
            report_path=report_path,
            previous_records=previous_records or "No previous records provided.",
            image_type=image_type
        )
        
        if image_path and os.path.exists(image_path): os.remove(image_path)
        if report_path and os.path.exists(report_path): os.remove(report_path)
        
        if result.get("status") == "failed":
            raise HTTPException(status_code=500, detail=result.get("error", "Analysis failed"))
            
        return result
    except HTTPException:
        raise
    except Exception as e:
        print(f"Medical analysis error: {e}")
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))


# ============================================================
# Health Check
# ============================================================

@app.get("/api/health")
async def health_check():
    return {
        "status": "ok",
        "modules": {
            "triage": {"loaded": not triage_module.testing_mode, "testing_mode": triage_module.testing_mode},
            "resource_allocation": {"csv_available": HOSPITALS_CSV.exists()},
            "diagnosis": {
                "image_models": not diagnosis_module.testing_mode,
                "symptom_search": diagnosis_module.faiss_index is not None,
                "diseases_loaded": len(diagnosis_module.disease_list),
            },
            "llm_engine": {
                "available": llm_engine.available,
                "primary_model": llm_engine.primary_model,
                "fallback_model": llm_engine.fallback_model,
            },
        },
        "timestamp": datetime.now().isoformat(),
    }


# ============================================================
# Run
# ============================================================

if __name__ == "__main__":
    import uvicorn

    port = int(os.getenv("FASTAPI_PORT", "8001"))
    print(f"\n🏥 Starting Clairva AI Healthcare FastAPI on port {port}...")
    uvicorn.run(app, host="0.0.0.0", port=port)

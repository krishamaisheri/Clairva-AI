# MODULE 4: MEDICAL REPORT ANALYSIS
# ============================================================

from pydantic import BaseModel
from typing import Optional
from fastapi import File, UploadFile, Form

class MedicalAnalysisRequest(BaseModel):
    prediction: Optional[str] = None
    confidence: Optional[float] = None
    report_text: Optional[str] = None
    previous_records: Optional[str] = None
    image_type: Optional[str] = None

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
        
        # We need an API key to run GPT. If LLM engine isn't available, fallback happens.
        agent = MedicalAnalysisAgent(api_key=os.getenv("OPENROUTER_API_KEY"))
        
        # Override openai.ChatCompletion if using OpenRouter
        if os.getenv("OPENROUTER_API_KEY"):
            import openai
            openai.api_base = "https://openrouter.ai/api/v1"
            openai.api_key = os.getenv("OPENROUTER_API_KEY")
        
        image_path = None
        report_path = None
        
        # Create temp files
        import tempfile
        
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
        
        # Cleanup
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

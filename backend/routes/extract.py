from fastapi import APIRouter, UploadFile, File, HTTPException
from typing import Dict, Any
from backend.services.gemini_service import extract_invoice_data

router = APIRouter()

@router.post("/extract")
async def extract_invoice(file: UploadFile = File(...)):
    """
    Endpoint to receive an invoice image and extract its data.
    """
    # Validate file type
    allowed_types = ["image/jpeg", "image/png", "image/jpg"]
    if file.content_type not in allowed_types:
        raise HTTPException(status_code=400, detail="Invalid file type. Only JPG, JPEG, and PNG are allowed.")
    
    try:
        # Read the file bytes
        image_bytes = await file.read()
        
        # Call the Gemini service
        extracted_data = await extract_invoice_data(image_bytes, file.content_type)
        
        return {
            "success": True,
            "data": extracted_data
        }
        
    except ValueError as ve:
        raise HTTPException(status_code=500, detail=str(ve))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Processing error: {str(e)}")

import os
import json
import google.generativeai as genai
from typing import Dict, Any

# Configure Gemini API
genai.configure(api_key=os.getenv("GEMINI_API_KEY"))

# Use the Gemini 2.5 Flash model
model = genai.GenerativeModel('gemini-2.5-flash')

SYSTEM_PROMPT = """You are an invoice extraction AI.

Analyze the invoice image carefully.

Extract:
- Invoice Number
- Invoice Date
- Vendor Name
- Customer Name
- Currency
- Subtotal
- Tax Amount
- Total Amount

Return ONLY valid JSON in the following format:
{
  "invoice_number":"",
  "invoice_date":"",
  "vendor_name":"",
  "customer_name":"",
  "currency":"",
  "subtotal":"",
  "tax_amount":"",
  "total_amount":""
}

No explanations.
No markdown.
No extra text."""

async def extract_invoice_data(image_bytes: bytes, mime_type: str) -> Dict[str, Any]:
    """
    Calls the Gemini Vision API to extract invoice data from the image.
    """
    try:
        # Prepare the image part for the API
        image_part = {
            "mime_type": mime_type,
            "data": image_bytes
        }
        
        # Send request to Gemini
        response = model.generate_content(
            [SYSTEM_PROMPT, image_part],
            # Optional: Add GenerationConfig to force JSON if needed, though prompt is usually enough
            # generation_config=genai.types.GenerationConfig(response_mime_type="application/json")
        )
        
        text_response = response.text.strip()
        
        # Clean up any potential markdown formatting from the response
        if text_response.startswith("```json"):
            text_response = text_response[7:]
        if text_response.startswith("```"):
            text_response = text_response[3:]
        if text_response.endswith("```"):
            text_response = text_response[:-3]
            
        text_response = text_response.strip()
        
        return json.loads(text_response)
        
    except json.JSONDecodeError as e:
        raise ValueError(f"Failed to parse Gemini response as JSON: {text_response}") from e
    except Exception as e:
        raise RuntimeError(f"Gemini API error: {str(e)}") from e

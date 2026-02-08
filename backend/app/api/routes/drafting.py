from fastapi import APIRouter, HTTPException, Depends
from typing import Any

from app.services.drafting.service import drafting_service
from app.services.drafting.models import DraftingRequest, DraftingResponse

router = APIRouter()

from app.services.validation_client import ValidationClient

@router.post("/generate", response_model=DraftingResponse)
async def generate_draft(request: DraftingRequest) -> Any:
    """
    Generate a legal petition draft based on user story.
    
    Flow:
    1. Validate Input (Guardrails)
    2. Extract Facts (LLM)
    3. Map Legal Sections (LLM)
    4. Verify Statutes & Fetch Grounded Judgments (Vector DB)
    5. Apply Rules & Templates (Deterministic)
    """
    try:
        # 1. Guardrails Input Validation
        validation = await ValidationClient.validate_input(
            text=request.user_story,
            check_injection=True,
            check_gibberish=True, 
            redact_pii=True
        )
        
        if not validation.passed:
            error_msg = ValidationClient.get_readable_error(validation)
            raise HTTPException(status_code=400, detail=error_msg)
            
        # Use sanitized story
        request.user_story = validation.validated_text
        
        return await drafting_service.generate_draft(request)
    except HTTPException:
        raise
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Internal Server Error: {str(e)}")

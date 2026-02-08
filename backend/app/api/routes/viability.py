from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any

from app.services.viability_service import viability_service, PredictionResult

router = APIRouter()

class ViabilityRequest(BaseModel):
    facts: str = Field(..., description="User's scenario description")
    user_role: str = Field(default="Petitioner", description="User's role (Petitioner/Respondent)")
    court_filter: Optional[str] = Field(default="All Courts", description="Filter by court name")

from app.services.validation_client import ValidationClient

@router.post("", response_model=PredictionResult)
async def predict_viability(request: ViabilityRequest):
    """
    Predict case viability based on facts and historical precedents.
    """
    try:
        # 1. Guardrails Input Validation
        validation = await ValidationClient.validate_input(
            text=request.facts,
            check_injection=True,
            check_gibberish=True, # Prevent spam
            redact_pii=True      # Privacy First
        )
        
        if not validation.passed:
            error_msg = ValidationClient.get_readable_error(validation)
            raise HTTPException(status_code=400, detail=error_msg)
            
        # Use sanitized text
        clean_facts = validation.validated_text
        
        # 2. Proceed with Core Logic
        result = await viability_service.predict_viability(
            raw_facts=clean_facts,
            user_role=request.user_role,
            court_filter=request.court_filter
        )
        return result
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

import httpx
import logging
import os
from typing import List, Dict, Any, Optional
from pydantic import BaseModel

logger = logging.getLogger(__name__)

GUARDRAILS_API_URL = os.getenv("GUARDRAILS_API_URL", "http://localhost:8001")

class ValidationResult(BaseModel):
    passed: bool
    validated_text: str
    errors: List[Dict[str, Any]] = []

class ValidationClient:
    """
    Client for the Guardrails Validation Service (running on port 8001).
    """

    @staticmethod
    async def validate_input(
        text: str, 
        check_injection: bool = True,
        check_gibberish: bool = True,
        redact_pii: bool = True
    ) -> ValidationResult:
        """
        Validates user input using configured guardrails.
        
        Args:
            text: The input text to validate.
            check_injection: Enable DetectPromptInjection (Security).
            check_gibberish: Enable UnusualPrompt (Quality).
            redact_pii: Enable DetectPII (Privacy).
            
        Returns:
            ValidationResult object containing status and cleaned text.
        """
        if not text or not text.strip():
            return ValidationResult(passed=True, validated_text=text)

        validators = []
        
        # 1. Security: Prompt Injection
        if check_injection:
            validators.append({"name": "detect_prompt_injection"})
            
        # 2. Quality: Gibberish/Unusual
        if check_gibberish:
            validators.append({"name": "unusual_prompt"})
            
        # 3. Privacy: PII Redaction
        if redact_pii:
            validators.append({
                "name": "detect_pii", 
                "mode": "redact", 
                "on_fail": "fix" 
            })

        payload = {
            "text": text,
            "validators": validators
        }

        try:
            async with httpx.AsyncClient(timeout=30.0) as client:
                response = await client.post(f"{GUARDRAILS_API_URL}/validate", json=payload)
                response.raise_for_status()
                data = response.json()
                
                validated_text = data.get("validated_text")
                if validated_text is None:
                    validated_text = text

                # Filter out PII errors (since we use 'fix' mode, we accept the redacted text)
                errors = [
                    e for e in data.get("errors", []) 
                    if "pii" not in e.get("validator", "").lower() and "pii" not in e.get("message", "").lower()
                ]
                
                # If the only errors were PII, we consider it passed (with redacted text)
                is_passed = data.get("passed", False) or (len(errors) == 0 and len(data.get("errors", [])) > 0)

                return ValidationResult(
                    passed=is_passed,
                    validated_text=validated_text,
                    errors=errors
                )
        except Exception as e:
            logger.error(f"Guardrails Validation Failed: {e}")
            # Fail Closed: If guardrails fail, do not proceed
            return ValidationResult(
                passed=False, 
                validated_text=text, 
                errors=[{"message": f"Validation Service Error: {str(e)}" }]
            )

    @staticmethod
    def get_readable_error(result: ValidationResult) -> str:
        """
        Converts internal validation errors to user-friendly messages.
        """
        if result.passed:
            return ""
            
        friendly_errors = []
        for error in result.errors:
            # Map based on validator name or message content
            msg = error.get("message", "").lower()
            validator = error.get("validator", "").lower()
            
            if "injection" in msg or "injection" in validator:
                friendly_errors.append("Security Alert: Your input was flagged as a potential Prompt Injection attempt.")
            elif "unusual" in msg or "unusual" in validator or "gibberish" in msg:
                friendly_errors.append("Quality Check: Your input appears to be gibberish or unrelated to legal contexts.")
            # PII Alert removed as per user request (it is silently redacted)
            else:
                friendly_errors.append(error.get("message", "Validation Failed"))
                
        return " | ".join(friendly_errors)

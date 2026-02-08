
import asyncio
import logging
import json
from typing import List
from langchain_core.messages import SystemMessage, HumanMessage
from langchain_openai import ChatOpenAI
from langchain_groq import ChatGroq

from app.core.config import settings
from app.services.drafting.models import SubstantiveGap, LegalIssue
from app.services.drafting.prompts import SUBSTANTIVE_ANALYSIS_PROMPT

logger = logging.getLogger(__name__)

class SubstantiveValidator:
    """
    Analyzes the legal "ingredients" of a case (e.g., Deception, Entrustment)
    and identifies missing elements that could weaken the petition.
    """
    
    def __init__(self):
        # Reuse existing LLM config logic
        provider = settings.LLM_PROVIDER.lower()
        if provider == "groq":
            self.llm = ChatGroq(
                api_key=settings.LLM_API_KEY,
                model=settings.LLM_MODEL,
                temperature=0.1
            )
        else:
             self.llm = ChatOpenAI(
                api_key=settings.LLM_API_KEY,
                model=settings.LLM_MODEL,
                temperature=0.1
            )

    async def analyze(self, user_story: str, issues: List[LegalIssue]) -> List[SubstantiveGap]:
        """Analysis logic using LLM"""
        try:
            # Prepare section summary
            sections_text = ", ".join([f"{i.act} {i.section}" for i in issues])
            
            prompt = SUBSTANTIVE_ANALYSIS_PROMPT.format(
                user_story=user_story,
                sections=sections_text
            )
            
            response = await asyncio.to_thread(
                self.llm.invoke,
                [
                    SystemMessage(content="You are a JSON-outputting Senior Legal Counsel."), 
                    HumanMessage(content=prompt)
                ]
            )
            
            logger.info(f"Raw Substantive Analysis Response: {response.content}")

            # Robust JSON extraction using Regex
            import re
            match = re.search(r'\[.*\]', response.content, re.DOTALL)
            
            if match:
                content = match.group(0)
            else:
                content = response.content.strip()
                
            data = json.loads(content)
            
            # Handle if LLM returns a dict instead of list
            if isinstance(data, dict):
                # Check for common wrapper keys
                for key in ["gaps", "issues", "analysis", "result", "list"]:
                    if key in data and isinstance(data[key], list):
                        data = data[key]
                        break
                else:
                    # If single object, wrap in list
                    data = [data]

            results = [SubstantiveGap(**item) for item in data]
            
            logger.info(f"Substantive Analysis found {len(results)} gaps.")
            return results
            
        except Exception:
            import traceback
            logger.error(f"Substantive Analysis Failed: {traceback.format_exc()}")
            return [] # Fail safe
            
substantive_validator = SubstantiveValidator()

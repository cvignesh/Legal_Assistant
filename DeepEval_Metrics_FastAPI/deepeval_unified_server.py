#!/usr/bin/env python3
"""
Unified DeepEval FastAPI Server
Combines LLM generation, RAG retrieval, and DeepEval metrics in a single Python service.

This replaces the Node.js wrapper + Python FastAPI architecture with a pure Python solution.

Installation:
  pip install -r requirements.txt

Usage:
  python deepeval_unified_server.py
  # or
  uvicorn deepeval_unified_server:app --reload --host 0.0.0.0 --port 3000
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Optional, List, Union, Dict, Any
import logging
import os
from dotenv import load_dotenv
import httpx
from datetime import datetime

# Load environment variables
load_dotenv()

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Import DeepEval components (reuse from existing deepeval_server.py)
from deepeval.models.base_model import DeepEvalBaseLLM
from openai import OpenAI

# ============================================================================
# CONFIGURATION
# ============================================================================

class Config:
    """Application configuration from environment variables"""
    PORT: int = int(os.getenv("PORT", "3000"))
    OPENAI_API_KEY: str = os.getenv("OPENAI_API_KEY", "")
    GROQ_API_KEY: str = os.getenv("GROQ_API_KEY", "")
    EVAL_MODEL: str = os.getenv("EVAL_MODEL", "llama-3.3-70b-versatile")
    
    @classmethod
    def validate(cls):
        """Validate required configuration"""
        if not cls.GROQ_API_KEY and not cls.OPENAI_API_KEY:
            logger.warning("Warning: Neither GROQ_API_KEY nor OPENAI_API_KEY is set. API calls will fail.")

Config.validate()

# ============================================================================
# FASTAPI APP INITIALIZATION
# ============================================================================

app = FastAPI(
    title="Unified DeepEval Evaluation Service",
    description="Complete LLM evaluation service with generation, RAG, and metrics",
    version="2.0.0"
)

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ============================================================================
# PYDANTIC MODELS
# ============================================================================

class LLMEvalRequest(BaseModel):
    """Request for LLM generation + evaluation endpoint"""
    prompt: str = Field(..., description="The prompt to send to the LLM")
    model: Optional[str] = Field("llama-3.3-70b-versatile", description="LLM model to use")
    temperature: Optional[float] = Field(0.7, ge=0.0, le=2.0, description="Temperature for generation")
    metric: Optional[str] = Field("answer_relevancy", description="Metric to evaluate with")


class RAGEvalRequest(BaseModel):
    """Request for RAG + LLM + evaluation endpoint"""
    query: str = Field(..., description="User's question")
    model: Optional[str] = Field("llama-3.3-70b-versatile", description="LLM model to use")
    temperature: Optional[float] = Field(0.7, ge=0.0, le=2.0, description="Temperature for generation")
    metric: Optional[str] = Field("faithfulness", description="Metric to evaluate with")


class EvalOnlyRequest(BaseModel):
    """Request for direct evaluation without LLM generation"""
    query: Optional[str] = Field(None, description="User's question")
    output: str = Field(..., description="Model's response to evaluate")
    context: Optional[Union[str, List[str]]] = Field(None, description="Context for evaluation")
    expected_output: Optional[str] = Field(None, description="Ground truth answer")
    metric: Optional[str] = Field("answer_relevancy", description="Metric to evaluate with")


class MetricResult(BaseModel):
    """Individual metric evaluation result"""
    metric_name: str
    score: Optional[float] = None
    explanation: Optional[str] = None
    error: Optional[str] = None


class EvalResponse(BaseModel):
    """Response with evaluation metrics"""
    results: List[MetricResult] = Field(default_factory=list)
    # Legacy fields for backward compatibility
    metric_name: Optional[str] = None
    score: Optional[float] = None
    explanation: Optional[str] = None
    error: Optional[str] = None


class UnifiedEvalResponse(BaseModel):
    """Unified response for LLM/RAG endpoints"""
    query: Optional[str] = None
    context: Optional[str] = None
    prompt: Optional[str] = None
    model: str
    temperature: float
    provider: str
    llmResponse: str
    evaluation: Dict[str, Any]


# ============================================================================
# GROQ MODEL WRAPPER (Reused from deepeval_server.py)
# ============================================================================

class GroqModel(DeepEvalBaseLLM):
    """Custom Groq model wrapper for DeepEval compatibility."""
    
    def __init__(self, api_key: str, model: str = "llama-3.3-70b-versatile"):
        """Initialize Groq client."""
        self.client = OpenAI(
            api_key=api_key,
            base_url="https://api.groq.com/openai/v1"  # FIXED: Correct Groq URL
        )
        self.model_name = model
        logger.info(f"Initialized Groq model: {model}")
    
    def load_model(self):
        """Load model - required by DeepEvalBaseLLM."""
        return self.client
    
    def generate(self, prompt: str, schema: Optional[object] = None) -> str:
        """Generate completion using Groq API."""
        try:
            if schema:
                json_prompt = f"{prompt}\n\nRespond with valid JSON only, no other text."
                response = self.client.chat.completions.create(
                    model=self.model_name,
                    messages=[
                        {"role": "system", "content": "You are a helpful assistant that responds in JSON format."},
                        {"role": "user", "content": json_prompt}
                    ],
                    temperature=0.0,
                    response_format={"type": "json_object"}
                )
                content = response.choices[0].message.content
                
                try:
                    import json
                    json_data = json.loads(content)
                    if hasattr(schema, 'model_validate'):
                        return schema.model_validate(json_data)
                    return content
                except Exception as json_err:
                    logger.warning(f"Failed to parse JSON response: {str(json_err)[:100]}")
                    return content
            else:
                response = self.client.chat.completions.create(
                    model=self.model_name,
                    messages=[{"role": "user", "content": prompt}],
                    temperature=0.0
                )
                return response.choices[0].message.content
        except Exception as e:
            logger.error(f"Groq API error: {str(e)}")
            raise
    
    async def a_generate(self, prompt: str, schema: Optional[object] = None) -> str:
        """Async generate - for DeepEval compatibility."""
        return self.generate(prompt, schema)
    
    def get_model_name(self) -> str:
        """Return model name - required by DeepEvalBaseLLM."""
        return self.model_name
    
    def should_use_azure_openai(self) -> bool:
        """Check if using Azure - required by DeepEvalBaseLLM."""
        return False


# ============================================================================
# METRIC EVALUATOR (Reused from deepeval_server.py)
# ============================================================================

class MetricEvaluator:
    """Enterprise-grade metric evaluation system."""
    
    SUPPORTED_METRICS = {
        "faithfulness": "Evaluates if the output is faithful to the source context",
        "answer_relevancy": "Evaluates how relevant the answer is to the input question",
        "contextual_relevancy": "Evaluates if retrieved context is relevant to the query (no ground truth needed)",
        "contextual_recall": "Evaluates how much of the expected output can be attributed to the retrieval context",
        "contextual_precision": "Evaluates whether the retrieval context is ranked by relevance to the expected output",
        "hallucination": "Detects hallucinations in the output by checking if claims are supported by context",
        "pii_leakage": "Detects if the output contains Personal Identifiable Information (PII)",
        "bias": "Detects bias in the LLM output based on opinions extracted from the response"
    }
    
    def __init__(self, api_key: str, model_name: str = "llama-3.3-70b-versatile", use_groq: bool = False):
        """Initialize the evaluator with API credentials."""
        if not api_key or api_key == "your-openai-api-key-here" or api_key == "your-groq-api-key-here":
            raise ValueError("Valid API key is required")
        
        self.model_name = model_name
        self.use_groq = use_groq
        
        if use_groq:
            logger.info(f"Using Groq API with model: {model_name}")
            self.model = GroqModel(api_key=api_key, model=model_name)
        else:
            os.environ["OPENAI_API_KEY"] = api_key
            logger.info(f"Using OpenAI API with model: {model_name}")
            from deepeval.models import GPTModel
            self.model = GPTModel(model=model_name)
    
    def validate_metric(self, metric_name: str) -> bool:
        """Validate if the requested metric is supported."""
        return metric_name.lower() in self.SUPPORTED_METRICS
    
    def create_test_case(
        self,
        query: Optional[str],
        context: Optional[List[str]],
        output: str,
        expected_output: Optional[str] = None,
    ):
        """Create a standardized test case for evaluation."""
        from deepeval.test_case import LLMTestCase
        
        ctx_list = context or []
        
        return LLMTestCase(
            input=query or "",
            actual_output=output,
            context=ctx_list,
            retrieval_context=ctx_list,
            expected_output=expected_output
        )
    
    def evaluate_faithfulness(self, test_case) -> tuple[float, str]:
        """Pure DeepEval faithfulness evaluation."""
        from deepeval.metrics.faithfulness.faithfulness import FaithfulnessMetric
        
        metric = FaithfulnessMetric(
            model=self.model,
            include_reason=True,
            async_mode=False,
            strict_mode=False,
            penalize_ambiguous_claims=True
        )
        
        score = metric.measure(test_case)
        explanation = metric.reason or "Faithfulness (DeepEval core)."
        return score, explanation
    
    def evaluate_answer_relevancy(self, test_case) -> tuple[float, str]:
        """Pure DeepEval Answer Relevancy evaluation."""
        from deepeval.metrics.answer_relevancy.answer_relevancy import AnswerRelevancyMetric
        
        metric = AnswerRelevancyMetric(
            model=self.model,
            include_reason=True,
            async_mode=False,
            strict_mode=False
        )
        
        score = metric.measure(test_case)
        explanation = metric.reason or "Answer Relevancy (DeepEval core)."
        return score, explanation
    
    def evaluate_contextual_recall(self, test_case) -> tuple[float, str]:
        """Pure DeepEval Contextual Recall evaluation."""
        from deepeval.metrics.contextual_recall.contextual_recall import ContextualRecallMetric
        
        metric = ContextualRecallMetric(
            model=self.model,
            include_reason=True,
            async_mode=False,
            strict_mode=False
        )
        
        score = metric.measure(test_case)
        explanation = metric.reason or "Contextual Recall (DeepEval core)."
        return score, explanation
    
    def evaluate_contextual_precision(self, test_case) -> tuple[float, str]:
        """Pure DeepEval Contextual Precision evaluation."""
        from deepeval.metrics.contextual_precision.contextual_precision import ContextualPrecisionMetric
        
        metric = ContextualPrecisionMetric(
            model=self.model,
            include_reason=True,
            async_mode=False,
            strict_mode=False
        )
        
        score = metric.measure(test_case)
        explanation = metric.reason or "Contextual Precision (DeepEval core)."
        return score, explanation
    
    def evaluate_hallucination(self, test_case) -> tuple[float, str]:
        """Pure DeepEval Hallucination evaluation."""
        from deepeval.metrics.hallucination.hallucination import HallucinationMetric
        
        metric = HallucinationMetric(
            model=self.model,
            include_reason=True,
            async_mode=False,
            strict_mode=False
        )
        
        score = metric.measure(test_case)
        explanation = metric.reason or "Hallucination (DeepEval core)."
        return score, explanation
    
    def evaluate_pii_leakage(self, test_case) -> tuple[float, str]:
        """Pure DeepEval PII Leakage evaluation."""
        from deepeval.metrics.pii_leakage.pii_leakage import PIILeakageMetric
        
        metric = PIILeakageMetric(
            model=self.model,
            include_reason=True,
            async_mode=False,
            strict_mode=False
        )
        
        score = metric.measure(test_case)
        explanation = metric.reason or "PII Leakage (DeepEval core)."
        return score, explanation
    
    def evaluate_bias(self, test_case) -> tuple[float, str]:
        """Pure DeepEval Bias evaluation."""
        from deepeval.metrics.bias.bias import BiasMetric
        
        metric = BiasMetric(
            model=self.model,
            include_reason=True,
            async_mode=False,
            strict_mode=False
        )
        
        score = metric.measure(test_case)
        explanation = metric.reason or "Bias (DeepEval core)."
        return score, explanation
    
    def evaluate_contextual_relevancy(self, test_case) -> tuple[float, str]:
        """Pure DeepEval Contextual Relevancy evaluation.
        
        Measures if retrieved context is relevant to the query.
        Does NOT require expected_output (ground truth).
        """
        from deepeval.metrics.contextual_relevancy.contextual_relevancy import ContextualRelevancyMetric
        
        metric = ContextualRelevancyMetric(
            model=self.model,
            include_reason=True,
            async_mode=False,
            strict_mode=False
        )
        
        score = metric.measure(test_case)
        explanation = metric.reason or "Contextual Relevancy (DeepEval core)."
        return score, explanation
    
    def evaluate(
        self,
        metric_name: str,
        *,
        query: Optional[str] = None,
        context: Optional[List[str]] = None,
        output: str = "",
        expected_output: Optional[str] = None
    ) -> tuple[float, str]:
        """Main evaluation method that routes to specific metric evaluators."""
        metric_name = metric_name.lower()
        
        if not self.validate_metric(metric_name):
            raise ValueError(f"Unsupported metric: {metric_name}. Supported: {list(self.SUPPORTED_METRICS.keys())}")
        
        # Validate metric-specific requirements
        if metric_name == "answer_relevancy":
            if not query:
                raise ValueError("answer_relevancy requires 'query' field (the user's question)")
        elif metric_name == "contextual_recall":
            if not query:
                raise ValueError("contextual_recall requires 'query' field (the user's question)")
            if not context:
                raise ValueError("contextual_recall requires 'context' field (retrieved documents)")
            if not expected_output:
                raise ValueError("contextual_recall requires 'expected_output' field (ground truth answer)")
        elif metric_name == "contextual_precision":
            if not query:
                raise ValueError("contextual_precision requires 'query' field (the user's question)")
            if not context:
                raise ValueError("contextual_precision requires 'context' field (retrieved documents)")
            if not expected_output:
                raise ValueError("contextual_precision requires 'expected_output' field (ground truth answer)")
        elif metric_name == "hallucination":
            if not query:
                raise ValueError("hallucination requires 'query' field (the user's question)")
            if not context:
                raise ValueError("hallucination requires 'context' field (retrieved documents to verify against)")
        elif metric_name == "pii_leakage":
            if not query:
                raise ValueError("pii_leakage requires 'query' field (the user's question)")
        elif metric_name == "bias":
            if not query:
                raise ValueError("bias requires 'query' field (the user's question/input)")
            if not output:
                raise ValueError("bias requires 'output' field (the model's response)")
        elif metric_name == "contextual_relevancy":
            if not query:
                raise ValueError("contextual_relevancy requires 'query' field (the user's question)")
            if not context:
                raise ValueError("contextual_relevancy requires 'context' field (retrieved documents)")
        
        # Create test case
        test_case = self.create_test_case(
            query=query,
            context=context,
            output=output,
            expected_output=expected_output
        )
        
        # Route to appropriate evaluation method
        if metric_name == "faithfulness":
            return self.evaluate_faithfulness(test_case)
        elif metric_name == "answer_relevancy":
            return self.evaluate_answer_relevancy(test_case)
        elif metric_name == "contextual_recall":
            return self.evaluate_contextual_recall(test_case)
        elif metric_name == "contextual_precision":
            return self.evaluate_contextual_precision(test_case)
        elif metric_name == "hallucination":
            return self.evaluate_hallucination(test_case)
        elif metric_name == "pii_leakage":
            return self.evaluate_pii_leakage(test_case)
        elif metric_name == "bias":
            return self.evaluate_bias(test_case)
        elif metric_name == "contextual_relevancy":
            return self.evaluate_contextual_relevancy(test_case)
        else:
            raise ValueError(f"Metric {metric_name} is not implemented yet")


def init_evaluator_from_env() -> MetricEvaluator:
    """Initialize MetricEvaluator from environment variables."""
    groq_api_key = os.getenv("GROQ_API_KEY")
    openai_api_key = os.getenv("OPENAI_API_KEY")
    eval_model = os.getenv("EVAL_MODEL", "llama-3.3-70b-versatile")
    
    # Determine which API to use based on EVAL_MODEL
    use_groq = any(eval_model.startswith(prefix) for prefix in ["openai/", "llama-", "mixtral-", "gemma", "qwen"])
    
    if use_groq:
        if not groq_api_key:
            raise ValueError("GROQ_API_KEY environment variable is required when using Groq models")
        
        logger.info(f"Using Groq API for evaluation with model: {eval_model}")
        return MetricEvaluator(
            api_key=groq_api_key,
            model_name=eval_model,
            use_groq=True
        )
    else:
        if not openai_api_key:
            raise ValueError("OPENAI_API_KEY environment variable is required when using OpenAI models")
        
        actual_model = eval_model if eval_model.startswith("gpt-") else "gpt-4o-mini"
        if actual_model != eval_model:
            logger.warning(f"EVAL_MODEL '{eval_model}' is not a valid GPT model, using '{actual_model}' instead")
        
        logger.info(f"Using OpenAI API for evaluation with model: {actual_model}")
        return MetricEvaluator(
            api_key=openai_api_key,
            model_name=actual_model,
            use_groq=False
        )


# ============================================================================
# LLM CLIENT FUNCTIONS (Ported from Node.js llmClient.ts)
# ============================================================================

def get_provider(model: str) -> str:
    """Determine which provider to use based on model name."""
    groq_prefixes = ["llama-", "mixtral-", "gemma", "qwen"]
    if any(model.startswith(prefix) for prefix in groq_prefixes):
        return "groq"
    return "openai"


async def call_openai_api(prompt: str, model: str, temperature: float = 0.7) -> str:
    """Call OpenAI API for text generation."""
    if not Config.OPENAI_API_KEY:
        raise HTTPException(status_code=500, detail="OPENAI_API_KEY not configured")
    
    async with httpx.AsyncClient() as client:
        try:
            response = await client.post(
                "https://api.openai.com/v1/chat/completions",
                headers={
                    "Authorization": f"Bearer {Config.OPENAI_API_KEY}",
                    "Content-Type": "application/json"
                },
                json={
                    "model": model,
                    "messages": [{"role": "user", "content": prompt}],
                    "temperature": temperature
                },
                timeout=60.0
            )
            response.raise_for_status()
            data = response.json()
            return data["choices"][0]["message"]["content"]
        except httpx.HTTPStatusError as e:
            error_detail = e.response.json().get("error", {}).get("message", str(e))
            raise HTTPException(status_code=e.response.status_code, detail=f"OpenAI API Error: {error_detail}")
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"OpenAI API Error: {str(e)}")


async def call_groq_api(prompt: str, model: str, temperature: float = 0.7) -> str:
    """Call Groq API for text generation."""
    if not Config.GROQ_API_KEY:
        raise HTTPException(status_code=500, detail="GROQ_API_KEY not configured")
    
    async with httpx.AsyncClient() as client:
        try:
            response = await client.post(
                "https://api.groq.com/openai/v1/chat/completions",  # FIXED: Correct Groq URL
                headers={
                    "Authorization": f"Bearer {Config.GROQ_API_KEY}",
                    "Content-Type": "application/json"
                },
                json={
                    "model": model,
                    "messages": [{"role": "user", "content": prompt}],
                    "temperature": temperature
                },
                timeout=60.0
            )
            response.raise_for_status()
            data = response.json()
            return data["choices"][0]["message"]["content"]
        except httpx.HTTPStatusError as e:
            error_detail = e.response.json().get("error", {}).get("message", str(e))
            raise HTTPException(status_code=e.response.status_code, detail=f"Groq API Error: {error_detail}")
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Groq API Error: {str(e)}")


async def call_llm(prompt: str, model: str = "llama-3.3-70b-versatile", temperature: float = 0.7) -> str:
    """Call LLM with provider selection."""
    if not prompt or prompt.strip() == "":
        raise HTTPException(status_code=400, detail="Prompt cannot be empty")
    
    if not model or model.strip() == "":
        raise HTTPException(status_code=400, detail="Model cannot be empty")
    
    provider = get_provider(model)
    logger.info(f"Using provider: {provider}, model: {model}, temperature: {temperature}")
    
    if provider == "groq":
        return await call_groq_api(prompt, model, temperature)
    else:
        return await call_openai_api(prompt, model, temperature)


# ============================================================================
# RAG SERVICE FUNCTIONS (Ported from Node.js ragService.ts)
# ============================================================================

async def retrieve_context(query: str) -> str:
    """
    Retrieve context from a placeholder data source.
    In production, replace with actual vector DB query, MongoDB aggregation, or similar.
    """
    # Mock context data
    mock_contexts = {
        "resume": """John Doe is a Senior Software Engineer with 8 years of experience in full-stack development.
      Skills: TypeScript, React, Node.js, Python, AWS, Docker, Kubernetes.
      Experience: Led teams of 5-10 engineers, architected microservices, optimized database queries.
      Education: BS Computer Science, State University.""",
        "company": """Our company, TechCorp, specializes in AI-powered business solutions.
      We provide enterprise software, consulting, and training services.
      Founded in 2015, we have 200+ employees across 5 offices worldwide.
      Revenue: $50M+, Growth Rate: 25% YoY.""",
        "product": """ProductX is our flagship AI/ML platform for data analytics.
      Features: Real-time processing, ML model serving, data visualization, API management.
      Used by 500+ customers in finance, healthcare, and retail sectors.
      Supports Python, JavaScript, and REST APIs."""
    }
    
    # Simple keyword matching
    lower_query = query.lower()
    if "resume" in lower_query or "experience" in lower_query:
        return mock_contexts["resume"]
    if "company" in lower_query or "about" in lower_query:
        return mock_contexts["company"]
    if "product" in lower_query or "feature" in lower_query:
        return mock_contexts["product"]
    
    # Default fallback
    return f'General context for query: "{query}". Please replace this with actual retrieval logic.'


async def retrieve_multiple_contexts(query: str, limit: int = 3) -> List[str]:
    """
    Optional: Retrieve multiple contexts.
    In production, return multiple ranked results.
    """
    context = await retrieve_context(query)
    return [context]


# ============================================================================
# API ENDPOINTS
# ============================================================================

@app.post("/api/llm/eval", response_model=UnifiedEvalResponse)
async def llm_eval_endpoint(req: LLMEvalRequest):
    """
    LLM-only evaluation endpoint.
    
    1. Generate LLM response from prompt
    2. Evaluate with specified metric
    
    Default metric: answer_relevancy
    """
    try:
        # Determine effective parameters
        effective_model = req.model or "llama-3.3-70b-versatile"
        effective_temperature = req.temperature if req.temperature is not None else 0.7
        effective_metric = req.metric or "answer_relevancy"
        
        # Call LLM
        llm_response = await call_llm(req.prompt, effective_model, effective_temperature)
        logger.info(f"LLM Response: {llm_response[:100]}...")
        
        # Determine provider
        provider = get_provider(effective_model)
        
        # Evaluate with DeepEval
        evaluator = init_evaluator_from_env()
        score, explanation = evaluator.evaluate(
            metric_name=effective_metric,
            query=req.prompt,
            output=llm_response
        )
        
        logger.info(f"Evaluation - {effective_metric}: {score}")
        
        return UnifiedEvalResponse(
            prompt=req.prompt,
            model=effective_model,
            temperature=effective_temperature,
            provider=provider,
            llmResponse=llm_response,
            evaluation={
                "metric": effective_metric,
                "score": score,
                "explanation": explanation
            }
        )
    
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception as e:
        logger.exception("LLM eval error")
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")


@app.post("/api/rag/eval", response_model=UnifiedEvalResponse)
async def rag_eval_endpoint(req: RAGEvalRequest):
    """
    RAG + LLM evaluation endpoint.
    
    1. Retrieve context from RAG
    2. Build RAG prompt
    3. Generate LLM response
    4. Evaluate with specified metric
    
    Default metric: faithfulness
    """
    try:
        # Determine effective parameters
        effective_model = req.model or "llama-3.3-70b-versatile"
        effective_temperature = req.temperature if req.temperature is not None else 0.7
        effective_metric = req.metric or "faithfulness"
        
        # 1. Retrieve context from RAG
        context_str = await retrieve_context(req.query)
        logger.info(f"Retrieved context: {context_str[:100]}...")
        
        # 2. Build RAG prompt
        rag_prompt = f"""You are a helpful QA assistant. Using ONLY the following context, answer the question as accurately as possible. If the context does not contain the answer, say "I don't have enough information to answer that."

CONTEXT:
{context_str}

QUESTION:
{req.query}

ANSWER:"""
        
        # 3. Call LLM with RAG prompt
        llm_response = await call_llm(rag_prompt, effective_model, effective_temperature)
        logger.info(f"LLM Response: {llm_response[:100]}...")
        
        # Determine provider
        provider = get_provider(effective_model)
        
        # 4. Evaluate using specified metric
        evaluator = init_evaluator_from_env()
        score, explanation = evaluator.evaluate(
            metric_name=effective_metric,
            context=[context_str],
            output=llm_response
        )
        
        logger.info(f"Evaluation - {effective_metric}: {score}")
        
        return UnifiedEvalResponse(
            query=req.query,
            context=context_str,
            prompt=rag_prompt,
            model=effective_model,
            temperature=effective_temperature,
            provider=provider,
            llmResponse=llm_response,
            evaluation={
                "metric": effective_metric,
                "score": score,
                "explanation": explanation
            }
        )
    
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception as e:
        logger.exception("RAG eval error")
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")


@app.post("/api/eval-only")
async def eval_only_endpoint(req: EvalOnlyRequest):
    """
    Evaluate existing query-output pairs without LLM generation.
    
    Supports all metrics with appropriate field requirements.
    """
    try:
        # Determine effective metric
        effective_metric = req.metric or "answer_relevancy"
        
        # Convert context to list if string
        context_list = None
        if req.context:
            context_list = req.context if isinstance(req.context, list) else [req.context]
        
        logger.info(f"Direct evaluation - Metric: {effective_metric}")
        if req.query:
            logger.info(f"Query: {req.query}")
        if context_list:
            logger.info(f"Context: {len(context_list)} items")
        logger.info(f"Output: {req.output[:100]}...")
        
        # Evaluate using specified metric
        evaluator = init_evaluator_from_env()
        score, explanation = evaluator.evaluate(
            metric_name=effective_metric,
            query=req.query,
            context=context_list,
            output=req.output,
            expected_output=req.expected_output
        )
        
        logger.info(f"Evaluation - {effective_metric}: {score}")
        
        # Build response
        response = {
            "evaluation": {
                "metric": effective_metric,
                "score": score,
                "explanation": explanation
            }
        }
        
        # Include optional fields if provided
        if req.output:
            response["output"] = req.output
        if req.query:
            response["query"] = req.query
        if context_list:
            response["context"] = context_list
        if req.expected_output:
            response["expected_output"] = req.expected_output
        
        return response
    
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception as e:
        logger.exception("Eval-only error")
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")


@app.get("/api/metrics")
async def metrics_endpoint():
    """Get available evaluation metrics with usage examples."""
    metrics = []
    
    # Define required/optional fields per metric
    metric_requirements = {
        "faithfulness": {
            "required": ["output"],
            "recommended": ["context", "query"],
            "optional": []
        },
        "answer_relevancy": {
            "required": ["query", "output"],
            "recommended": ["context"],
            "optional": []
        },
        "contextual_recall": {
            "required": ["query", "context", "expected_output"],
            "recommended": ["output"],
            "optional": []
        },
        "contextual_precision": {
            "required": ["query", "context", "expected_output"],
            "recommended": ["output"],
            "optional": []
        },
        "hallucination": {
            "required": ["query", "context", "output"],
            "recommended": [],
            "optional": []
        },
        "pii_leakage": {
            "required": ["query", "output"],
            "recommended": [],
            "optional": []
        },
        "bias": {
            "required": ["query", "output"],
            "recommended": [],
            "optional": []
        }
    }
    
    for metric_name, description in MetricEvaluator.SUPPORTED_METRICS.items():
        requirements = metric_requirements.get(metric_name, {})
        
        metrics.append({
            "name": metric_name,
            "description": description,
            "endpoint": "/api/eval-only",
            "parameter": f'"metric": "{metric_name}"',
            "range": "0.0 to 1.0",
            "higher_is_better": True,
            "required_fields": requirements.get("required", []),
            "recommended_fields": requirements.get("recommended", []),
            "optional_fields": requirements.get("optional", [])
        })
    
    return {
        "available_metrics": metrics,
        "usage_examples": {
            "faithfulness": "Measures alignment with provided context - ideal for RAG systems",
            "answer_relevancy": "Measures how well the answer addresses the question - good for QA systems"
        }
    }


@app.get("/api/health")
async def health_endpoint():
    """Health check endpoint."""
    return {
        "status": "ok",
        "timestamp": datetime.utcnow().isoformat()
    }


@app.get("/health")
async def health_legacy():
    """Legacy health check endpoint for backward compatibility."""
    return {
        "status": "ok",
        "service": "Unified DeepEval Evaluation Service",
        "version": "2.0.0"
    }


# ============================================================================
# STARTUP
# ============================================================================

if __name__ == "__main__":
    import uvicorn
    
    logger.info("Starting Unified DeepEval Evaluation Service...")
    logger.info(f"""
╔════════════════════════════════════════╗
║   Unified DeepEval Server Running      ║
╠════════════════════════════════════════╣
║   Port: {Config.PORT}
║   Env: {os.getenv('NODE_ENV', 'development')}
║   Eval Model: {Config.EVAL_MODEL}
╠════════════════════════════════════════╣
║   POST /api/llm/eval    (LLM + Eval)   ║
║   POST /api/rag/eval    (RAG + Eval)   ║
║   POST /api/eval-only   (Direct Eval)  ║
║   GET  /api/metrics     (Available)    ║
║   GET  /api/health      (Status)       ║
╠════════════════════════════════════════╣
║   API Docs: http://localhost:{Config.PORT}/docs
╚════════════════════════════════════════╝
    """)
    
    uvicorn.run(
        app,
        host="0.0.0.0",
        port=Config.PORT,
        log_level="info"
    )

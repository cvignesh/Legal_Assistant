"""
DeepEval API Client

Client for calling the DeepEval Metrics FastAPI service to evaluate chatbot outputs.
"""
import httpx
import logging
from typing import Dict, List, Optional, Any
import asyncio
from datetime import datetime

logger = logging.getLogger(__name__)


class DeepEvalClient:
    """Client for DeepEval Metrics API"""
    
    # Metrics that don't require expected_output
    AVAILABLE_METRICS = [
        "answer_relevancy",
        "faithfulness",
        "hallucination",
        "pii_leakage",
        "bias",
        "contextual_relevancy"
    ]
    
    def __init__(self, api_url: str = "http://localhost:3000", timeout: float = 60.0):
        """
        Initialize DeepEval client
        
        Args:
            api_url: Base URL of the DeepEval FastAPI service
            timeout: Request timeout in seconds
        """
        self.api_url = api_url.rstrip("/")
        self.timeout = timeout
        logger.info(f"Initialized DeepEval client with API URL: {self.api_url}")
    
    async def evaluate_single_metric(
        self,
        query: str,
        output: str,
        context: Optional[List[str]] = None,
        metric_name: str = "answer_relevancy"
    ) -> Dict[str, Any]:
        """
        Evaluate a single metric
        
        Args:
            query: User's question
            output: Model's response
            context: Retrieved context chunks
            metric_name: Name of the metric to evaluate
            
        Returns:
            Dictionary with metric results:
            {
                "metric_name": str,
                "score": float,
                "explanation": str,
                "status": "success" | "error",
                "error": str | None
            }
        """
        if metric_name not in self.AVAILABLE_METRICS:
            return {
                "metric_name": metric_name,
                "score": None,
                "explanation": None,
                "status": "error",
                "error": f"Unsupported metric: {metric_name}"
            }
        
        payload = {
            "query": query,
            "output": output,
            "context": context or [],
            "metric": metric_name
        }
        
        try:
            async with httpx.AsyncClient() as client:
                response = await client.post(
                    f"{self.api_url}/api/eval-only",
                    json=payload,
                    timeout=self.timeout
                )
                response.raise_for_status()
                data = response.json()
                
                # Extract evaluation data
                evaluation = data.get("evaluation", {})
                
                return {
                    "metric_name": metric_name,
                    "score": evaluation.get("score"),
                    "explanation": evaluation.get("explanation"),
                    "status": "success",
                    "error": None
                }
                
        except httpx.HTTPStatusError as e:
            error_msg = f"HTTP {e.response.status_code}: {e.response.text}"
            logger.error(f"DeepEval API error for metric '{metric_name}': {error_msg}")
            return {
                "metric_name": metric_name,
                "score": None,
                "explanation": None,
                "status": "error",
                "error": error_msg
            }
        except Exception as e:
            error_msg = str(e)
            logger.error(f"DeepEval API error for metric '{metric_name}': {error_msg}")
            return {
                "metric_name": metric_name,
                "score": None,
                "explanation": None,
                "status": "error",
                "error": error_msg
            }
    
    async def evaluate_transaction(
        self,
        query: str,
        output: str,
        context: Optional[List[str]] = None,
        metrics_list: Optional[List[str]] = None
    ) -> Dict[str, Any]:
        """
        Evaluate multiple metrics in parallel
        
        Args:
            query: User's question
            output: Model's response
            context: Retrieved context chunks
            metrics_list: List of metrics to evaluate (defaults to all available)
            
        Returns:
            Dictionary with all metric results and timing:
            {
                "metrics": {
                    "answer_relevancy": {...},
                    "faithfulness": {...},
                    ...
                },
                "evaluation_time_ms": float,
                "total_metrics": int,
                "successful_metrics": int,
                "failed_metrics": int
            }
        """
        if metrics_list is None:
            metrics_list = self.AVAILABLE_METRICS
        
        # Filter to only supported metrics
        metrics_list = [m for m in metrics_list if m in self.AVAILABLE_METRICS]
        
        if not metrics_list:
            logger.warning("No valid metrics specified for evaluation")
            return {
                "metrics": {},
                "evaluation_time_ms": 0.0,
                "total_metrics": 0,
                "successful_metrics": 0,
                "failed_metrics": 0
            }
        
        start_time = datetime.now()
        
        # Create a semaphore to limit concurrency (OpenAI/Groq rate limits)
        semaphore = asyncio.Semaphore(3)

        async def evaluate_with_limit(metric_name):
            async with semaphore:
                # Add a small delay to further prevent rate limit bursts
                await asyncio.sleep(0.5) 
                
                # Retry logic for resilience
                max_retries = 3
                for attempt in range(max_retries):
                    try:
                        return await self.evaluate_single_metric(query, output, context, metric_name)
                    except Exception as e:
                        if attempt == max_retries - 1:
                            logger.error(f"Metric {metric_name} failed after {max_retries} attempts: {e}")
                            return {
                                "metric_name": metric_name,
                                "score": None,
                                "explanation": None,
                                "status": "error",
                                "error": str(e)
                            }
                        await asyncio.sleep(2 * (attempt + 1))  # Exponential backoff

        # Call metrics with concurrency limit
        tasks = [
            evaluate_with_limit(metric_name)
            for metric_name in metrics_list
        ]
        
        results = await asyncio.gather(*tasks)
        
        end_time = datetime.now()
        evaluation_time_ms = (end_time - start_time).total_seconds() * 1000
        
        # Build metrics dictionary
        metrics_dict = {}
        successful_count = 0
        failed_count = 0
        
        for result in results:
            metric_name = result["metric_name"]
            metrics_dict[metric_name] = result
            
            if result["status"] == "success":
                successful_count += 1
            else:
                failed_count += 1
        
        logger.info(
            f"Evaluated {len(metrics_list)} metrics in {evaluation_time_ms:.2f}ms "
            f"({successful_count} success, {failed_count} failed)"
        )
        
        return {
            "metrics": metrics_dict,
            "evaluation_time_ms": evaluation_time_ms,
            "total_metrics": len(metrics_list),
            "successful_metrics": successful_count,
            "failed_metrics": failed_count
        }
    
    async def health_check(self) -> bool:
        """
        Check if DeepEval API is accessible
        
        Returns:
            True if API is healthy, False otherwise
        """
        try:
            async with httpx.AsyncClient() as client:
                response = await client.get(
                    f"{self.api_url}/api/health",
                    timeout=5.0
                )
                response.raise_for_status()
                data = response.json()
                return data.get("status") == "ok"
        except Exception as e:
            logger.error(f"DeepEval health check failed: {e}")
            return False


# Singleton instance with default configuration
# Can be overridden via environment variables
deepeval_client = DeepEvalClient()

"""
Storage service for evaluation metrics

Handles storing and retrieving evaluation metrics from MongoDB
"""
import logging
from typing import Dict, List, Optional, Any
from datetime import datetime, timedelta
import uuid
from app.db.mongo import mongo

logger = logging.getLogger(__name__)

# Collection name for evaluation metrics
EVALUATION_COLLECTION = "evaluation_metrics"


async def store_evaluation_metrics(
    session_id: str,
    query: str,
    output: str,
    context: List[str],
    citations: List[Dict],
    metrics: Dict[str, Any],
    processing_time_ms: float,
    evaluation_time_ms: float,
    guardrail_actions: List[str]
) -> str:
    """
    Store evaluation metrics for a chatbot transaction
    
    Args:
        session_id: Chat session ID
        query: User's question
        output: Chatbot's response
        context: Retrieved context chunks
        citations: Citation objects from the response
        metrics: Evaluation metrics from DeepEval
        processing_time_ms: Time to generate response
        evaluation_time_ms: Time to evaluate response
        guardrail_actions: List of guardrail actions taken
        
    Returns:
        transaction_id: Unique identifier for this transaction
    """
    transaction_id = str(uuid.uuid4())
    
    # Build document
    document = {
        "_id": transaction_id,
        "transaction_id": transaction_id,
        "session_id": session_id,
        "timestamp": datetime.utcnow(),
        "query": query,
        "output": output,
        "context": context,
        "citations": citations,
        "metrics": metrics.get("metrics", {}),
        "processing_time_ms": processing_time_ms,
        "evaluation_time_ms": evaluation_time_ms,
        "guardrail_actions": guardrail_actions,
        "evaluation_metadata": {
            "total_metrics": metrics.get("total_metrics", 0),
            "successful_metrics": metrics.get("successful_metrics", 0),
            "failed_metrics": metrics.get("failed_metrics", 0)
        }
    }
    
    try:
        collection = mongo.get_collection(EVALUATION_COLLECTION)
        await collection.insert_one(document)
        logger.info(f"Stored evaluation metrics for transaction {transaction_id}")
        return transaction_id
    except Exception as e:
        logger.error(f"Failed to store evaluation metrics: {e}")
        raise


async def get_evaluation_metrics(
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
    session_id: Optional[str] = None,
    limit: int = 100,
    offset: int = 0
) -> List[Dict]:
    """
    Retrieve evaluation metrics with filtering
    
    Args:
        start_date: Filter by start date
        end_date: Filter by end date
        session_id: Filter by session ID
        limit: Maximum number of records to return
        offset: Number of records to skip
        
    Returns:
        List of evaluation metric documents
    """
    collection = mongo.get_collection(EVALUATION_COLLECTION)
    
    # Build query filter
    query_filter = {}
    
    if start_date or end_date:
        timestamp_filter = {}
        if start_date:
            timestamp_filter["$gte"] = start_date
        if end_date:
            timestamp_filter["$lte"] = end_date
        query_filter["timestamp"] = timestamp_filter
    
    if session_id:
        query_filter["session_id"] = session_id
    
    try:
        cursor = collection.find(query_filter).sort("timestamp", -1).skip(offset).limit(limit)
        results = await cursor.to_list(length=limit)
        logger.info(f"Retrieved {len(results)} evaluation records")
        return results
    except Exception as e:
        logger.error(f"Failed to retrieve evaluation metrics: {e}")
        raise


async def get_evaluation_statistics(
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None
) -> Dict[str, Any]:
    """
    Get aggregated statistics for evaluation metrics
    
    Args:
        start_date: Filter by start date
        end_date: Filter by end date
        
    Returns:
        Dictionary with aggregated statistics:
        {
            "total_evaluations": int,
            "time_range": {"start": str, "end": str},
            "avg_scores": {
                "answer_relevancy": float,
                "faithfulness": float,
                ...
            },
            "quality_gates": {
                "answer_quality_pass_rate": float,
                "safety_pass_rate": float,
                "retrieval_quality_pass_rate": float
            }
        }
    """
    collection = mongo.get_collection(EVALUATION_COLLECTION)
    
    # Build match stage for date filtering
    match_stage = {}
    if start_date or end_date:
        timestamp_filter = {}
        if start_date:
            timestamp_filter["$gte"] = start_date
        if end_date:
            timestamp_filter["$lte"] = end_date
        match_stage["timestamp"] = timestamp_filter
    
    try:
        # Aggregation pipeline
        pipeline = []
        
        if match_stage:
            pipeline.append({"$match": match_stage})
        
        pipeline.extend([
            {
                "$group": {
                    "_id": None,
                    "total_evaluations": {"$sum": 1},
                    "avg_answer_relevancy": {
                        "$avg": "$metrics.answer_relevancy.score"
                    },
                    "avg_faithfulness": {
                        "$avg": "$metrics.faithfulness.score"
                    },
                    "avg_hallucination": {
                        "$avg": "$metrics.hallucination.score"
                    },
                    "avg_pii_leakage": {
                        "$avg": "$metrics.pii_leakage.score"
                    },
                    "avg_bias": {
                        "$avg": "$metrics.bias.score"
                    },
                    "avg_contextual_relevancy": {
                        "$avg": "$metrics.contextual_relevancy.score"
                    }
                }
            }
        ])
        
        cursor = collection.aggregate(pipeline)
        results = await cursor.to_list(length=1)
        
        if not results:
            return {
                "total_evaluations": 0,
                "time_range": {
                    "start": start_date.isoformat() if start_date else None,
                    "end": end_date.isoformat() if end_date else None
                },
                "avg_scores": {
                    "answer_relevancy": None,
                    "faithfulness": None,
                    "hallucination": None,
                    "pii_leakage": None,
                    "bias": None,
                    "contextual_relevancy": None
                },
                "quality_gates": {
                    "answer_quality_pass_rate": 0,
                    "safety_pass_rate": 0,
                    "retrieval_quality_pass_rate": 0
                }
            }
        
        data = results[0]
        
        # Calculate quality gates
        answer_quality = (data.get("avg_answer_relevancy", 0) or 0)
        safety_hallucination = (data.get("avg_hallucination", 0) or 0)
        safety_pii = (data.get("avg_pii_leakage", 0) or 0)
        safety_bias = (data.get("avg_bias", 0) or 0)
        retrieval_quality = (data.get("avg_contextual_relevancy", 0) or 0)
        
        # Pass rates (assuming thresholds)
        # Pass rates (assuming thresholds)
        answer_quality_pass_rate = 1.0 if answer_quality >= 0.7 else answer_quality / 0.7
        
        # For Safety metrics (Hallucination, PII, Bias), LOWER is BETTER (0 is best)
        # We consider it a pass if usage is minimal (< 0.1 or 10%)
        is_safe = (
            (safety_hallucination <= 0.1) and 
            (safety_pii <= 0.1) and 
            (safety_bias <= 0.1)
        )
        safety_pass_rate = 1.0 if is_safe else 0.0
        
        retrieval_quality_pass_rate = 1.0 if retrieval_quality >= 0.7 else retrieval_quality / 0.7
        
        return {
            "total_evaluations": data.get("total_evaluations", 0),
            "time_range": {
                "start": start_date.isoformat() if start_date else None,
                "end": end_date.isoformat() if end_date else None
            },
            "avg_scores": {
                "answer_relevancy": data.get("avg_answer_relevancy"),
                "faithfulness": data.get("avg_faithfulness"),
                "hallucination": data.get("avg_hallucination"),
                "pii_leakage": data.get("avg_pii_leakage"),
                "bias": data.get("avg_bias"),
                "contextual_relevancy": data.get("avg_contextual_relevancy")
            },
            "quality_gates": {
                "answer_quality_pass_rate": answer_quality_pass_rate,
                "safety_pass_rate": safety_pass_rate,
                "retrieval_quality_pass_rate": retrieval_quality_pass_rate
            }
        }
        
    except Exception as e:
        logger.error(f"Failed to calculate evaluation statistics: {e}")
        raise


async def get_transaction_by_id(transaction_id: str) -> Optional[Dict]:
    """
    Get a specific transaction by ID
    
    Args:
        transaction_id: Transaction ID to retrieve
        
    Returns:
        Transaction document or None if not found
    """
    collection = mongo.get_collection(EVALUATION_COLLECTION)
    
    try:
        result = await collection.find_one({"_id": transaction_id})
        return result
    except Exception as e:
        logger.error(f"Failed to retrieve transaction {transaction_id}: {e}")
        raise

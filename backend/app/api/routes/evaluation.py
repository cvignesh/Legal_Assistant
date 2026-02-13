"""
Evaluation API Routes

API endpoints for retrieving DeepEval evaluation metrics
"""
from fastapi import APIRouter, HTTPException, Query
from typing import Optional
from datetime import datetime, timedelta
from app.services.evaluation.storage import (
    get_evaluation_metrics,
    get_evaluation_statistics,
    get_transaction_by_id
)
import logging

logger = logging.getLogger(__name__)

router = APIRouter()


@router.get("/evaluation/metrics")
async def list_metrics(
    start_date: Optional[str] = Query(None, description="Start date (ISO format)"),
    end_date: Optional[str] = Query(None, description="End date (ISO format)"),
    session_id: Optional[str] = Query(None, description="Filter by session ID"),
    limit: int = Query(100, ge=1, le=1000, description="Maximum results"),
    offset: int = Query(0, ge=0, description="Results offset for pagination")
):
    """
    Get list of evaluation metrics with filtering
    
    Query Parameters:
    - start_date: Filter by start date (ISO format: 2026-02-01T00:00:00)
    - end_date: Filter by end date (ISO format: 2026-02-13T23:59:59)
    - session_id: Filter by chat session ID
    - limit: Maximum number of results (1-1000)
    - offset: Offset for pagination
    
    Returns:
    - List of evaluation metric records
    """
    try:
        # Parse dates if provided
        start_dt = None
        end_dt = None
        
        if start_date:
            try:
                start_dt = datetime.fromisoformat(start_date.replace('Z', '+00:00'))
            except ValueError as e:
                raise HTTPException(status_code=400, detail=f"Invalid start_date format: {e}")
        
        if end_date:
            try:
                end_dt = datetime.fromisoformat(end_date.replace('Z', '+00:00'))
            except ValueError as e:
                raise HTTPException(status_code=400, detail=f"Invalid end_date format: {e}")
        
        # Retrieve metrics
        results = await get_evaluation_metrics(
            start_date=start_dt,
            end_date=end_dt,
            session_id=session_id,
            limit=limit,
            offset=offset
        )
        
        return {
            "total": len(results),
            "limit": limit,
            "offset": offset,
            "data": results
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to retrieve evaluation metrics: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to retrieve metrics: {str(e)}")


@router.get("/evaluation/metrics/statistics")
async def get_statistics(
    start_date: Optional[str] = Query(None, description="Start date (ISO format)"),
    end_date: Optional[str] = Query(None, description="End date (ISO format)")
):
    """
    Get aggregated statistics for evaluation metrics
    
    Query Parameters:
    - start_date: Filter by start date
    - end_date: Filter by end date
    
    Returns:
    - Aggregated statistics including average scores and quality gates
    """
    try:
        # Parse dates if provided
        start_dt = None
        end_dt = None
        
        if start_date:
            try:
                start_dt = datetime.fromisoformat(start_date.replace('Z', '+00:00'))
            except ValueError as e:
                raise HTTPException(status_code=400, detail=f"Invalid start_date format: {e}")
        
        if end_date:
            try:
                end_dt = datetime.fromisoformat(end_date.replace('Z', '+00:00'))
            except ValueError as e:
                raise HTTPException(status_code=400, detail=f"Invalid end_date format: {e}")
        
        # Get statistics
        stats = await get_evaluation_statistics(
            start_date=start_dt,
            end_date=end_dt
        )
        
        return stats
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to retrieve evaluation statistics: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to retrieve statistics: {str(e)}")


@router.get("/evaluation/metrics/{transaction_id}")
async def get_transaction(transaction_id: str):
    """
    Get detailed evaluation for a specific transaction
    
    Path Parameters:
    - transaction_id: Unique transaction identifier
    
    Returns:
    - Detailed evaluation record
    """
    try:
        result = await get_transaction_by_id(transaction_id)
        
        if not result:
            raise HTTPException(status_code=404, detail=f"Transaction {transaction_id} not found")
        
        return result
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to retrieve transaction {transaction_id}: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to retrieve transaction: {str(e)}")


@router.get("/evaluation/health")
async def evaluation_health():
    """
    Health check for evaluation service
    
    Returns:
    - Status of evaluation service
    """
    return {
        "status": "ok",
        "service": "evaluation",
        "timestamp": datetime.utcnow().isoformat()
    }

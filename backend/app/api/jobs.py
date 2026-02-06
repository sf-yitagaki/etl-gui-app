"""Job API endpoints for scheduling and event-driven workflows."""
from fastapi import APIRouter, HTTPException
from typing import Optional

from app.models.schemas import (
    JobCreateRequest, JobUpdateRequest, JobInfo, 
    JobListResponse, JobDetailResponse, JobExecutionHistory
)
from app.services import job_service

router = APIRouter(prefix="/jobs", tags=["jobs"])


@router.get("", response_model=JobListResponse)
def list_jobs():
    """List all jobs."""
    try:
        jobs = job_service.list_jobs()
        return JobListResponse(jobs=jobs)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{job_id}", response_model=JobDetailResponse)
def get_job(job_id: str):
    """Get a job by ID with execution history."""
    try:
        job = job_service.get_job(job_id)
        if not job:
            raise HTTPException(status_code=404, detail="Job not found")
        
        history = job_service.get_job_history(job_id, limit=10)
        return JobDetailResponse(job=job, recent_executions=history)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("")
def create_job(request: JobCreateRequest):
    """Create a new job."""
    try:
        # Validate request
        if request.job_type == "scheduled" and not request.schedule:
            raise HTTPException(
                status_code=400, 
                detail="Schedule configuration is required for scheduled jobs"
            )
        if request.job_type == "triggered" and not request.trigger:
            raise HTTPException(
                status_code=400,
                detail="Trigger configuration is required for triggered jobs"
            )
        
        result = job_service.create_job(request)
        return result
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/{job_id}/resume")
def resume_job(job_id: str):
    """Resume (start) a suspended job."""
    try:
        result = job_service.resume_job(job_id)
        if not result["success"]:
            raise HTTPException(status_code=400, detail=result["message"])
        return result
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/{job_id}/suspend")
def suspend_job(job_id: str):
    """Suspend (stop) a running job."""
    try:
        result = job_service.suspend_job(job_id)
        if not result["success"]:
            raise HTTPException(status_code=400, detail=result["message"])
        return result
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/{job_id}/execute")
def execute_job(job_id: str):
    """Manually execute a job immediately."""
    try:
        result = job_service.execute_job(job_id)
        if not result["success"]:
            raise HTTPException(status_code=400, detail=result["message"])
        return result
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/{job_id}")
def delete_job(job_id: str):
    """Delete a job."""
    try:
        result = job_service.delete_job(job_id)
        if not result["success"]:
            raise HTTPException(status_code=404, detail=result["message"])
        return result
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{job_id}/history")
def get_job_history(job_id: str, limit: int = 20):
    """Get execution history for a job."""
    try:
        job = job_service.get_job(job_id)
        if not job:
            raise HTTPException(status_code=404, detail="Job not found")
        
        history = job_service.get_job_history(job_id, limit=limit)
        return {"job_id": job_id, "executions": history}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

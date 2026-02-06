"""Workflow API endpoints."""
from fastapi import APIRouter, HTTPException
from typing import Optional

from app.models.schemas import WorkflowSaveRequest, WorkflowNode, WorkflowEdge
from app.services import workflow_service

router = APIRouter(prefix="/workflows", tags=["workflows"])


@router.get("")
def list_workflows():
    """List all saved workflows."""
    try:
        workflows = workflow_service.list_workflows()
        return {"workflows": workflows}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{workflow_id}")
def get_workflow(workflow_id: str):
    """Get a workflow by ID."""
    try:
        workflow = workflow_service.get_workflow(workflow_id)
        if not workflow:
            raise HTTPException(status_code=404, detail="Workflow not found")
        return workflow
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("")
def save_workflow(request: WorkflowSaveRequest):
    """Save a new or existing workflow."""
    try:
        result = workflow_service.save_workflow(
            name=request.name,
            nodes=request.nodes,
            edges=request.edges,
            description=request.description,
            workflow_id=request.id,
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/{workflow_id}")
def delete_workflow(workflow_id: str):
    """Delete a workflow."""
    try:
        result = workflow_service.delete_workflow(workflow_id)
        if not result["success"]:
            raise HTTPException(status_code=404, detail=result["message"])
        return result
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

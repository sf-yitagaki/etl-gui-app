"""Execution API endpoints."""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional

from app.models.schemas import WorkflowNode, WorkflowEdge, WriteTableRequest
from app.services import workflow_executor

router = APIRouter(prefix="/execute", tags=["execute"])


class PreviewRequest(BaseModel):
    """Request model for node preview."""
    nodes: list[WorkflowNode]
    edges: list[WorkflowEdge]
    target_node_id: str
    limit: int = 100


class ExecuteOutputRequest(BaseModel):
    """Request model for executing output."""
    nodes: list[WorkflowNode]
    edges: list[WorkflowEdge]
    output_node_id: str
    database: str
    schema_name: str
    table: str
    mode: str = "CREATE"


class ValidateRequest(BaseModel):
    """Request model for workflow validation."""
    nodes: list[WorkflowNode]
    edges: list[WorkflowEdge]


@router.post("/preview")
def preview_node(request: PreviewRequest):
    """Preview the output of a specific node."""
    try:
        result = workflow_executor.execute_node_preview(
            nodes=request.nodes,
            edges=request.edges,
            target_node_id=request.target_node_id,
            limit=request.limit,
        )
        
        if not result["success"]:
            raise HTTPException(status_code=400, detail=result.get("error", "Preview failed"))
        
        return result
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/output")
def execute_output(request: ExecuteOutputRequest):
    """Execute workflow and write output to a table."""
    try:
        result = workflow_executor.execute_workflow_output(
            nodes=request.nodes,
            edges=request.edges,
            output_node_id=request.output_node_id,
            database=request.database,
            schema=request.schema_name,
            table=request.table,
            mode=request.mode,
        )
        
        if not result["success"]:
            raise HTTPException(status_code=400, detail=result.get("error", "Execution failed"))
        
        return result
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/validate")
def validate_workflow(request: ValidateRequest):
    """Validate a workflow structure."""
    try:
        result = workflow_executor.validate_workflow(
            nodes=request.nodes,
            edges=request.edges,
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

"""Workflow persistence service."""
import json
import uuid
from datetime import datetime
from typing import Optional

from app.core.database import execute_query, execute_write
from app.models.schemas import WorkflowNode, WorkflowEdge, Workflow, WorkflowListItem


def save_workflow(
    name: str,
    nodes: list[WorkflowNode],
    edges: list[WorkflowEdge],
    description: Optional[str] = None,
    workflow_id: Optional[str] = None,
) -> dict:
    """Save a workflow to the database."""
    
    if workflow_id:
        # Update existing workflow
        workflow_json = {
            "nodes": [n.model_dump() for n in nodes],
            "edges": [e.model_dump() for e in edges],
        }
        
        query = """
            UPDATE SPCS_GUI_APP.WORKFLOWS.SAVED_WORKFLOWS
            SET NAME = %s,
                DESCRIPTION = %s,
                WORKFLOW_JSON = PARSE_JSON(%s),
                UPDATED_AT = CURRENT_TIMESTAMP()
            WHERE ID = %s
        """
        execute_write(query, (name, description, json.dumps(workflow_json), workflow_id))
        
        return {
            "success": True,
            "id": workflow_id,
            "message": "Workflow updated successfully",
        }
    else:
        # Create new workflow
        new_id = str(uuid.uuid4())
        workflow_json = {
            "nodes": [n.model_dump() for n in nodes],
            "edges": [e.model_dump() for e in edges],
        }
        
        query = """
            INSERT INTO SPCS_GUI_APP.WORKFLOWS.SAVED_WORKFLOWS
            (ID, NAME, DESCRIPTION, WORKFLOW_JSON)
            VALUES (%s, %s, %s, PARSE_JSON(%s))
        """
        execute_write(query, (new_id, name, description, json.dumps(workflow_json)))
        
        return {
            "success": True,
            "id": new_id,
            "message": "Workflow created successfully",
        }


def get_workflow(workflow_id: str) -> Optional[dict]:
    """Get a workflow by ID."""
    query = """
        SELECT ID, NAME, DESCRIPTION, WORKFLOW_JSON, CREATED_AT, UPDATED_AT
        FROM SPCS_GUI_APP.WORKFLOWS.SAVED_WORKFLOWS
        WHERE ID = %s
    """
    results = execute_query(query, (workflow_id,))
    
    if not results:
        return None
    
    row = results[0]
    workflow_json = row["WORKFLOW_JSON"]
    
    # Parse workflow JSON if it's a string
    if isinstance(workflow_json, str):
        workflow_json = json.loads(workflow_json)
    
    return {
        "id": row["ID"],
        "name": row["NAME"],
        "description": row["DESCRIPTION"],
        "nodes": workflow_json.get("nodes", []),
        "edges": workflow_json.get("edges", []),
        "created_at": row["CREATED_AT"],
        "updated_at": row["UPDATED_AT"],
    }


def list_workflows() -> list[dict]:
    """List all saved workflows."""
    query = """
        SELECT ID, NAME, DESCRIPTION, CREATED_AT, UPDATED_AT
        FROM SPCS_GUI_APP.WORKFLOWS.SAVED_WORKFLOWS
        ORDER BY UPDATED_AT DESC
    """
    results = execute_query(query)
    
    return [
        {
            "id": row["ID"],
            "name": row["NAME"],
            "description": row["DESCRIPTION"],
            "created_at": row["CREATED_AT"],
            "updated_at": row["UPDATED_AT"],
        }
        for row in results
    ]


def delete_workflow(workflow_id: str) -> dict:
    """Delete a workflow."""
    query = """
        DELETE FROM SPCS_GUI_APP.WORKFLOWS.SAVED_WORKFLOWS
        WHERE ID = %s
    """
    rows_affected = execute_write(query, (workflow_id,))
    
    if rows_affected > 0:
        return {"success": True, "message": "Workflow deleted successfully"}
    else:
        return {"success": False, "message": "Workflow not found"}

"""Workflow execution service."""
from typing import Any
from app.core.database import execute_query, execute_write
from app.models.schemas import WorkflowNode, WorkflowEdge
from app.services.transform_engine import SQLGenerator


def execute_node_preview(
    nodes: list[WorkflowNode],
    edges: list[WorkflowEdge],
    target_node_id: str,
    limit: int = 100
) -> dict[str, Any]:
    """Execute workflow up to a target node and return preview."""
    generator = SQLGenerator(nodes, edges)
    
    try:
        base_sql = generator.generate_sql(target_node_id)
        preview_sql = f"SELECT * FROM ({base_sql}) AS result LIMIT {limit}"
        
        results = execute_query(preview_sql)
        columns = list(results[0].keys()) if results else []
        
        # Get total count
        count_sql = f"SELECT COUNT(*) as cnt FROM ({base_sql}) AS result"
        count_result = execute_query(count_sql)
        row_count = count_result[0]["CNT"] if count_result else 0
        
        return {
            "success": True,
            "columns": columns,
            "data": results,
            "row_count": row_count,
            "generated_sql": base_sql,
        }
    except Exception as e:
        return {
            "success": False,
            "columns": [],
            "data": [],
            "row_count": 0,
            "generated_sql": "",
            "error": str(e),
        }


def execute_workflow_output(
    nodes: list[WorkflowNode],
    edges: list[WorkflowEdge],
    output_node_id: str,
    database: str,
    schema: str,
    table: str,
    mode: str = "CREATE"
) -> dict[str, Any]:
    """Execute workflow and write output to a table."""
    generator = SQLGenerator(nodes, edges)
    
    try:
        sql = generator.generate_create_table_sql(
            output_node_id, database, schema, table, mode
        )
        
        execute_write(sql)
        
        # Get row count of result
        count_sql = f'SELECT COUNT(*) as cnt FROM "{database}"."{schema}"."{table}"'
        count_result = execute_query(count_sql)
        row_count = count_result[0]["CNT"] if count_result else 0
        
        return {
            "success": True,
            "message": f"Successfully wrote {row_count} rows to {database}.{schema}.{table}",
            "row_count": row_count,
            "generated_sql": sql,
        }
    except Exception as e:
        return {
            "success": False,
            "message": f"Failed to write data: {str(e)}",
            "row_count": 0,
            "generated_sql": "",
            "error": str(e),
        }


def validate_workflow(
    nodes: list[WorkflowNode],
    edges: list[WorkflowEdge]
) -> dict[str, Any]:
    """Validate a workflow structure."""
    errors = []
    warnings = []
    
    node_ids = {node.id for node in nodes}
    
    # Check for orphan edges
    for edge in edges:
        if edge.source not in node_ids:
            errors.append(f"Edge source '{edge.source}' not found in nodes")
        if edge.target not in node_ids:
            errors.append(f"Edge target '{edge.target}' not found in nodes")
    
    # Check for disconnected nodes (except input nodes)
    for node in nodes:
        if node.type != "input":
            has_incoming = any(e.target == node.id for e in edges)
            if not has_incoming:
                warnings.append(f"Node '{node.id}' ({node.type}) has no input connection")
    
    # Check for cycles (simple DFS)
    def has_cycle(node_id: str, visited: set, rec_stack: set) -> bool:
        visited.add(node_id)
        rec_stack.add(node_id)
        
        for edge in edges:
            if edge.source == node_id:
                if edge.target not in visited:
                    if has_cycle(edge.target, visited, rec_stack):
                        return True
                elif edge.target in rec_stack:
                    return True
        
        rec_stack.remove(node_id)
        return False
    
    visited: set = set()
    rec_stack: set = set()
    
    for node in nodes:
        if node.id not in visited:
            if has_cycle(node.id, visited, rec_stack):
                errors.append("Workflow contains a cycle")
                break
    
    # Validate node configurations
    for node in nodes:
        if node.type == "input":
            config = node.data.config
            if not all([config.get("database"), config.get("schema"), config.get("table")]):
                errors.append(f"Input node '{node.id}' missing required table configuration")
    
    return {
        "valid": len(errors) == 0,
        "errors": errors,
        "warnings": warnings,
    }

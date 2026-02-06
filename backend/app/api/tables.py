"""Table API endpoints."""
import logging
import traceback
from fastapi import APIRouter, HTTPException

from app.services import table_service

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/tables", tags=["tables"])


@router.get("/databases")
def list_databases():
    """List all accessible databases."""
    try:
        logger.info("Attempting to list databases...")
        databases = table_service.list_databases()
        logger.info(f"Successfully retrieved {len(databases)} databases")
        return {"databases": databases}
    except Exception as e:
        logger.error(f"Error listing databases: {str(e)}")
        logger.error(traceback.format_exc())
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/databases/{database}/schemas")
def list_schemas(database: str):
    """List all schemas in a database."""
    try:
        schemas = table_service.list_schemas(database)
        return {"schemas": schemas}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/databases/{database}/schemas/{schema}/tables")
def list_tables(database: str, schema: str):
    """List all tables in a schema."""
    try:
        tables = table_service.list_tables(database, schema)
        return {"tables": tables}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/databases/{database}/schemas/{schema}/tables/{table}/schema")
def get_table_schema(database: str, schema: str, table: str):
    """Get detailed schema for a table."""
    try:
        schema_info = table_service.get_table_schema(database, schema, table)
        return schema_info
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/databases/{database}/schemas/{schema}/tables/{table}/preview")
def preview_table(database: str, schema: str, table: str, limit: int = 100):
    """Preview table data."""
    try:
        preview = table_service.preview_table(database, schema, table, limit)
        return preview
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/databases/{database}/schemas/{schema}/tables/{table}/columns/{column}/stats")
def get_column_stats(database: str, schema: str, table: str, column: str):
    """Get statistics for a specific column."""
    try:
        stats = table_service.get_column_stats(database, schema, table, column)
        return stats
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

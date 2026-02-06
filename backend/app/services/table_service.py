"""Table service for Snowflake operations."""
import logging
from typing import Optional

from app.core.database import execute_query

logger = logging.getLogger(__name__)


def list_databases() -> list[dict]:
    """List all accessible databases."""
    query = "SHOW DATABASES"
    results = execute_query(query)
    logger.info(f"Raw database results: {results[:3] if results else 'empty'}")
    
    # Handle both uppercase and lowercase column names
    databases = []
    for r in results:
        name = r.get("name") or r.get("NAME")
        comment = r.get("comment", "") or r.get("COMMENT", "")
        if name:
            databases.append({"name": name, "comment": comment})
    
    return databases


def list_schemas(database: str) -> list[dict]:
    """List all schemas in a database."""
    query = f"SHOW SCHEMAS IN DATABASE {database}"
    results = execute_query(query)
    
    schemas = []
    for r in results:
        name = r.get("name") or r.get("NAME")
        comment = r.get("comment", "") or r.get("COMMENT", "")
        if name:
            schemas.append({"name": name, "comment": comment})
    
    return schemas


def list_tables(database: str, schema: str) -> list[dict]:
    """List all tables in a schema."""
    query = f"SHOW TABLES IN {database}.{schema}"
    results = execute_query(query)
    
    tables = []
    for r in results:
        name = r.get("name") or r.get("NAME")
        rows = r.get("rows", 0) or r.get("ROWS", 0)
        comment = r.get("comment", "") or r.get("COMMENT", "")
        if name:
            tables.append({
                "name": name,
                "database": database,
                "schema": schema,
                "rows": rows,
                "comment": comment,
            })
    
    return tables


def get_table_schema(database: str, schema: str, table: str) -> dict:
    """Get detailed table schema."""
    query = f"DESCRIBE TABLE {database}.{schema}.{table}"
    results = execute_query(query)
    
    columns = []
    for r in results:
        name = r.get("name") or r.get("NAME")
        data_type = r.get("type") or r.get("TYPE")
        nullable_val = r.get("null?") or r.get("NULL?")
        comment = r.get("comment", "") or r.get("COMMENT", "")
        if name:
            columns.append({
                "name": name,
                "data_type": data_type,
                "nullable": nullable_val == "Y",
                "comment": comment,
            })
    
    return {
        "database": database,
        "schema": schema,
        "table": table,
        "columns": columns,
    }


def preview_table(
    database: str, 
    schema: str, 
    table: str, 
    limit: int = 100
) -> dict:
    """Preview table data."""
    # Get total row count
    count_query = f"SELECT COUNT(*) as cnt FROM {database}.{schema}.{table}"
    count_result = execute_query(count_query)
    total_rows = count_result[0]["CNT"] if count_result else 0
    
    # Get preview data
    query = f"SELECT * FROM {database}.{schema}.{table} LIMIT {limit}"
    results = execute_query(query)
    
    columns = list(results[0].keys()) if results else []
    
    return {
        "columns": columns,
        "data": results,
        "total_rows": total_rows,
    }


def get_column_stats(database: str, schema: str, table: str, column: str) -> dict:
    """Get statistics for a specific column."""
    # Get column type first
    schema_info = get_table_schema(database, schema, table)
    col_info = next((c for c in schema_info["columns"] if c["name"] == column), None)
    
    if not col_info:
        return {"error": f"Column {column} not found"}
    
    col_type = col_info["data_type"].upper()
    
    stats = {
        "column": column,
        "data_type": col_type,
    }
    
    # Count distinct and null values
    query = f"""
        SELECT 
            COUNT(*) as total_count,
            COUNT(DISTINCT "{column}") as distinct_count,
            COUNT(*) - COUNT("{column}") as null_count
        FROM {database}.{schema}.{table}
    """
    result = execute_query(query)
    if result:
        stats.update({
            "total_count": result[0]["TOTAL_COUNT"],
            "distinct_count": result[0]["DISTINCT_COUNT"],
            "null_count": result[0]["NULL_COUNT"],
        })
    
    # Numeric stats
    if any(t in col_type for t in ["NUMBER", "INT", "FLOAT", "DECIMAL", "DOUBLE"]):
        num_query = f"""
            SELECT 
                MIN("{column}") as min_val,
                MAX("{column}") as max_val,
                AVG("{column}") as avg_val,
                STDDEV("{column}") as stddev_val
            FROM {database}.{schema}.{table}
        """
        num_result = execute_query(num_query)
        if num_result:
            stats.update({
                "min": num_result[0]["MIN_VAL"],
                "max": num_result[0]["MAX_VAL"],
                "avg": float(num_result[0]["AVG_VAL"]) if num_result[0]["AVG_VAL"] else None,
                "stddev": float(num_result[0]["STDDEV_VAL"]) if num_result[0]["STDDEV_VAL"] else None,
            })
    
    # Top values for categorical columns
    if "VARCHAR" in col_type or "STRING" in col_type or "CHAR" in col_type:
        top_query = f"""
            SELECT "{column}" as val, COUNT(*) as cnt
            FROM {database}.{schema}.{table}
            WHERE "{column}" IS NOT NULL
            GROUP BY "{column}"
            ORDER BY cnt DESC
            LIMIT 10
        """
        top_result = execute_query(top_query)
        stats["top_values"] = [{"value": r["VAL"], "count": r["CNT"]} for r in top_result]
    
    return stats

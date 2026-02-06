"""Snowflake database connection management."""
import os
import logging
from contextlib import contextmanager
from typing import Generator, Any

import snowflake.connector
from snowflake.connector import SnowflakeConnection
from snowflake.connector.errors import ProgrammingError, DatabaseError

from app.core.config import settings

logger = logging.getLogger(__name__)

# Token cache to reduce file reads
_token_cache = {"token": None, "mtime": None}


def get_login_token() -> str:
    """Read the OAuth token from SPCS token file with caching."""
    token_path = '/snowflake/session/token'
    
    try:
        # Check if file has been modified
        current_mtime = os.path.getmtime(token_path)
        
        if _token_cache["token"] and _token_cache["mtime"] == current_mtime:
            return _token_cache["token"]
        
        with open(token_path, 'r') as f:
            token = f.read().strip()
        
        _token_cache["token"] = token
        _token_cache["mtime"] = current_mtime
        
        logger.info("Successfully read OAuth token from SPCS")
        return token
    except Exception as e:
        logger.error(f"Failed to read OAuth token: {e}")
        raise


def get_connection_params() -> dict[str, Any]:
    """Get Snowflake connection parameters based on environment."""
    
    # Check if running in SPCS (token file exists)
    token_path = '/snowflake/session/token'
    if os.path.exists(token_path):
        # SPCS environment - use OAuth token
        # SNOWFLAKE_HOST and SNOWFLAKE_ACCOUNT are automatically provided by SPCS
        logger.info("Running in SPCS environment")
        
        host = os.getenv('SNOWFLAKE_HOST')
        account = os.getenv('SNOWFLAKE_ACCOUNT')
        
        if not host:
            logger.error("SNOWFLAKE_HOST environment variable is not set")
            raise ValueError("SNOWFLAKE_HOST environment variable is required in SPCS")
        
        if not account:
            logger.error("SNOWFLAKE_ACCOUNT environment variable is not set")
            raise ValueError("SNOWFLAKE_ACCOUNT environment variable is required in SPCS")
        
        logger.info(f"SPCS connection - host: {host}, account: {account}")
        
        params = {
            'host': host,
            'account': account,
            'token': get_login_token(),
            'authenticator': 'oauth',
            'warehouse': settings.SNOWFLAKE_WAREHOUSE,
            'database': settings.SNOWFLAKE_DATABASE,
            'schema': settings.SNOWFLAKE_SCHEMA,
        }
        
        return params
    else:
        # Local development - use password auth
        logger.info("Running in local environment")
        return {
            'account': settings.SNOWFLAKE_ACCOUNT,
            'user': settings.SNOWFLAKE_USER,
            'password': settings.SNOWFLAKE_PASSWORD,
            'database': settings.SNOWFLAKE_DATABASE,
            'schema': settings.SNOWFLAKE_SCHEMA,
            'warehouse': settings.SNOWFLAKE_WAREHOUSE,
            'role': settings.SNOWFLAKE_ROLE,
        }


def refresh_token_and_retry(func):
    """Decorator to refresh token and retry on authentication errors."""
    def wrapper(*args, **kwargs):
        try:
            return func(*args, **kwargs)
        except (ProgrammingError, DatabaseError) as e:
            error_msg = str(e).lower()
            # Check if it's an authentication/token related error
            if 'token' in error_msg or 'unauthorized' in error_msg or 'authentication' in error_msg:
                logger.warning(f"Authentication error, refreshing token: {e}")
                # Clear token cache to force re-read
                _token_cache["token"] = None
                _token_cache["mtime"] = None
                # Retry once
                return func(*args, **kwargs)
            raise
    return wrapper


@contextmanager
def get_snowflake_connection() -> Generator[SnowflakeConnection, None, None]:
    """Context manager for Snowflake connections."""
    conn = None
    try:
        params = get_connection_params()
        logger.info("Attempting to connect to Snowflake...")
        conn = snowflake.connector.connect(**params)
        logger.info("Successfully connected to Snowflake")
        yield conn
    except Exception as e:
        logger.error(f"Failed to connect to Snowflake: {e}")
        raise
    finally:
        if conn:
            try:
                conn.close()
                logger.debug("Snowflake connection closed")
            except Exception as e:
                logger.warning(f"Error closing connection: {e}")


@refresh_token_and_retry
def execute_query(query: str, params: tuple | None = None) -> list[dict]:
    """Execute a query and return results as list of dictionaries."""
    logger.info(f"Executing query: {query[:100]}...")
    with get_snowflake_connection() as conn:
        cursor = conn.cursor()
        try:
            if params:
                cursor.execute(query, params)
            else:
                cursor.execute(query)
            
            columns = [desc[0] for desc in cursor.description] if cursor.description else []
            rows = cursor.fetchall()
            
            logger.info(f"Query returned {len(rows)} rows")
            return [dict(zip(columns, row)) for row in rows]
        except Exception as e:
            logger.error(f"Query execution failed: {e}")
            raise
        finally:
            cursor.close()


@refresh_token_and_retry
def execute_query_df(query: str, params: tuple | None = None):
    """Execute a query and return results as pandas DataFrame."""
    import pandas as pd
    
    with get_snowflake_connection() as conn:
        cursor = conn.cursor()
        try:
            if params:
                cursor.execute(query, params)
            else:
                cursor.execute(query)
            
            columns = [desc[0] for desc in cursor.description] if cursor.description else []
            rows = cursor.fetchall()
            
            return pd.DataFrame(rows, columns=columns)
        finally:
            cursor.close()


@refresh_token_and_retry
def execute_write(query: str, params: tuple | None = None) -> int:
    """Execute a write query (INSERT, UPDATE, DELETE, CREATE, etc.)."""
    with get_snowflake_connection() as conn:
        cursor = conn.cursor()
        try:
            if params:
                cursor.execute(query, params)
            else:
                cursor.execute(query)
            conn.commit()
            return cursor.rowcount
        finally:
            cursor.close()

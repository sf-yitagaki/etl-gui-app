"""FastAPI main application."""
import os
import logging
import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.api import tables, workflows, execute, jobs

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

app = FastAPI(
    title=settings.APP_NAME,
    description="GUI ETL Application for Snowflake",
    version="1.0.0",
)

# CORS middleware for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include API routers
app.include_router(tables.router, prefix="/api")
app.include_router(workflows.router, prefix="/api")
app.include_router(execute.router, prefix="/api")
app.include_router(jobs.router, prefix="/api")


@app.on_event("startup")
async def startup_event():
    """Log startup information."""
    logger.info("=" * 50)
    logger.info("ETL GUI Application starting...")
    logger.info(f"SNOWFLAKE_HOST: {os.getenv('SNOWFLAKE_HOST', 'not set')}")
    logger.info(f"SNOWFLAKE_ACCOUNT: {os.getenv('SNOWFLAKE_ACCOUNT', 'not set')}")
    logger.info(f"Token file exists: {os.path.exists('/snowflake/session/token')}")
    logger.info(f"Warehouse: {settings.SNOWFLAKE_WAREHOUSE}")
    logger.info(f"Database: {settings.SNOWFLAKE_DATABASE}")
    logger.info(f"Schema: {settings.SNOWFLAKE_SCHEMA}")
    logger.info("=" * 50)


@app.get("/")
def root():
    """Root endpoint."""
    return {"message": "ETL GUI API", "version": "1.0.0"}


@app.get("/health")
def health():
    """Health check endpoint."""
    return {"status": "healthy"}


@app.get("/api/health/db")
def health_db():
    """Health check endpoint with database connection test."""
    try:
        from app.core.database import execute_query
        result = execute_query("SELECT CURRENT_USER(), CURRENT_ROLE(), CURRENT_WAREHOUSE()")
        if result:
            return {
                "status": "healthy",
                "database_connected": True,
                "user": result[0].get("CURRENT_USER()"),
                "role": result[0].get("CURRENT_ROLE()"),
                "warehouse": result[0].get("CURRENT_WAREHOUSE()"),
            }
        return {"status": "healthy", "database_connected": True}
    except Exception as e:
        logger.error(f"Database health check failed: {e}")
        return {
            "status": "unhealthy",
            "database_connected": False,
            "error": str(e),
        }


if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8080, reload=True)

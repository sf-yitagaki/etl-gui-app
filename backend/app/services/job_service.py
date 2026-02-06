"""Job management service for scheduling and event-driven workflows."""
import json
import uuid
import logging
from datetime import datetime
from typing import Optional, Any

from app.core.database import execute_query, execute_write
from app.models.schemas import (
    JobCreateRequest, JobUpdateRequest, JobInfo, JobExecutionHistory,
    ScheduleConfig, TriggerConfig
)
from app.services.transform_engine import SQLGenerator
from app.models.schemas import WorkflowNode, WorkflowEdge

logger = logging.getLogger(__name__)

# Database and schema for job management
JOB_DATABASE = "SPCS_GUI_APP"
JOB_SCHEMA = "WORKFLOWS"


def _generate_task_name(job_id: str) -> str:
    """Generate a unique task name for Snowflake."""
    return f"ETL_JOB_{job_id.replace('-', '_').upper()}"


def _generate_stream_name(job_id: str) -> str:
    """Generate a unique stream name for Snowflake."""
    return f"ETL_STREAM_{job_id.replace('-', '_').upper()}"


def _build_schedule_clause(schedule: ScheduleConfig) -> str:
    """Build the SCHEDULE clause for CREATE TASK."""
    if schedule.schedule_type == "interval":
        unit = schedule.interval_unit or "MINUTES"
        value = schedule.interval_value or 60
        return f"SCHEDULE = '{value} {unit}'"
    elif schedule.schedule_type == "cron":
        cron = schedule.cron_expression or "0 * * * *"
        tz = schedule.timezone or "UTC"
        return f"SCHEDULE = 'USING CRON {cron} {tz}'"
    else:
        return "SCHEDULE = '60 MINUTES'"


def _build_warehouse_clause(warehouse: Optional[str], serverless_size: str) -> str:
    """Build the warehouse configuration for CREATE TASK."""
    if warehouse:
        return f"WAREHOUSE = {warehouse}"
    else:
        return f"USER_TASK_MANAGED_INITIAL_WAREHOUSE_SIZE = '{serverless_size}'"


def _get_workflow_sql(workflow_id: str) -> tuple[str, dict]:
    """Get the workflow definition and generate SQL for it."""
    query = """
        SELECT ID, NAME, WORKFLOW_JSON
        FROM SPCS_GUI_APP.WORKFLOWS.SAVED_WORKFLOWS
        WHERE ID = %s
    """
    results = execute_query(query, (workflow_id,))
    
    if not results:
        raise ValueError(f"Workflow {workflow_id} not found")
    
    row = results[0]
    workflow_json = row["WORKFLOW_JSON"]
    if isinstance(workflow_json, str):
        workflow_json = json.loads(workflow_json)
    
    nodes_data = workflow_json.get("nodes", [])
    edges_data = workflow_json.get("edges", [])
    
    # Convert to WorkflowNode/WorkflowEdge objects
    nodes = [WorkflowNode(**n) for n in nodes_data]
    edges = [WorkflowEdge(**e) for e in edges_data]
    
    # Find output nodes
    output_nodes = [n for n in nodes if n.type == "output"]
    if not output_nodes:
        raise ValueError("Workflow has no output node")
    
    # Generate SQL for each output node
    generator = SQLGenerator(nodes, edges)
    
    # Get the first output node's configuration
    output_node = output_nodes[0]
    config = output_node.data.config
    
    target_database = config.get("database", JOB_DATABASE)
    target_schema = config.get("schema", "DATA")
    target_table = config.get("table", "OUTPUT")
    mode = config.get("mode", "CREATE")
    
    sql = generator.generate_create_table_sql(
        output_node.id, target_database, target_schema, target_table, mode
    )
    
    return sql, {
        "workflow_name": row["NAME"],
        "target_database": target_database,
        "target_schema": target_schema,
        "target_table": target_table,
    }


def create_job(request: JobCreateRequest) -> dict:
    """Create a new job with Snowflake TASK (and optionally STREAM)."""
    job_id = str(uuid.uuid4())
    task_name = _generate_task_name(job_id)
    stream_name = None
    
    try:
        # Get the workflow SQL
        workflow_sql, workflow_info = _get_workflow_sql(request.workflow_id)
        
        # Build the task creation SQL
        warehouse_clause = _build_warehouse_clause(request.warehouse, request.serverless_size)
        
        if request.job_type == "scheduled" and request.schedule:
            # Scheduled job - create TASK with schedule
            schedule_clause = _build_schedule_clause(request.schedule)
            
            task_sql = f"""
                CREATE OR REPLACE TASK {JOB_DATABASE}.{JOB_SCHEMA}.{task_name}
                    {warehouse_clause}
                    {schedule_clause}
                AS
                    {workflow_sql}
            """
            execute_write(task_sql)
            
        elif request.job_type == "triggered" and request.trigger:
            # Event-driven job - create STREAM and TASK with WHEN clause
            stream_name = _generate_stream_name(job_id)
            trigger = request.trigger
            
            # Create stream on source table
            stream_type_clause = "APPEND_ONLY = TRUE" if trigger.stream_type == "append_only" else ""
            stream_sql = f"""
                CREATE OR REPLACE STREAM {JOB_DATABASE}.{JOB_SCHEMA}.{stream_name}
                ON TABLE "{trigger.source_database}"."{trigger.source_schema}"."{trigger.source_table}"
                {stream_type_clause}
            """
            execute_write(stream_sql)
            
            # Create task that runs when stream has data
            schedule_clause = f"SCHEDULE = '{trigger.check_interval_minutes} MINUTES'"
            when_clause = f"WHEN SYSTEM$STREAM_HAS_DATA('{JOB_DATABASE}.{JOB_SCHEMA}.{stream_name}')"
            
            task_sql = f"""
                CREATE OR REPLACE TASK {JOB_DATABASE}.{JOB_SCHEMA}.{task_name}
                    {warehouse_clause}
                    {schedule_clause}
                    {when_clause}
                AS
                    {workflow_sql}
            """
            execute_write(task_sql)
        else:
            raise ValueError("Invalid job type or missing configuration")
        
        # Store job metadata in database
        job_config = {
            "schedule": request.schedule.model_dump() if request.schedule else None,
            "trigger": request.trigger.model_dump() if request.trigger else None,
            "warehouse": request.warehouse,
            "serverless_size": request.serverless_size,
        }
        
        insert_sql = """
            INSERT INTO SPCS_GUI_APP.WORKFLOWS.JOBS
            (ID, NAME, DESCRIPTION, WORKFLOW_ID, JOB_TYPE, TASK_NAME, STREAM_NAME, CONFIG, STATUS)
            VALUES (%s, %s, %s, %s, %s, %s, %s, PARSE_JSON(%s), 'suspended')
        """
        execute_write(insert_sql, (
            job_id,
            request.name,
            request.description,
            request.workflow_id,
            request.job_type,
            task_name,
            stream_name,
            json.dumps(job_config),
        ))
        
        logger.info(f"Created job {job_id} with task {task_name}")
        
        return {
            "success": True,
            "id": job_id,
            "task_name": task_name,
            "stream_name": stream_name,
            "message": f"Job '{request.name}' created successfully. Use resume to start the job.",
        }
        
    except Exception as e:
        logger.error(f"Failed to create job: {e}")
        # Cleanup on failure
        try:
            execute_write(f"DROP TASK IF EXISTS {JOB_DATABASE}.{JOB_SCHEMA}.{task_name}")
            if stream_name:
                execute_write(f"DROP STREAM IF EXISTS {JOB_DATABASE}.{JOB_SCHEMA}.{stream_name}")
        except Exception:
            pass
        raise


def get_job(job_id: str) -> Optional[JobInfo]:
    """Get job information by ID."""
    query = """
        SELECT 
            j.ID, j.NAME, j.DESCRIPTION, j.WORKFLOW_ID, j.JOB_TYPE,
            j.TASK_NAME, j.STREAM_NAME, j.CONFIG, j.STATUS,
            j.CREATED_AT, j.UPDATED_AT,
            w.NAME as WORKFLOW_NAME
        FROM SPCS_GUI_APP.WORKFLOWS.JOBS j
        LEFT JOIN SPCS_GUI_APP.WORKFLOWS.SAVED_WORKFLOWS w ON j.WORKFLOW_ID = w.ID
        WHERE j.ID = %s
    """
    results = execute_query(query, (job_id,))
    
    if not results:
        return None
    
    row = results[0]
    config = row["CONFIG"]
    if isinstance(config, str):
        config = json.loads(config)
    
    # Get task status from Snowflake
    task_name = row["TASK_NAME"]
    task_status = "suspended"
    next_run = None
    last_run = None
    last_status = None
    
    try:
        task_query = f"SHOW TASKS LIKE '{task_name}' IN SCHEMA {JOB_DATABASE}.{JOB_SCHEMA}"
        task_results = execute_query(task_query)
        if task_results:
            task_info = task_results[0]
            task_status = task_info.get("state", "suspended").lower()
    except Exception as e:
        logger.warning(f"Failed to get task status: {e}")
    
    # Get last execution info
    try:
        history_query = f"""
            SELECT 
                STATE, SCHEDULED_TIME, COMPLETED_TIME
            FROM TABLE(INFORMATION_SCHEMA.TASK_HISTORY(
                TASK_NAME => '{task_name}',
                SCHEDULED_TIME_RANGE_START => DATEADD(day, -7, CURRENT_TIMESTAMP())
            ))
            ORDER BY SCHEDULED_TIME DESC
            LIMIT 1
        """
        history_results = execute_query(history_query)
        if history_results:
            hist = history_results[0]
            last_run = hist.get("SCHEDULED_TIME")
            last_status = hist.get("STATE")
    except Exception as e:
        logger.warning(f"Failed to get task history: {e}")
    
    schedule = None
    trigger = None
    if config:
        if config.get("schedule"):
            schedule = ScheduleConfig(**config["schedule"])
        if config.get("trigger"):
            trigger = TriggerConfig(**config["trigger"])
    
    return JobInfo(
        id=row["ID"],
        name=row["NAME"],
        description=row["DESCRIPTION"],
        workflow_id=row["WORKFLOW_ID"],
        workflow_name=row.get("WORKFLOW_NAME"),
        job_type=row["JOB_TYPE"],
        status=task_status,
        schedule=schedule,
        trigger=trigger,
        warehouse=config.get("warehouse") if config else None,
        serverless_size=config.get("serverless_size") if config else None,
        task_name=row["TASK_NAME"],
        stream_name=row["STREAM_NAME"],
        last_run_at=last_run,
        next_run_at=next_run,
        last_run_status=last_status,
        created_at=row["CREATED_AT"],
        updated_at=row["UPDATED_AT"],
    )


def list_jobs() -> list[JobInfo]:
    """List all jobs."""
    query = """
        SELECT 
            j.ID, j.NAME, j.DESCRIPTION, j.WORKFLOW_ID, j.JOB_TYPE,
            j.TASK_NAME, j.STREAM_NAME, j.CONFIG, j.STATUS,
            j.CREATED_AT, j.UPDATED_AT,
            w.NAME as WORKFLOW_NAME
        FROM SPCS_GUI_APP.WORKFLOWS.JOBS j
        LEFT JOIN SPCS_GUI_APP.WORKFLOWS.SAVED_WORKFLOWS w ON j.WORKFLOW_ID = w.ID
        ORDER BY j.UPDATED_AT DESC
    """
    results = execute_query(query)
    
    jobs = []
    for row in results:
        config = row["CONFIG"]
        if isinstance(config, str):
            config = json.loads(config)
        
        schedule = None
        trigger = None
        if config:
            if config.get("schedule"):
                schedule = ScheduleConfig(**config["schedule"])
            if config.get("trigger"):
                trigger = TriggerConfig(**config["trigger"])
        
        # Get task status
        task_name = row["TASK_NAME"]
        task_status = row["STATUS"] or "suspended"
        
        try:
            task_query = f"SHOW TASKS LIKE '{task_name}' IN SCHEMA {JOB_DATABASE}.{JOB_SCHEMA}"
            task_results = execute_query(task_query)
            if task_results:
                task_info = task_results[0]
                task_status = task_info.get("state", "suspended").lower()
        except Exception:
            pass
        
        jobs.append(JobInfo(
            id=row["ID"],
            name=row["NAME"],
            description=row["DESCRIPTION"],
            workflow_id=row["WORKFLOW_ID"],
            workflow_name=row.get("WORKFLOW_NAME"),
            job_type=row["JOB_TYPE"],
            status=task_status,
            schedule=schedule,
            trigger=trigger,
            warehouse=config.get("warehouse") if config else None,
            serverless_size=config.get("serverless_size") if config else None,
            task_name=row["TASK_NAME"],
            stream_name=row["STREAM_NAME"],
            created_at=row["CREATED_AT"],
            updated_at=row["UPDATED_AT"],
        ))
    
    return jobs


def resume_job(job_id: str) -> dict:
    """Resume (start) a suspended job."""
    job = get_job(job_id)
    if not job:
        return {"success": False, "message": "Job not found"}
    
    try:
        resume_sql = f"ALTER TASK {JOB_DATABASE}.{JOB_SCHEMA}.{job.task_name} RESUME"
        execute_write(resume_sql)
        
        # Update status in our table
        update_sql = """
            UPDATE SPCS_GUI_APP.WORKFLOWS.JOBS
            SET STATUS = 'running', UPDATED_AT = CURRENT_TIMESTAMP()
            WHERE ID = %s
        """
        execute_write(update_sql, (job_id,))
        
        return {"success": True, "message": f"Job '{job.name}' started successfully"}
    except Exception as e:
        logger.error(f"Failed to resume job: {e}")
        return {"success": False, "message": str(e)}


def suspend_job(job_id: str) -> dict:
    """Suspend (stop) a running job."""
    job = get_job(job_id)
    if not job:
        return {"success": False, "message": "Job not found"}
    
    try:
        suspend_sql = f"ALTER TASK {JOB_DATABASE}.{JOB_SCHEMA}.{job.task_name} SUSPEND"
        execute_write(suspend_sql)
        
        # Update status in our table
        update_sql = """
            UPDATE SPCS_GUI_APP.WORKFLOWS.JOBS
            SET STATUS = 'suspended', UPDATED_AT = CURRENT_TIMESTAMP()
            WHERE ID = %s
        """
        execute_write(update_sql, (job_id,))
        
        return {"success": True, "message": f"Job '{job.name}' stopped successfully"}
    except Exception as e:
        logger.error(f"Failed to suspend job: {e}")
        return {"success": False, "message": str(e)}


def execute_job(job_id: str) -> dict:
    """Manually execute a job immediately."""
    job = get_job(job_id)
    if not job:
        return {"success": False, "message": "Job not found"}
    
    try:
        execute_sql = f"EXECUTE TASK {JOB_DATABASE}.{JOB_SCHEMA}.{job.task_name}"
        execute_write(execute_sql)
        
        return {"success": True, "message": f"Job '{job.name}' execution started"}
    except Exception as e:
        logger.error(f"Failed to execute job: {e}")
        return {"success": False, "message": str(e)}


def delete_job(job_id: str) -> dict:
    """Delete a job and its associated Snowflake objects."""
    job = get_job(job_id)
    if not job:
        return {"success": False, "message": "Job not found"}
    
    try:
        # First suspend the task if running
        try:
            suspend_sql = f"ALTER TASK {JOB_DATABASE}.{JOB_SCHEMA}.{job.task_name} SUSPEND"
            execute_write(suspend_sql)
        except Exception:
            pass
        
        # Drop the task
        drop_task_sql = f"DROP TASK IF EXISTS {JOB_DATABASE}.{JOB_SCHEMA}.{job.task_name}"
        execute_write(drop_task_sql)
        
        # Drop the stream if exists
        if job.stream_name:
            drop_stream_sql = f"DROP STREAM IF EXISTS {JOB_DATABASE}.{JOB_SCHEMA}.{job.stream_name}"
            execute_write(drop_stream_sql)
        
        # Delete from our table
        delete_sql = """
            DELETE FROM SPCS_GUI_APP.WORKFLOWS.JOBS
            WHERE ID = %s
        """
        execute_write(delete_sql, (job_id,))
        
        return {"success": True, "message": f"Job '{job.name}' deleted successfully"}
    except Exception as e:
        logger.error(f"Failed to delete job: {e}")
        return {"success": False, "message": str(e)}


def get_job_history(job_id: str, limit: int = 20) -> list[JobExecutionHistory]:
    """Get execution history for a job."""
    job = get_job(job_id)
    if not job:
        return []
    
    try:
        history_query = f"""
            SELECT 
                QUERY_ID,
                STATE,
                SCHEDULED_TIME,
                COMPLETED_TIME,
                ERROR_CODE,
                ERROR_MESSAGE
            FROM TABLE(INFORMATION_SCHEMA.TASK_HISTORY(
                TASK_NAME => '{job.task_name}',
                SCHEDULED_TIME_RANGE_START => DATEADD(day, -30, CURRENT_TIMESTAMP())
            ))
            ORDER BY SCHEDULED_TIME DESC
            LIMIT {limit}
        """
        results = execute_query(history_query)
        
        history = []
        for row in results:
            started = row.get("SCHEDULED_TIME")
            completed = row.get("COMPLETED_TIME")
            duration = None
            if started and completed:
                duration = int((completed - started).total_seconds())
            
            history.append(JobExecutionHistory(
                execution_id=row.get("QUERY_ID", str(uuid.uuid4())),
                job_id=job_id,
                status=row.get("STATE", "UNKNOWN"),
                started_at=started or datetime.now(),
                completed_at=completed,
                duration_seconds=duration,
                error_message=row.get("ERROR_MESSAGE"),
            ))
        
        return history
    except Exception as e:
        logger.error(f"Failed to get job history: {e}")
        return []

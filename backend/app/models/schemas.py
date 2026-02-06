"""Pydantic models for the ETL GUI application."""
from datetime import datetime
from typing import Any, Optional
from pydantic import BaseModel, Field


# ========== Table Models ==========

class ColumnInfo(BaseModel):
    """Column information."""
    name: str
    data_type: str
    nullable: bool
    comment: Optional[str] = None


class TableInfo(BaseModel):
    """Table information."""
    database: str
    schema_name: str = Field(alias="schema")
    name: str
    row_count: Optional[int] = None
    
    class Config:
        populate_by_name = True


class TableSchema(BaseModel):
    """Full table schema."""
    database: str
    schema_name: str = Field(alias="schema")
    table: str
    columns: list[ColumnInfo]
    
    class Config:
        populate_by_name = True


class PreviewRequest(BaseModel):
    """Request for data preview."""
    database: str
    schema_name: str = Field(alias="schema")
    table: str
    limit: int = 100
    
    class Config:
        populate_by_name = True


class PreviewResponse(BaseModel):
    """Data preview response."""
    columns: list[str]
    data: list[dict[str, Any]]
    total_rows: int


# ========== Workflow Node Models ==========

class NodePosition(BaseModel):
    """Node position on canvas."""
    x: float
    y: float


class NodeData(BaseModel):
    """Base node data."""
    label: str
    config: dict[str, Any] = {}


class WorkflowNode(BaseModel):
    """Workflow node definition."""
    id: str
    type: str
    position: NodePosition
    data: NodeData


class WorkflowEdge(BaseModel):
    """Workflow edge (connection) definition."""
    id: str
    source: str
    target: str
    source_handle: Optional[str] = None
    target_handle: Optional[str] = None


class Workflow(BaseModel):
    """Complete workflow definition."""
    id: str
    name: str
    description: Optional[str] = None
    nodes: list[WorkflowNode]
    edges: list[WorkflowEdge]
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


class WorkflowSaveRequest(BaseModel):
    """Request to save a workflow."""
    id: Optional[str] = None
    name: str
    description: Optional[str] = None
    nodes: list[WorkflowNode]
    edges: list[WorkflowEdge]


class WorkflowListItem(BaseModel):
    """Workflow list item for listing workflows."""
    id: str
    name: str
    description: Optional[str] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


# ========== Transform Operation Models ==========

class FilterCondition(BaseModel):
    """Filter condition."""
    column: str
    operator: str  # =, !=, >, <, >=, <=, LIKE, IN, IS NULL, IS NOT NULL
    value: Optional[Any] = None


class JoinConfig(BaseModel):
    """Join configuration."""
    join_type: str  # INNER, LEFT, RIGHT, FULL
    right_table: str
    left_key: str
    right_key: str


class AggregateConfig(BaseModel):
    """Aggregate configuration."""
    group_by: list[str]
    aggregations: list[dict[str, str]]  # [{"column": "amount", "function": "SUM", "alias": "total_amount"}]


class CalculatedColumn(BaseModel):
    """Calculated column definition."""
    name: str
    expression: str
    data_type: Optional[str] = None


class SortConfig(BaseModel):
    """Sort configuration."""
    column: str
    direction: str = "ASC"  # ASC or DESC


# ========== Execution Models ==========

class ExecuteWorkflowRequest(BaseModel):
    """Request to execute a workflow."""
    nodes: list[WorkflowNode]
    edges: list[WorkflowEdge]
    target_node_id: Optional[str] = None  # If None, execute all output nodes


class ExecuteWorkflowResponse(BaseModel):
    """Workflow execution response."""
    success: bool
    message: str
    results: dict[str, Any] = {}  # node_id -> result data
    generated_sql: Optional[str] = None
    error: Optional[str] = None


class NodePreviewRequest(BaseModel):
    """Request to preview a specific node's output."""
    nodes: list[WorkflowNode]
    edges: list[WorkflowEdge]
    target_node_id: str
    limit: int = 100


class NodePreviewResponse(BaseModel):
    """Node preview response."""
    columns: list[str]
    data: list[dict[str, Any]]
    row_count: int
    generated_sql: str


# ========== Output Models ==========

class WriteTableRequest(BaseModel):
    """Request to write data to a table."""
    database: str
    schema_name: str = Field(alias="schema")
    table: str
    mode: str = "CREATE"  # CREATE, APPEND, REPLACE
    
    class Config:
        populate_by_name = True


# ========== Job/Schedule Models ==========

class ScheduleConfig(BaseModel):
    """Schedule configuration for a job."""
    schedule_type: str  # "interval" or "cron"
    # For interval type
    interval_value: Optional[int] = None
    interval_unit: Optional[str] = None  # "MINUTES", "HOURS", "SECONDS"
    # For cron type
    cron_expression: Optional[str] = None
    timezone: str = "Asia/Tokyo"


class TriggerConfig(BaseModel):
    """Event trigger configuration for a job."""
    trigger_type: str  # "stream" (data change)
    # Source table to monitor
    source_database: str
    source_schema: str
    source_table: str
    # Stream type: "standard" (INSERT/UPDATE/DELETE) or "append_only" (INSERT only)
    stream_type: str = "standard"
    # Polling interval when stream has data
    check_interval_minutes: int = 5


class JobCreateRequest(BaseModel):
    """Request to create a new job."""
    name: str
    description: Optional[str] = None
    workflow_id: str
    job_type: str  # "scheduled" or "triggered"
    # For scheduled jobs
    schedule: Optional[ScheduleConfig] = None
    # For triggered jobs
    trigger: Optional[TriggerConfig] = None
    # Warehouse configuration
    warehouse: Optional[str] = None  # If None, use serverless
    serverless_size: str = "XSMALL"  # XSMALL, SMALL, MEDIUM, LARGE, XLARGE


class JobUpdateRequest(BaseModel):
    """Request to update a job."""
    name: Optional[str] = None
    description: Optional[str] = None
    schedule: Optional[ScheduleConfig] = None
    trigger: Optional[TriggerConfig] = None
    warehouse: Optional[str] = None
    serverless_size: Optional[str] = None


class JobInfo(BaseModel):
    """Job information."""
    id: str
    name: str
    description: Optional[str] = None
    workflow_id: str
    workflow_name: Optional[str] = None
    job_type: str  # "scheduled" or "triggered"
    status: str  # "suspended", "running", "failed"
    schedule: Optional[ScheduleConfig] = None
    trigger: Optional[TriggerConfig] = None
    warehouse: Optional[str] = None
    serverless_size: Optional[str] = None
    # Task/Stream names in Snowflake
    task_name: Optional[str] = None
    stream_name: Optional[str] = None
    # Execution info
    last_run_at: Optional[datetime] = None
    next_run_at: Optional[datetime] = None
    last_run_status: Optional[str] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


class JobExecutionHistory(BaseModel):
    """Job execution history entry."""
    execution_id: str
    job_id: str
    status: str  # "SUCCEEDED", "FAILED", "RUNNING", "CANCELLED"
    started_at: datetime
    completed_at: Optional[datetime] = None
    duration_seconds: Optional[int] = None
    error_message: Optional[str] = None
    rows_processed: Optional[int] = None


class JobListResponse(BaseModel):
    """Response for job list."""
    jobs: list[JobInfo]


class JobDetailResponse(BaseModel):
    """Response for job detail."""
    job: JobInfo
    recent_executions: list[JobExecutionHistory] = []

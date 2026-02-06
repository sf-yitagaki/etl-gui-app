// Node types for the ETL workflow
export type NodeType = 
  | 'input' 
  | 'filter' 
  | 'select' 
  | 'sort' 
  | 'join' 
  | 'aggregate' 
  | 'calculated' 
  | 'distinct' 
  | 'limit' 
  | 'union' 
  | 'output';

export interface NodePosition {
  x: number;
  y: number;
}

export interface FilterCondition {
  column: string;
  operator: string;
  value: string | number | null;
}

export interface SortColumn {
  column: string;
  direction: 'ASC' | 'DESC';
  nulls?: 'FIRST' | 'LAST';
}

export interface JoinCondition {
  left_column: string;
  right_column: string;
}

export interface Aggregation {
  column: string;
  function: 'COUNT' | 'SUM' | 'AVG' | 'MIN' | 'MAX' | 'COUNT_DISTINCT';
  alias: string;
}

export interface CalculatedColumn {
  name: string;
  expression: string;
}

export interface InputNodeConfig {
  database: string;
  schema: string;
  table: string;
}

export interface FilterNodeConfig {
  conditions: FilterCondition[];
  logic: 'AND' | 'OR';
}

export interface SelectNodeConfig {
  columns: Array<{ name: string; alias?: string }>;
}

export interface SortNodeConfig {
  columns: SortColumn[];
}

export interface JoinNodeConfig {
  join_type: 'INNER' | 'LEFT' | 'RIGHT' | 'FULL';
  conditions: JoinCondition[];
}

export interface AggregateNodeConfig {
  group_by: string[];
  aggregations: Aggregation[];
}

export interface CalculatedNodeConfig {
  calculations: CalculatedColumn[];
}

export interface DistinctNodeConfig {
  columns: string[];
}

export interface LimitNodeConfig {
  limit: number;
  offset: number;
}

export interface OutputNodeConfig {
  database: string;
  schema: string;
  table: string;
  mode: 'CREATE' | 'APPEND' | 'REPLACE';
}

export type NodeConfig = 
  | InputNodeConfig 
  | FilterNodeConfig 
  | SelectNodeConfig 
  | SortNodeConfig 
  | JoinNodeConfig 
  | AggregateNodeConfig 
  | CalculatedNodeConfig 
  | DistinctNodeConfig 
  | LimitNodeConfig 
  | OutputNodeConfig
  | Record<string, unknown>;

export interface ETLNodeData {
  label: string;
  config: NodeConfig;
  // Input columns from upstream nodes (available for configuration)
  inputColumns?: ColumnInfo[];
  // Output columns after this node's transformation
  outputColumns?: ColumnInfo[];
  // For join nodes: left and right input columns
  leftInputColumns?: ColumnInfo[];
  rightInputColumns?: ColumnInfo[];
  [key: string]: unknown;
}

// Extended column info with sample values for intuitive filter UI
export interface ColumnInfoWithStats extends ColumnInfo {
  distinctCount?: number;
  sampleValues?: (string | number | null)[];
  minValue?: string | number | null;
  maxValue?: string | number | null;
}

export interface ColumnInfo {
  name: string;
  data_type: string;
  nullable: boolean;
  comment?: string;
}

export interface TableInfo {
  database: string;
  schema: string;
  name: string;
  rows?: number;
  comment?: string;
}

export interface PreviewData {
  columns: string[];
  data: Record<string, unknown>[];
  total_rows: number;
  generated_sql?: string;
}

export interface WorkflowItem {
  id: string;
  name: string;
  description?: string;
  created_at?: string;
  updated_at?: string;
}

export interface Workflow extends WorkflowItem {
  nodes: ETLNode[];
  edges: ETLEdge[];
}

export interface ETLNode {
  id: string;
  type: NodeType;
  position: NodePosition;
  data: ETLNodeData;
}

export interface ETLEdge {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string;
  targetHandle?: string;
}

// ========== Job/Schedule Types ==========

export type JobType = 'scheduled' | 'triggered';
export type JobStatus = 'suspended' | 'running' | 'failed';
export type ScheduleType = 'interval' | 'cron';
export type IntervalUnit = 'SECONDS' | 'MINUTES' | 'HOURS';
export type StreamType = 'standard' | 'append_only';
export type ServerlessSize = 'XSMALL' | 'SMALL' | 'MEDIUM' | 'LARGE' | 'XLARGE';

export interface ScheduleConfig {
  schedule_type: ScheduleType;
  interval_value?: number;
  interval_unit?: IntervalUnit;
  cron_expression?: string;
  timezone: string;
}

export interface TriggerConfig {
  trigger_type: 'stream';
  source_database: string;
  source_schema: string;
  source_table: string;
  stream_type: StreamType;
  check_interval_minutes: number;
}

export interface JobInfo {
  id: string;
  name: string;
  description?: string;
  workflow_id: string;
  workflow_name?: string;
  job_type: JobType;
  status: JobStatus;
  schedule?: ScheduleConfig;
  trigger?: TriggerConfig;
  warehouse?: string;
  serverless_size?: ServerlessSize;
  task_name?: string;
  stream_name?: string;
  last_run_at?: string;
  next_run_at?: string;
  last_run_status?: string;
  created_at?: string;
  updated_at?: string;
}

export interface JobExecutionHistory {
  execution_id: string;
  job_id: string;
  status: 'SUCCEEDED' | 'FAILED' | 'RUNNING' | 'CANCELLED';
  started_at: string;
  completed_at?: string;
  duration_seconds?: number;
  error_message?: string;
  rows_processed?: number;
}

export interface JobCreateRequest {
  name: string;
  description?: string;
  workflow_id: string;
  job_type: JobType;
  schedule?: ScheduleConfig;
  trigger?: TriggerConfig;
  warehouse?: string;
  serverless_size: ServerlessSize;
}

// Preset schedule options for user-friendly selection
export interface SchedulePreset {
  id: string;
  label: string;
  description: string;
  config: ScheduleConfig;
}

export const SCHEDULE_PRESETS: SchedulePreset[] = [
  {
    id: 'every_5_min',
    label: '5分ごと',
    description: '5分間隔で実行',
    config: { schedule_type: 'interval', interval_value: 5, interval_unit: 'MINUTES', timezone: 'Asia/Tokyo' },
  },
  {
    id: 'every_15_min',
    label: '15分ごと',
    description: '15分間隔で実行',
    config: { schedule_type: 'interval', interval_value: 15, interval_unit: 'MINUTES', timezone: 'Asia/Tokyo' },
  },
  {
    id: 'every_hour',
    label: '毎時',
    description: '1時間ごとに実行',
    config: { schedule_type: 'interval', interval_value: 1, interval_unit: 'HOURS', timezone: 'Asia/Tokyo' },
  },
  {
    id: 'daily_9am',
    label: '毎日 9:00',
    description: '毎日午前9時に実行',
    config: { schedule_type: 'cron', cron_expression: '0 9 * * *', timezone: 'Asia/Tokyo' },
  },
  {
    id: 'daily_midnight',
    label: '毎日 0:00',
    description: '毎日深夜0時に実行',
    config: { schedule_type: 'cron', cron_expression: '0 0 * * *', timezone: 'Asia/Tokyo' },
  },
  {
    id: 'weekly_monday',
    label: '毎週月曜 9:00',
    description: '毎週月曜日の午前9時に実行',
    config: { schedule_type: 'cron', cron_expression: '0 9 * * MON', timezone: 'Asia/Tokyo' },
  },
  {
    id: 'monthly_first',
    label: '毎月1日 9:00',
    description: '毎月1日の午前9時に実行',
    config: { schedule_type: 'cron', cron_expression: '0 9 1 * *', timezone: 'Asia/Tokyo' },
  },
];

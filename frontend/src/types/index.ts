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

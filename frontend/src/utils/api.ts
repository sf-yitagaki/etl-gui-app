const API_BASE = '/api';

async function fetchAPI<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Unknown error' }));
    throw new Error(error.detail || `HTTP ${response.status}`);
  }

  return response.json();
}

// Table APIs
export const tableAPI = {
  listDatabases: () => 
    fetchAPI<{ databases: Array<{ name: string; comment: string }> }>('/tables/databases'),
  
  listSchemas: (database: string) =>
    fetchAPI<{ schemas: Array<{ name: string; comment: string }> }>(
      `/tables/databases/${encodeURIComponent(database)}/schemas`
    ),
  
  listTables: (database: string, schema: string) =>
    fetchAPI<{ tables: Array<{ name: string; database: string; schema: string; rows: number; comment: string }> }>(
      `/tables/databases/${encodeURIComponent(database)}/schemas/${encodeURIComponent(schema)}/tables`
    ),
  
  getTableSchema: (database: string, schema: string, table: string) =>
    fetchAPI<{
      database: string;
      schema: string;
      table: string;
      columns: Array<{ name: string; data_type: string; nullable: boolean; comment: string }>;
    }>(
      `/tables/databases/${encodeURIComponent(database)}/schemas/${encodeURIComponent(schema)}/tables/${encodeURIComponent(table)}/schema`
    ),
  
  previewTable: (database: string, schema: string, table: string, limit = 100) =>
    fetchAPI<{ columns: string[]; data: Record<string, unknown>[]; total_rows: number }>(
      `/tables/databases/${encodeURIComponent(database)}/schemas/${encodeURIComponent(schema)}/tables/${encodeURIComponent(table)}/preview?limit=${limit}`
    ),
  
  getColumnStats: (database: string, schema: string, table: string, column: string) =>
    fetchAPI<Record<string, unknown>>(
      `/tables/databases/${encodeURIComponent(database)}/schemas/${encodeURIComponent(schema)}/tables/${encodeURIComponent(table)}/columns/${encodeURIComponent(column)}/stats`
    ),
};

// Workflow APIs
export const workflowAPI = {
  list: () =>
    fetchAPI<{ workflows: Array<{ id: string; name: string; description?: string; created_at?: string; updated_at?: string }> }>(
      '/workflows'
    ),
  
  get: (id: string) =>
    fetchAPI<{
      id: string;
      name: string;
      description?: string;
      nodes: unknown[];
      edges: unknown[];
      created_at?: string;
      updated_at?: string;
    }>(`/workflows/${encodeURIComponent(id)}`),
  
  save: (workflow: {
    id?: string;
    name: string;
    description?: string;
    nodes: unknown[];
    edges: unknown[];
  }) =>
    fetchAPI<{ success: boolean; id: string; message: string }>('/workflows', {
      method: 'POST',
      body: JSON.stringify(workflow),
    }),
  
  delete: (id: string) =>
    fetchAPI<{ success: boolean; message: string }>(`/workflows/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
};

// Execution APIs
export const executeAPI = {
  preview: (data: {
    nodes: unknown[];
    edges: unknown[];
    target_node_id: string;
    limit?: number;
  }) =>
    fetchAPI<{
      success: boolean;
      columns: string[];
      data: Record<string, unknown>[];
      row_count: number;
      generated_sql: string;
      error?: string;
    }>('/execute/preview', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  
  output: (data: {
    nodes: unknown[];
    edges: unknown[];
    output_node_id: string;
    database: string;
    schema_name: string;
    table: string;
    mode: string;
  }) =>
    fetchAPI<{
      success: boolean;
      message: string;
      row_count: number;
      generated_sql: string;
      error?: string;
    }>('/execute/output', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  
  validate: (data: { nodes: unknown[]; edges: unknown[] }) =>
    fetchAPI<{
      valid: boolean;
      errors: string[];
      warnings: string[];
    }>('/execute/validate', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};

// Job APIs
import type { JobInfo, JobCreateRequest, JobExecutionHistory } from '../types';

export const jobAPI = {
  list: () =>
    fetchAPI<{ jobs: JobInfo[] }>('/jobs'),
  
  get: (id: string) =>
    fetchAPI<{ job: JobInfo; recent_executions: JobExecutionHistory[] }>(
      `/jobs/${encodeURIComponent(id)}`
    ),
  
  create: (request: JobCreateRequest) =>
    fetchAPI<{ success: boolean; id: string; task_name: string; stream_name?: string; message: string }>(
      '/jobs',
      {
        method: 'POST',
        body: JSON.stringify(request),
      }
    ),
  
  resume: (id: string) =>
    fetchAPI<{ success: boolean; message: string }>(
      `/jobs/${encodeURIComponent(id)}/resume`,
      { method: 'PUT' }
    ),
  
  suspend: (id: string) =>
    fetchAPI<{ success: boolean; message: string }>(
      `/jobs/${encodeURIComponent(id)}/suspend`,
      { method: 'PUT' }
    ),
  
  execute: (id: string) =>
    fetchAPI<{ success: boolean; message: string }>(
      `/jobs/${encodeURIComponent(id)}/execute`,
      { method: 'POST' }
    ),
  
  delete: (id: string) =>
    fetchAPI<{ success: boolean; message: string }>(
      `/jobs/${encodeURIComponent(id)}`,
      { method: 'DELETE' }
    ),
  
  getHistory: (id: string, limit = 20) =>
    fetchAPI<{ job_id: string; executions: JobExecutionHistory[] }>(
      `/jobs/${encodeURIComponent(id)}/history?limit=${limit}`
    ),
};

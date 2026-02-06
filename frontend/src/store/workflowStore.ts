import { create } from 'zustand';
import { 
  Node, 
  Edge, 
  OnNodesChange, 
  OnEdgesChange, 
  OnConnect,
  applyNodeChanges,
  applyEdgeChanges,
  addEdge,
  Connection,
} from '@xyflow/react';
import { v4 as uuidv4 } from 'uuid';
import { ETLNodeData, NodeType, PreviewData, ColumnInfo } from '../types';

interface WorkflowState {
  // Flow state
  nodes: Node<ETLNodeData>[];
  edges: Edge[];
  
  // Selection
  selectedNodeId: string | null;
  
  // UI state
  isPanelOpen: boolean;
  isPreviewOpen: boolean;
  previewNodeId: string | null;
  previewData: PreviewData | null;
  isLoading: boolean;
  error: string | null;
  
  // Workflow meta
  workflowId: string | null;
  workflowName: string;
  workflowDescription: string;
  isDirty: boolean;
  
  // Actions
  onNodesChange: OnNodesChange;
  onEdgesChange: OnEdgesChange;
  onConnect: OnConnect;
  
  addNode: (type: NodeType, position: { x: number; y: number }) => void;
  updateNodeData: (nodeId: string, data: Partial<ETLNodeData>) => void;
  updateNodeConfig: (nodeId: string, config: Record<string, unknown>) => void;
  deleteNode: (nodeId: string) => void;
  
  // Column propagation
  setNodeColumns: (nodeId: string, columns: ColumnInfo[]) => void;
  propagateColumns: (sourceNodeId: string) => void;
  propagateColumnsFromNode: (nodeId: string) => void;
  getUpstreamColumns: (nodeId: string) => ColumnInfo[];
  getUpstreamColumnsForJoin: (nodeId: string) => { left: ColumnInfo[]; right: ColumnInfo[] };
  
  setSelectedNode: (nodeId: string | null) => void;
  setPreview: (nodeId: string | null, data: PreviewData | null) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  
  setWorkflowMeta: (id: string | null, name: string, description: string) => void;
  loadWorkflow: (nodes: Node<ETLNodeData>[], edges: Edge[], id: string, name: string, description: string) => void;
  clearWorkflow: () => void;
  setDirty: (dirty: boolean) => void;
  
  togglePanel: () => void;
  togglePreview: () => void;
}

const getDefaultNodeData = (type: NodeType): ETLNodeData => {
  const labels: Record<NodeType, string> = {
    input: '入力',
    filter: 'フィルター',
    select: 'カラム選択',
    sort: 'ソート',
    join: '結合',
    aggregate: '集計',
    calculated: '計算',
    distinct: '重複除去',
    limit: '件数制限',
    union: 'ユニオン',
    output: '出力',
  };

  const defaultConfigs: Record<NodeType, Record<string, unknown>> = {
    input: { database: '', schema: '', table: '' },
    filter: { conditions: [], logic: 'AND' },
    select: { columns: [] },
    sort: { columns: [] },
    join: { join_type: 'INNER', conditions: [] },
    aggregate: { group_by: [], aggregations: [] },
    calculated: { calculations: [] },
    distinct: { columns: [] },
    limit: { limit: 100, offset: 0 },
    union: { all: true },
    output: { database: '', schema: '', table: '', mode: 'CREATE' },
  };

  return {
    label: labels[type],
    config: defaultConfigs[type],
  };
};

export const useWorkflowStore = create<WorkflowState>((set, get) => ({
  // Initial state
  nodes: [],
  edges: [],
  selectedNodeId: null,
  isPanelOpen: true,
  isPreviewOpen: false,
  previewNodeId: null,
  previewData: null,
  isLoading: false,
  error: null,
  workflowId: null,
  workflowName: '新規ワークフロー',
  workflowDescription: '',
  isDirty: false,

  // Flow handlers
  onNodesChange: (changes) => {
    set({
      nodes: applyNodeChanges(changes, get().nodes) as Node<ETLNodeData>[],
      isDirty: true,
    });
  },

  onEdgesChange: (changes) => {
    const oldEdges = get().edges;
    const newEdges = applyEdgeChanges(changes, oldEdges);
    set({
      edges: newEdges,
      isDirty: true,
    });
    
    // After edges change, re-propagate columns for affected nodes
    // Find all nodes that might have new connections
    changes.forEach((change) => {
      if (change.type === 'add' && 'item' in change) {
        const edge = change.item;
        if (edge.source) {
          get().propagateColumnsFromNode(edge.source);
        }
      }
    });
  },

  onConnect: (connection: Connection) => {
    const newEdge: Edge = { 
      ...connection, 
      id: `e-${uuidv4()}`,
      source: connection.source || '',
      target: connection.target || '',
      sourceHandle: connection.sourceHandle ?? null,
      targetHandle: connection.targetHandle ?? null,
    };
    set({
      edges: addEdge(newEdge, get().edges),
      isDirty: true,
    });
    
    // After connection, propagate columns from source to target
    if (connection.source) {
      get().propagateColumnsFromNode(connection.source);
    }
  },

  // Node operations
  addNode: (type, position) => {
    const newNode: Node<ETLNodeData> = {
      id: `node-${uuidv4()}`,
      type,
      position,
      data: getDefaultNodeData(type),
    };

    set({
      nodes: [...get().nodes, newNode],
      selectedNodeId: newNode.id,
      isDirty: true,
    });
  },

  updateNodeData: (nodeId, data) => {
    set({
      nodes: get().nodes.map((node) =>
        node.id === nodeId
          ? { ...node, data: { ...node.data, ...data } }
          : node
      ),
      isDirty: true,
    });
  },

  updateNodeConfig: (nodeId, config) => {
    set({
      nodes: get().nodes.map((node) =>
        node.id === nodeId
          ? {
              ...node,
              data: {
                ...node.data,
                config: { ...node.data.config, ...config },
              },
            }
          : node
      ),
      isDirty: true,
    });
  },

  deleteNode: (nodeId) => {
    set({
      nodes: get().nodes.filter((node) => node.id !== nodeId),
      edges: get().edges.filter(
        (edge) => edge.source !== nodeId && edge.target !== nodeId
      ),
      selectedNodeId: get().selectedNodeId === nodeId ? null : get().selectedNodeId,
      isDirty: true,
    });
  },

  // Column propagation
  setNodeColumns: (nodeId, columns) => {
    set({
      nodes: get().nodes.map((node) =>
        node.id === nodeId
          ? {
              ...node,
              data: {
                ...node.data,
                outputColumns: columns,
              },
            }
          : node
      ),
    });
    // Propagate to all downstream nodes recursively
    get().propagateColumnsFromNode(nodeId);
  },

  // Calculate output columns for a node based on its type and input columns
  propagateColumnsFromNode: (nodeId) => {
    const { nodes, edges } = get();
    const node = nodes.find((n) => n.id === nodeId);
    if (!node) return;

    // Input nodes already have outputColumns set by setNodeColumns
    // Just propagate to downstream nodes
    if (node.type === 'input') {
      const downstreamEdges = edges.filter((e) => e.source === nodeId);
      downstreamEdges.forEach((edge) => {
        get().propagateColumnsFromNode(edge.target);
      });
      return;
    }

    // Get input columns for this node
    const incomingEdges = edges.filter((e) => e.target === nodeId);
    let inputColumns: ColumnInfo[] = [];
    
    if (node.type === 'join') {
      // Join nodes don't have simple inputColumns, they have left/right
      // The outputColumns for join is computed differently
      let leftCols: ColumnInfo[] = [];
      let rightCols: ColumnInfo[] = [];
      
      incomingEdges.forEach((edge) => {
        const sourceNode = nodes.find((n) => n.id === edge.source);
        if (!sourceNode?.data.outputColumns) return;
        
        const handleId = edge.targetHandle;
        if (handleId === 'right') {
          rightCols = sourceNode.data.outputColumns;
        } else {
          leftCols = sourceNode.data.outputColumns;
        }
      });
      
      // Get join conditions to identify join key columns
      const joinConfig = node.data.config as { conditions?: Array<{ left_column: string; right_column: string }> } | undefined;
      const joinConditions = joinConfig?.conditions || [];
      const rightJoinKeys = new Set(joinConditions.map(c => c.right_column));
      const leftColNames = new Set(leftCols.map(c => c.name));
      
      // Build output columns avoiding duplicates
      // 1. Include all left columns
      // 2. Include right columns except join keys (already in left)
      // 3. Rename duplicate column names from right table
      const outputCols: ColumnInfo[] = [...leftCols];
      
      rightCols.forEach((col) => {
        // Skip join key columns from right table (they're duplicates)
        if (rightJoinKeys.has(col.name)) {
          return;
        }
        
        // Check if column name already exists in left table
        if (leftColNames.has(col.name)) {
          // Rename to avoid conflict
          outputCols.push({
            ...col,
            name: `right_${col.name}`,
          });
        } else {
          outputCols.push(col);
        }
      });
      
      // Update join node with left/right input columns
      set({
        nodes: get().nodes.map((n) =>
          n.id === nodeId
            ? {
                ...n,
                data: {
                  ...n.data,
                  leftInputColumns: leftCols,
                  rightInputColumns: rightCols,
                  // Join outputs deduplicated columns
                  outputColumns: outputCols,
                },
              }
            : n
        ),
      });
    } else {
      // For other nodes, gather input columns from all upstream nodes
      incomingEdges.forEach((edge) => {
        const sourceNode = nodes.find((n) => n.id === edge.source);
        if (sourceNode?.data.outputColumns) {
          inputColumns.push(...sourceNode.data.outputColumns);
        }
      });
      
      // Calculate output columns based on node type
      let outputColumns: ColumnInfo[] = inputColumns;
      
      // For select node, filter columns based on selection
      if (node.type === 'select' && node.data.config) {
        const config = node.data.config as { columns?: Array<{ name: string }> };
        if (config.columns && config.columns.length > 0) {
          const selectedNames = config.columns.map(c => c.name);
          outputColumns = inputColumns.filter(col => selectedNames.includes(col.name));
        }
      }
      
      // Update the node with input and output columns
      set({
        nodes: get().nodes.map((n) =>
          n.id === nodeId
            ? {
                ...n,
                data: {
                  ...n.data,
                  inputColumns: inputColumns,
                  outputColumns: outputColumns,
                },
              }
            : n
        ),
      });
    }
    
    // Now propagate to all downstream nodes
    const downstreamEdges = edges.filter((e) => e.source === nodeId);
    downstreamEdges.forEach((edge) => {
      get().propagateColumnsFromNode(edge.target);
    });
  },

  propagateColumns: (sourceNodeId) => {
    // This is called when a source node's columns are set
    // Propagate to immediate downstream nodes first
    get().propagateColumnsFromNode(sourceNodeId);
  },

  getUpstreamColumns: (nodeId) => {
    const { nodes, edges } = get();
    const incomingEdges = edges.filter((e) => e.target === nodeId);
    
    if (incomingEdges.length === 0) return [];
    
    // Get all columns from upstream nodes
    const allColumns: ColumnInfo[] = [];
    incomingEdges.forEach((edge) => {
      const sourceNode = nodes.find((n) => n.id === edge.source);
      if (sourceNode?.data.outputColumns) {
        allColumns.push(...sourceNode.data.outputColumns);
      }
    });
    
    return allColumns;
  },

  getUpstreamColumnsForJoin: (nodeId) => {
    const { nodes, edges } = get();
    const incomingEdges = edges.filter((e) => e.target === nodeId);
    
    let leftColumns: ColumnInfo[] = [];
    let rightColumns: ColumnInfo[] = [];
    
    incomingEdges.forEach((edge) => {
      const sourceNode = nodes.find((n) => n.id === edge.source);
      if (!sourceNode?.data.outputColumns) return;
      
      // Determine if this is left or right input based on handle
      const handleId = edge.targetHandle;
      if (handleId === 'right') {
        rightColumns = sourceNode.data.outputColumns;
      } else {
        // Default to left
        leftColumns = sourceNode.data.outputColumns;
      }
    });
    
    return { left: leftColumns, right: rightColumns };
  },

  // Selection
  setSelectedNode: (nodeId) => {
    set({ selectedNodeId: nodeId });
  },

  // Preview
  setPreview: (nodeId, data) => {
    set({
      previewNodeId: nodeId,
      previewData: data,
      isPreviewOpen: data !== null,
    });
  },

  // Loading/Error
  setLoading: (loading) => {
    set({ isLoading: loading });
  },

  setError: (error) => {
    set({ error });
  },

  // Workflow meta
  setWorkflowMeta: (id, name, description) => {
    set({
      workflowId: id,
      workflowName: name,
      workflowDescription: description,
    });
  },

  loadWorkflow: (nodes, edges, id, name, description) => {
    set({
      nodes,
      edges,
      workflowId: id,
      workflowName: name,
      workflowDescription: description,
      isDirty: false,
      selectedNodeId: null,
    });
  },

  clearWorkflow: () => {
    set({
      nodes: [],
      edges: [],
      workflowId: null,
  workflowName: '新規ワークフロー',
      workflowDescription: '',
      isDirty: false,
      selectedNodeId: null,
      previewData: null,
      previewNodeId: null,
    });
  },

  setDirty: (dirty) => {
    set({ isDirty: dirty });
  },

  // UI toggles
  togglePanel: () => {
    set({ isPanelOpen: !get().isPanelOpen });
  },

  togglePreview: () => {
    set({ isPreviewOpen: !get().isPreviewOpen });
  },
}));

import { useState, useEffect } from 'react';
import { X, Eye, Trash2 } from 'lucide-react';
import { useWorkflowStore } from '../../store/workflowStore';
import { tableAPI, executeAPI } from '../../utils/api';
import { 
  NodeType, 
  InputNodeConfig, 
  FilterNodeConfig, 
  SelectNodeConfig, 
  SortNodeConfig, 
  AggregateNodeConfig, 
  OutputNodeConfig, 
  LimitNodeConfig, 
  JoinNodeConfig, 
  NodeConfig,
  ColumnInfo 
} from '../../types';
import ColumnSelector, { SingleColumnDropdown } from './ColumnSelector';
import FilterBuilder from './FilterBuilder';
import JoinKeyMapper from './JoinKeyMapper';

export default function ConfigPanel() {
  const {
    nodes,
    edges,
    selectedNodeId,
    setSelectedNode,
    updateNodeConfig,
    deleteNode,
    setPreview,
    setLoading,
    setError,
    setNodeColumns,
    getUpstreamColumns,
    getUpstreamColumnsForJoin,
  } = useWorkflowStore();

  const selectedNode = nodes.find((n) => n.id === selectedNodeId);

  if (!selectedNode) {
    return (
      <div className="w-80 bg-white border-l border-gray-200 p-4">
        <p className="text-gray-500 text-sm">設定するノードを選択してください</p>
      </div>
    );
  }

  const handlePreview = async () => {
    setLoading(true);
    try {
      const result = await executeAPI.preview({
        nodes: nodes.map(n => ({
          id: n.id,
          type: n.type,
          position: n.position,
          data: n.data,
        })),
        edges: edges.map(e => ({
          id: e.id,
          source: e.source,
          target: e.target,
          sourceHandle: e.sourceHandle,
          targetHandle: e.targetHandle,
        })),
        target_node_id: selectedNode.id,
        limit: 100,
      });
      
      if (result.success) {
        setPreview(selectedNode.id, {
          columns: result.columns,
          data: result.data,
          total_rows: result.row_count,
          generated_sql: result.generated_sql,
        });
      } else {
        setError(result.error || 'Preview failed');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Preview failed');
    } finally {
      setLoading(false);
    }
  };

  // Get upstream columns for this node
  const upstreamColumns = selectedNode.type === 'join' 
    ? [] 
    : getUpstreamColumns(selectedNode.id);
  
  const joinColumns = selectedNode.type === 'join'
    ? getUpstreamColumnsForJoin(selectedNode.id)
    : { left: [], right: [] };

  return (
    <div className="w-80 bg-white border-l border-gray-200 flex flex-col h-full">
      <div className="p-4 border-b border-gray-200 flex items-center justify-between">
        <h3 className="font-semibold text-gray-800">{selectedNode.data.label}</h3>
        <button
          onClick={() => setSelectedNode(null)}
          className="p-1 hover:bg-gray-100 rounded"
        >
          <X size={18} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        <NodeConfigForm
          nodeType={selectedNode.type as NodeType}
          config={selectedNode.data.config}
          onUpdate={(config) => updateNodeConfig(selectedNode.id, config)}
          upstreamColumns={upstreamColumns}
          joinColumns={joinColumns}
          onColumnsLoaded={(columns) => setNodeColumns(selectedNode.id, columns)}
        />
      </div>

      <div className="p-4 border-t border-gray-200 space-y-2">
        <button
          onClick={handlePreview}
          className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-snowflake-blue text-white rounded-lg hover:bg-snowflake-darkblue transition-colors"
        >
          <Eye size={16} />
          データプレビュー
        </button>
        <button
          onClick={() => {
            deleteNode(selectedNode.id);
            setSelectedNode(null);
          }}
          className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors"
        >
          <Trash2 size={16} />
          ノードを削除
        </button>
      </div>
    </div>
  );
}

interface NodeConfigFormProps {
  nodeType: NodeType;
  config: NodeConfig;
  onUpdate: (config: Record<string, unknown>) => void;
  upstreamColumns: ColumnInfo[];
  joinColumns: { left: ColumnInfo[]; right: ColumnInfo[] };
  onColumnsLoaded: (columns: ColumnInfo[]) => void;
}

function NodeConfigForm({ nodeType, config, onUpdate, upstreamColumns, joinColumns, onColumnsLoaded }: NodeConfigFormProps) {
  switch (nodeType) {
    case 'input':
      return <InputConfig config={config as unknown as InputNodeConfig} onUpdate={onUpdate} onColumnsLoaded={onColumnsLoaded} />;
    case 'filter':
      return <FilterConfig config={config as unknown as FilterNodeConfig} onUpdate={onUpdate} upstreamColumns={upstreamColumns} />;
    case 'select':
      return <SelectConfig config={config as unknown as SelectNodeConfig} onUpdate={onUpdate} upstreamColumns={upstreamColumns} />;
    case 'sort':
      return <SortConfig config={config as unknown as SortNodeConfig} onUpdate={onUpdate} upstreamColumns={upstreamColumns} />;
    case 'aggregate':
      return <AggregateConfig config={config as unknown as AggregateNodeConfig} onUpdate={onUpdate} upstreamColumns={upstreamColumns} />;
    case 'join':
      return <JoinConfig config={config as unknown as JoinNodeConfig} onUpdate={onUpdate} joinColumns={joinColumns} />;
    case 'limit':
      return <LimitConfig config={config as unknown as LimitNodeConfig} onUpdate={onUpdate} />;
    case 'output':
      return <OutputConfig config={config as unknown as OutputNodeConfig} onUpdate={onUpdate} />;
    default:
      return <p className="text-gray-500 text-sm">設定項目はありません</p>;
  }
}

// Input Node Config
function InputConfig({ 
  config, 
  onUpdate, 
  onColumnsLoaded 
}: { 
  config: InputNodeConfig; 
  onUpdate: (c: Record<string, unknown>) => void;
  onColumnsLoaded: (columns: ColumnInfo[]) => void;
}) {
  const [databases, setDatabases] = useState<string[]>([]);
  const [schemas, setSchemas] = useState<string[]>([]);
  const [tables, setTables] = useState<string[]>([]);
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading('databases');
    setError(null);
    tableAPI.listDatabases()
      .then((res) => {
        setDatabases(res.databases.map((d) => d.name));
        setLoading(null);
      })
      .catch((err) => {
        console.error('Failed to load databases:', err);
        setError(`データベース一覧の取得に失敗しました: ${err.message}`);
        setLoading(null);
      });
  }, []);

  useEffect(() => {
    if (config.database) {
      setLoading('schemas');
      setError(null);
      tableAPI.listSchemas(config.database)
        .then((res) => {
          setSchemas(res.schemas.map((s) => s.name));
          setLoading(null);
        })
        .catch((err) => {
          console.error('Failed to load schemas:', err);
          setError(`スキーマ一覧の取得に失敗しました: ${err.message}`);
          setLoading(null);
        });
    } else {
      setSchemas([]);
    }
  }, [config.database]);

  useEffect(() => {
    if (config.database && config.schema) {
      setLoading('tables');
      setError(null);
      tableAPI.listTables(config.database, config.schema)
        .then((res) => {
          setTables(res.tables.map((t) => t.name));
          setLoading(null);
        })
        .catch((err) => {
          console.error('Failed to load tables:', err);
          setError(`テーブル一覧の取得に失敗しました: ${err.message}`);
          setLoading(null);
        });
    } else {
      setTables([]);
    }
  }, [config.database, config.schema]);

  // Load columns when table is selected
  useEffect(() => {
    if (config.database && config.schema && config.table) {
      setLoading('columns');
      setError(null);
      tableAPI.getTableSchema(config.database, config.schema, config.table)
        .then((res) => {
          onColumnsLoaded(res.columns);
          setLoading(null);
        })
        .catch((err) => {
          console.error('Failed to load columns:', err);
          setError(`カラム情報の取得に失敗しました: ${err.message}`);
          setLoading(null);
        });
    }
  }, [config.database, config.schema, config.table, onColumnsLoaded]);

  return (
    <div className="space-y-4">
      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-red-600 text-sm">{error}</p>
          <button 
            onClick={() => window.location.reload()} 
            className="text-red-600 text-xs underline mt-1"
          >
            ページを再読み込み
          </button>
        </div>
      )}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">データベース</label>
        <select
          value={config.database || ''}
          onChange={(e) => onUpdate({ database: e.target.value, schema: '', table: '' })}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
          disabled={loading === 'databases'}
        >
          <option value="">
            {loading === 'databases' ? '読み込み中...' : databases.length === 0 ? 'データベースがありません' : 'データベースを選択...'}
          </option>
          {databases.map((db) => (
            <option key={db} value={db}>{db}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">スキーマ</label>
        <select
          value={config.schema || ''}
          onChange={(e) => onUpdate({ schema: e.target.value, table: '' })}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
          disabled={!config.database || loading === 'schemas'}
        >
          <option value="">
            {loading === 'schemas' ? '読み込み中...' : 'スキーマを選択...'}
          </option>
          {schemas.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">テーブル</label>
        <select
          value={config.table || ''}
          onChange={(e) => onUpdate({ table: e.target.value })}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
          disabled={!config.schema || loading === 'tables'}
        >
          <option value="">
            {loading === 'tables' ? '読み込み中...' : 'テーブルを選択...'}
          </option>
          {tables.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
      </div>
      {loading === 'columns' && (
        <p className="text-sm text-gray-500">カラム情報を読み込み中...</p>
      )}
    </div>
  );
}

// Filter Node Config - Using new FilterBuilder
function FilterConfig({ 
  config, 
  onUpdate,
  upstreamColumns,
}: { 
  config: FilterNodeConfig; 
  onUpdate: (c: Record<string, unknown>) => void;
  upstreamColumns: ColumnInfo[];
}) {
  return (
    <FilterBuilder
      availableColumns={upstreamColumns}
      conditions={config.conditions || []}
      logic={config.logic || 'AND'}
      onConditionsChange={(conditions) => onUpdate({ conditions })}
      onLogicChange={(logic) => onUpdate({ logic })}
    />
  );
}

// Select Node Config - Using new ColumnSelector
function SelectConfig({ 
  config, 
  onUpdate,
  upstreamColumns,
}: { 
  config: SelectNodeConfig; 
  onUpdate: (c: Record<string, unknown>) => void;
  upstreamColumns: ColumnInfo[];
}) {
  const selectedColumnNames = (config.columns || []).map(c => typeof c === 'string' ? c : c.name);

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">選択カラム</label>
        <ColumnSelector
          availableColumns={upstreamColumns}
          selectedColumns={selectedColumnNames}
          onSelectionChange={(columns) => onUpdate({ columns: columns.map(name => ({ name })) })}
          mode="checkbox"
          emptyMessage="上流ノードからカラム情報を取得できません"
        />
      </div>
      {selectedColumnNames.length === 0 && upstreamColumns.length > 0 && (
        <p className="text-xs text-gray-500 bg-blue-50 p-2 rounded">
          💡 カラムを選択しない場合、すべてのカラムが出力されます
        </p>
      )}
    </div>
  );
}

// Sort Node Config - Using new ColumnSelector
function SortConfig({ 
  config, 
  onUpdate,
  upstreamColumns,
}: { 
  config: SortNodeConfig; 
  onUpdate: (c: Record<string, unknown>) => void;
  upstreamColumns: ColumnInfo[];
}) {
  const columns = config.columns || [];

  const addSortColumn = (columnName: string) => {
    if (columnName && !columns.some(c => c.column === columnName)) {
      onUpdate({
        columns: [...columns, { column: columnName, direction: 'ASC' }],
      });
    }
  };

  const updateSortColumn = (index: number, field: string, value: string) => {
    const newColumns = [...columns];
    newColumns[index] = { ...newColumns[index], [field]: value };
    onUpdate({ columns: newColumns });
  };

  const removeSortColumn = (index: number) => {
    onUpdate({ columns: columns.filter((_, i) => i !== index) });
  };

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">ソートカラムを追加</label>
        <SingleColumnDropdown
          availableColumns={upstreamColumns.filter(c => !columns.some(sc => sc.column === c.name))}
          selectedColumn=""
          onSelect={addSortColumn}
          placeholder="カラムを選択して追加..."
        />
      </div>

      {columns.length > 0 && (
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">ソート順序</label>
          <div className="space-y-2">
            {columns.map((col, index) => (
              <div key={index} className="flex items-center gap-2 bg-gray-50 rounded-lg p-2">
                <span className="flex-1 text-sm font-medium truncate">{col.column}</span>
                <select
                  value={col.direction}
                  onChange={(e) => updateSortColumn(index, 'direction', e.target.value)}
                  className="border border-gray-300 rounded px-2 py-1 text-sm"
                >
                  <option value="ASC">昇順 ↑</option>
                  <option value="DESC">降順 ↓</option>
                </select>
                <button 
                  onClick={() => removeSortColumn(index)} 
                  className="p-1 text-red-500 hover:bg-red-50 rounded"
                >
                  <X size={16} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// Aggregate Node Config - Using new ColumnSelector
function AggregateConfig({ 
  config, 
  onUpdate,
  upstreamColumns,
}: { 
  config: AggregateNodeConfig; 
  onUpdate: (c: Record<string, unknown>) => void;
  upstreamColumns: ColumnInfo[];
}) {
  const groupBy = config.group_by || [];
  const aggregations = config.aggregations || [];

  const addAggregation = () => {
    onUpdate({
      aggregations: [...aggregations, { column: '', function: 'COUNT', alias: '' }],
    });
  };

  const updateAggregation = (index: number, field: string, value: string) => {
    const newAggs = [...aggregations];
    newAggs[index] = { ...newAggs[index], [field]: value };
    onUpdate({ aggregations: newAggs });
  };

  const removeAggregation = (index: number) => {
    onUpdate({ aggregations: aggregations.filter((_, i) => i !== index) });
  };

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">グループ化カラム</label>
        <ColumnSelector
          availableColumns={upstreamColumns}
          selectedColumns={groupBy}
          onSelectionChange={(columns) => onUpdate({ group_by: columns })}
          mode="checkbox"
          emptyMessage="上流ノードからカラム情報を取得できません"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">集計関数</label>
        <div className="space-y-2">
          {aggregations.map((agg, index) => (
            <div key={index} className="bg-gray-50 rounded-lg p-2 space-y-2">
              <div className="flex gap-2">
                <select
                  value={agg.function}
                  onChange={(e) => updateAggregation(index, 'function', e.target.value)}
                  className="border border-gray-300 rounded px-2 py-1 text-sm"
                >
                  <option value="COUNT">COUNT</option>
                  <option value="SUM">SUM</option>
                  <option value="AVG">AVG</option>
                  <option value="MIN">MIN</option>
                  <option value="MAX">MAX</option>
                  <option value="COUNT_DISTINCT">COUNT DISTINCT</option>
                </select>
                <SingleColumnDropdown
                  availableColumns={upstreamColumns}
                  selectedColumn={agg.column}
                  onSelect={(col) => updateAggregation(index, 'column', col)}
                  placeholder="カラム..."
                />
                <button 
                  onClick={() => removeAggregation(index)} 
                  className="p-1 text-red-500 hover:bg-red-50 rounded"
                >
                  <X size={16} />
                </button>
              </div>
              <input
                type="text"
                placeholder="別名（オプション）"
                value={agg.alias}
                onChange={(e) => updateAggregation(index, 'alias', e.target.value)}
                className="w-full border border-gray-300 rounded px-2 py-1 text-sm"
              />
            </div>
          ))}
        </div>
        <button 
          onClick={addAggregation} 
          className="mt-2 text-sm text-snowflake-blue hover:underline"
        >
          + 集計を追加
        </button>
      </div>
    </div>
  );
}

// Join Node Config - Using new JoinKeyMapper
function JoinConfig({ 
  config, 
  onUpdate,
  joinColumns,
}: { 
  config: JoinNodeConfig; 
  onUpdate: (c: Record<string, unknown>) => void;
  joinColumns: { left: ColumnInfo[]; right: ColumnInfo[] };
}) {
  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">結合タイプ</label>
        <select
          value={config.join_type || 'INNER'}
          onChange={(e) => onUpdate({ join_type: e.target.value })}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
        >
          <option value="INNER">内部結合（INNER JOIN）</option>
          <option value="LEFT">左外部結合（LEFT JOIN）</option>
          <option value="RIGHT">右外部結合（RIGHT JOIN）</option>
          <option value="FULL">完全外部結合（FULL OUTER JOIN）</option>
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">結合キー</label>
        <JoinKeyMapper
          leftColumns={joinColumns.left}
          rightColumns={joinColumns.right}
          joinConditions={config.conditions || []}
          onConditionsChange={(conditions) => onUpdate({ conditions })}
        />
      </div>
    </div>
  );
}

// Limit Node Config
function LimitConfig({ config, onUpdate }: { config: LimitNodeConfig; onUpdate: (c: Record<string, unknown>) => void }) {
  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">件数制限</label>
        <input
          type="number"
          value={config.limit || 100}
          onChange={(e) => onUpdate({ limit: parseInt(e.target.value) || 100 })}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
          min={1}
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">オフセット</label>
        <input
          type="number"
          value={config.offset || 0}
          onChange={(e) => onUpdate({ offset: parseInt(e.target.value) || 0 })}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
          min={0}
        />
      </div>
    </div>
  );
}

// Output Node Config
function OutputConfig({ config, onUpdate }: { config: OutputNodeConfig; onUpdate: (c: Record<string, unknown>) => void }) {
  const [databases, setDatabases] = useState<string[]>([]);
  const [schemas, setSchemas] = useState<string[]>([]);

  useEffect(() => {
    tableAPI.listDatabases().then((res) => setDatabases(res.databases.map((d) => d.name)));
  }, []);

  useEffect(() => {
    if (config.database) {
      tableAPI.listSchemas(config.database).then((res) => setSchemas(res.schemas.map((s) => s.name)));
    }
  }, [config.database]);

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">データベース</label>
        <select
          value={config.database || ''}
          onChange={(e) => onUpdate({ database: e.target.value, schema: '' })}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
        >
          <option value="">データベースを選択...</option>
          {databases.map((db) => (
            <option key={db} value={db}>{db}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">スキーマ</label>
        <select
          value={config.schema || ''}
          onChange={(e) => onUpdate({ schema: e.target.value })}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
          disabled={!config.database}
        >
          <option value="">スキーマを選択...</option>
          {schemas.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">テーブル名</label>
        <input
          type="text"
          value={config.table || ''}
          onChange={(e) => onUpdate({ table: e.target.value })}
          placeholder="テーブル名を入力"
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">書き込みモード</label>
        <select
          value={config.mode || 'CREATE'}
          onChange={(e) => onUpdate({ mode: e.target.value })}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
        >
          <option value="CREATE">テーブルを作成または置換</option>
          <option value="APPEND">テーブルに追記</option>
          <option value="REPLACE">切り捨てて挿入</option>
        </select>
      </div>
    </div>
  );
}

import { useState, useEffect } from 'react';
import { Database, Table, RefreshCw, AlertCircle, Info } from 'lucide-react';
import { TriggerConfig } from '../../types';
import { tableAPI } from '../../utils/api';

interface TriggerBuilderProps {
  trigger: TriggerConfig;
  onChange: (trigger: TriggerConfig) => void;
}

interface DatabaseInfo {
  name: string;
  schemas: string[];
}

export default function TriggerBuilder({ trigger, onChange }: TriggerBuilderProps) {
  const [databases, setDatabases] = useState<DatabaseInfo[]>([]);
  const [tables, setTables] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch databases on mount
  useEffect(() => {
    fetchDatabases();
  }, []);

  // Fetch tables when database/schema changes
  useEffect(() => {
    if (trigger.source_database && trigger.source_schema) {
      fetchTables(trigger.source_database, trigger.source_schema);
    }
  }, [trigger.source_database, trigger.source_schema]);

  const fetchDatabases = async () => {
    try {
      setLoading(true);
      const response = await tableAPI.list();
      
      // Group tables by database and schema
      const dbMap = new Map<string, Set<string>>();
      response.tables.forEach((table: { database: string; schema: string }) => {
        if (!dbMap.has(table.database)) {
          dbMap.set(table.database, new Set());
        }
        dbMap.get(table.database)!.add(table.schema);
      });

      const dbList: DatabaseInfo[] = [];
      dbMap.forEach((schemas, database) => {
        dbList.push({
          name: database,
          schemas: Array.from(schemas).sort(),
        });
      });

      setDatabases(dbList.sort((a, b) => a.name.localeCompare(b.name)));
    } catch (err) {
      setError('データベース一覧の取得に失敗しました');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchTables = async (database: string, schema: string) => {
    try {
      setLoading(true);
      const response = await tableAPI.list();
      
      const filteredTables = response.tables
        .filter((t: { database: string; schema: string; name: string }) => 
          t.database === database && t.schema === schema
        )
        .map((t: { name: string }) => t.name)
        .sort();

      setTables(filteredTables);
    } catch (err) {
      setError('テーブル一覧の取得に失敗しました');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDatabaseChange = (database: string) => {
    const db = databases.find(d => d.name === database);
    onChange({
      ...trigger,
      source_database: database,
      source_schema: db?.schemas[0] || '',
      source_table: '',
    });
  };

  const handleSchemaChange = (schema: string) => {
    onChange({
      ...trigger,
      source_schema: schema,
      source_table: '',
    });
  };

  const handleTableChange = (table: string) => {
    onChange({
      ...trigger,
      source_table: table,
    });
  };

  const selectedDb = databases.find(d => d.name === trigger.source_database);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <label className="block text-sm font-medium text-gray-700">
          トリガー設定
        </label>
        <button
          onClick={fetchDatabases}
          disabled={loading}
          className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          更新
        </button>
      </div>

      {/* Info box */}
      <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-lg p-3">
        <Info size={16} className="text-amber-600 mt-0.5 flex-shrink-0" />
        <div className="text-sm text-amber-800">
          指定したテーブルにデータが挿入・更新・削除されると、ワークフローが自動的に実行されます。
          Snowflake STREAMを使用してデータ変更を検知します。
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-lg p-3">
          <AlertCircle size={16} className="text-red-600" />
          <span className="text-sm text-red-600">{error}</span>
        </div>
      )}

      <div className="bg-gray-50 rounded-lg p-4 space-y-4">
        {/* Database Selection */}
        <div>
          <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
            <Database size={14} />
            データベース
          </label>
          <select
            value={trigger.source_database}
            onChange={(e) => handleDatabaseChange(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-snowflake-blue focus:border-transparent"
            disabled={loading}
          >
            <option value="">データベースを選択...</option>
            {databases.map((db) => (
              <option key={db.name} value={db.name}>
                {db.name}
              </option>
            ))}
          </select>
        </div>

        {/* Schema Selection */}
        <div>
          <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
            スキーマ
          </label>
          <select
            value={trigger.source_schema}
            onChange={(e) => handleSchemaChange(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-snowflake-blue focus:border-transparent"
            disabled={!trigger.source_database || loading}
          >
            <option value="">スキーマを選択...</option>
            {selectedDb?.schemas.map((schema) => (
              <option key={schema} value={schema}>
                {schema}
              </option>
            ))}
          </select>
        </div>

        {/* Table Selection */}
        <div>
          <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
            <Table size={14} />
            監視対象テーブル
          </label>
          <select
            value={trigger.source_table}
            onChange={(e) => handleTableChange(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-snowflake-blue focus:border-transparent"
            disabled={!trigger.source_schema || loading}
          >
            <option value="">テーブルを選択...</option>
            {tables.map((table) => (
              <option key={table} value={table}>
                {table}
              </option>
            ))}
          </select>
        </div>

        {/* Stream Type */}
        <div>
          <label className="text-sm font-medium text-gray-700 mb-2 block">
            ストリームタイプ
          </label>
          <div className="flex gap-2">
            <button
              onClick={() => onChange({ ...trigger, stream_type: 'standard' })}
              className={`flex-1 px-4 py-2 text-sm rounded-lg border transition-colors ${
                trigger.stream_type === 'standard'
                  ? 'border-snowflake-blue bg-blue-50 text-snowflake-blue'
                  : 'border-gray-200 text-gray-600 hover:border-gray-300'
              }`}
            >
              <div className="font-medium">標準</div>
              <div className="text-xs opacity-75">INSERT/UPDATE/DELETE を検知</div>
            </button>
            <button
              onClick={() => onChange({ ...trigger, stream_type: 'append_only' })}
              className={`flex-1 px-4 py-2 text-sm rounded-lg border transition-colors ${
                trigger.stream_type === 'append_only'
                  ? 'border-snowflake-blue bg-blue-50 text-snowflake-blue'
                  : 'border-gray-200 text-gray-600 hover:border-gray-300'
              }`}
            >
              <div className="font-medium">追加のみ</div>
              <div className="text-xs opacity-75">INSERT のみを検知</div>
            </button>
          </div>
        </div>

        {/* Check Interval */}
        <div>
          <label className="text-sm font-medium text-gray-700 mb-2 block">
            チェック間隔
          </label>
          <div className="flex items-center gap-2">
            <input
              type="number"
              min={1}
              max={60}
              value={trigger.check_interval_minutes}
              onChange={(e) => onChange({
                ...trigger,
                check_interval_minutes: parseInt(e.target.value) || 5,
              })}
              className="w-20 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-snowflake-blue focus:border-transparent"
            />
            <span className="text-gray-600">分ごとにデータ変更をチェック</span>
          </div>
        </div>
      </div>

      {/* Preview */}
      {trigger.source_table && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
          <div className="text-sm text-blue-800">
            <span className="font-medium">監視対象: </span>
            <code className="bg-blue-100 px-1 rounded">
              {trigger.source_database}.{trigger.source_schema}.{trigger.source_table}
            </code>
            <span className="ml-2">
              ({trigger.stream_type === 'append_only' ? '追加のみ' : '全変更'} / {trigger.check_interval_minutes}分間隔)
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

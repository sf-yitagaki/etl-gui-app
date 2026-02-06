import { useState } from 'react';
import { X, Plus, Filter, Hash, Type, Calendar, ToggleLeft, ChevronDown } from 'lucide-react';
import { ColumnInfo, FilterCondition } from '../../types';

interface FilterBuilderProps {
  availableColumns: ColumnInfo[];
  conditions: FilterCondition[];
  logic: 'AND' | 'OR';
  onConditionsChange: (conditions: FilterCondition[]) => void;
  onLogicChange: (logic: 'AND' | 'OR') => void;
}

// Data type icon mapping
const getDataTypeIcon = (dataType: string) => {
  const type = dataType.toUpperCase();
  if (type.includes('INT') || type.includes('NUMBER') || type.includes('DECIMAL') || type.includes('FLOAT') || type.includes('DOUBLE')) {
    return <Hash size={14} className="text-blue-500" />;
  }
  if (type.includes('DATE') || type.includes('TIME') || type.includes('TIMESTAMP')) {
    return <Calendar size={14} className="text-purple-500" />;
  }
  if (type.includes('BOOL')) {
    return <ToggleLeft size={14} className="text-green-500" />;
  }
  return <Type size={14} className="text-gray-500" />;
};

// Get appropriate operators based on data type
const getOperatorsForType = (dataType: string): { value: string; label: string }[] => {
  const type = dataType.toUpperCase();
  
  const commonOps = [
    { value: '=', label: '等しい（=）' },
    { value: '!=', label: '等しくない（!=）' },
    { value: 'IS NULL', label: 'NULL' },
    { value: 'IS NOT NULL', label: 'NULLではない' },
  ];

  if (type.includes('INT') || type.includes('NUMBER') || type.includes('DECIMAL') || type.includes('FLOAT') || type.includes('DOUBLE')) {
    return [
      ...commonOps,
      { value: '>', label: 'より大きい（>）' },
      { value: '<', label: 'より小さい（<）' },
      { value: '>=', label: '以上（>=）' },
      { value: '<=', label: '以下（<=）' },
      { value: 'BETWEEN', label: '範囲内（BETWEEN）' },
    ];
  }

  if (type.includes('DATE') || type.includes('TIME') || type.includes('TIMESTAMP')) {
    return [
      ...commonOps,
      { value: '>', label: 'より後（>）' },
      { value: '<', label: 'より前（<）' },
      { value: '>=', label: '以降（>=）' },
      { value: '<=', label: '以前（<=）' },
      { value: 'BETWEEN', label: '期間内（BETWEEN）' },
    ];
  }

  if (type.includes('BOOL')) {
    return [
      { value: '=', label: '等しい' },
      { value: 'IS NULL', label: 'NULL' },
      { value: 'IS NOT NULL', label: 'NULLではない' },
    ];
  }

  // String types
  return [
    ...commonOps,
    { value: 'LIKE', label: '含む（LIKE）' },
    { value: 'NOT LIKE', label: '含まない（NOT LIKE）' },
    { value: 'IN', label: 'リスト内（IN）' },
  ];
};

// Determine if operator needs value input
const operatorNeedsValue = (operator: string): boolean => {
  return !['IS NULL', 'IS NOT NULL'].includes(operator);
};

// Determine if operator needs two values (BETWEEN)
const operatorNeedsTwoValues = (operator: string): boolean => {
  return operator === 'BETWEEN';
};

export default function FilterBuilder({
  availableColumns,
  conditions,
  logic,
  onConditionsChange,
  onLogicChange,
}: FilterBuilderProps) {
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);

  const addCondition = () => {
    const newCondition: FilterCondition = {
      column: availableColumns.length > 0 ? availableColumns[0].name : '',
      operator: '=',
      value: '',
    };
    onConditionsChange([...conditions, newCondition]);
    setExpandedIndex(conditions.length);
  };

  const updateCondition = (index: number, updates: Partial<FilterCondition>) => {
    const newConditions = [...conditions];
    newConditions[index] = { ...newConditions[index], ...updates };
    onConditionsChange(newConditions);
  };

  const removeCondition = (index: number) => {
    onConditionsChange(conditions.filter((_, i) => i !== index));
    if (expandedIndex === index) {
      setExpandedIndex(null);
    }
  };

  const getColumnInfo = (columnName: string): ColumnInfo | undefined => {
    return availableColumns.find((c) => c.name === columnName);
  };

  if (availableColumns.length === 0) {
    return (
      <div className="text-center py-6 text-gray-500 text-sm bg-gray-50 rounded-lg border border-dashed border-gray-300">
        <Filter size={24} className="mx-auto mb-2 text-gray-400" />
        <p>フィルターを設定するにはカラム情報が必要です</p>
        <p className="text-xs mt-1">上流ノードを接続してください</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Logic selector */}
      <div className="flex items-center gap-2">
        <span className="text-sm text-gray-600">条件の組み合わせ:</span>
        <div className="flex rounded-lg border border-gray-200 overflow-hidden">
          <button
            onClick={() => onLogicChange('AND')}
            className={`px-3 py-1 text-sm ${
              logic === 'AND'
                ? 'bg-snowflake-blue text-white'
                : 'bg-white text-gray-600 hover:bg-gray-50'
            }`}
          >
            AND（すべて）
          </button>
          <button
            onClick={() => onLogicChange('OR')}
            className={`px-3 py-1 text-sm border-l border-gray-200 ${
              logic === 'OR'
                ? 'bg-snowflake-blue text-white'
                : 'bg-white text-gray-600 hover:bg-gray-50'
            }`}
          >
            OR（いずれか）
          </button>
        </div>
      </div>

      {/* Conditions list */}
      <div className="space-y-2">
        {conditions.map((cond, index) => {
          const columnInfo = getColumnInfo(cond.column);
          const operators = columnInfo ? getOperatorsForType(columnInfo.data_type) : getOperatorsForType('VARCHAR');
          const isExpanded = expandedIndex === index;

          return (
            <div
              key={index}
              className="bg-white rounded-lg border border-gray-200 overflow-hidden"
            >
              {/* Condition header */}
              <div
                className="flex items-center gap-2 px-3 py-2 cursor-pointer hover:bg-gray-50"
                onClick={() => setExpandedIndex(isExpanded ? null : index)}
              >
                <ChevronDown
                  size={16}
                  className={`text-gray-400 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                />
                {columnInfo && getDataTypeIcon(columnInfo.data_type)}
                <span className="font-medium text-sm text-gray-700">{cond.column || '未設定'}</span>
                <span className="text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded">
                  {operators.find((o) => o.value === cond.operator)?.label || cond.operator}
                </span>
                {operatorNeedsValue(cond.operator) && cond.value && (
                  <span className="text-xs text-blue-600 truncate max-w-[100px]">
                    {String(cond.value)}
                  </span>
                )}
                <div className="flex-1" />
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    removeCondition(index);
                  }}
                  className="p-1 hover:bg-red-50 rounded text-red-500"
                >
                  <X size={14} />
                </button>
              </div>

              {/* Expanded condition editor */}
              {isExpanded && (
                <div className="px-3 pb-3 pt-1 border-t border-gray-100 space-y-3">
                  {/* Column selector */}
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">カラム</label>
                    <select
                      value={cond.column}
                      onChange={(e) => updateCondition(index, { column: e.target.value })}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
                    >
                      <option value="">カラムを選択...</option>
                      {availableColumns.map((col) => (
                        <option key={col.name} value={col.name}>
                          {col.name} ({col.data_type})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Operator selector */}
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">条件</label>
                    <select
                      value={cond.operator}
                      onChange={(e) => updateCondition(index, { operator: e.target.value })}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
                    >
                      {operators.map((op) => (
                        <option key={op.value} value={op.value}>
                          {op.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Value input */}
                  {operatorNeedsValue(cond.operator) && (
                    <div>
                      <label className="block text-xs font-medium text-gray-500 mb-1">
                        {operatorNeedsTwoValues(cond.operator) ? '範囲' : '値'}
                      </label>
                      {operatorNeedsTwoValues(cond.operator) ? (
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            placeholder="開始値"
                            value={typeof cond.value === 'object' ? (cond.value as any)?.from || '' : ''}
                            onChange={(e) =>
                              updateCondition(index, {
                                value: { ...(typeof cond.value === 'object' ? cond.value : {}), from: e.target.value } as any,
                              })
                            }
                            className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm"
                          />
                          <span className="text-gray-400">〜</span>
                          <input
                            type="text"
                            placeholder="終了値"
                            value={typeof cond.value === 'object' ? (cond.value as any)?.to || '' : ''}
                            onChange={(e) =>
                              updateCondition(index, {
                                value: { ...(typeof cond.value === 'object' ? cond.value : {}), to: e.target.value } as any,
                              })
                            }
                            className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm"
                          />
                        </div>
                      ) : cond.operator === 'IN' ? (
                        <input
                          type="text"
                          placeholder="値をカンマ区切りで入力（例: A, B, C）"
                          value={String(cond.value || '')}
                          onChange={(e) => updateCondition(index, { value: e.target.value })}
                          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
                        />
                      ) : (
                        <ValueInput
                          columnInfo={columnInfo}
                          value={cond.value}
                          onChange={(value) => updateCondition(index, { value })}
                        />
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Add condition button */}
      <button
        onClick={addCondition}
        className="w-full flex items-center justify-center gap-2 px-3 py-2 border-2 border-dashed border-gray-300 rounded-lg text-gray-500 hover:border-snowflake-blue hover:text-snowflake-blue transition-colors"
      >
        <Plus size={16} />
        条件を追加
      </button>

      {/* Summary */}
      {conditions.length > 0 && (
        <div className="text-xs text-gray-500 bg-gray-50 rounded-lg p-2">
          <span className="font-medium">{conditions.length}</span> 件の条件を
          <span className="font-medium"> {logic === 'AND' ? 'すべて' : 'いずれか'} </span>
          で適用
        </div>
      )}
    </div>
  );
}

// Smart value input based on column type
interface ValueInputProps {
  columnInfo?: ColumnInfo;
  value: string | number | null;
  onChange: (value: string | number) => void;
}

function ValueInput({ columnInfo, value, onChange }: ValueInputProps) {
  const dataType = columnInfo?.data_type.toUpperCase() || 'VARCHAR';

  // Boolean input
  if (dataType.includes('BOOL')) {
    return (
      <select
        value={String(value || '')}
        onChange={(e) => onChange(e.target.value)}
        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
      >
        <option value="">選択...</option>
        <option value="true">TRUE</option>
        <option value="false">FALSE</option>
      </select>
    );
  }

  // Date input
  if (dataType.includes('DATE') && !dataType.includes('TIME')) {
    return (
      <input
        type="date"
        value={String(value || '')}
        onChange={(e) => onChange(e.target.value)}
        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
      />
    );
  }

  // Datetime input
  if (dataType.includes('TIMESTAMP') || dataType.includes('DATETIME')) {
    return (
      <input
        type="datetime-local"
        value={String(value || '')}
        onChange={(e) => onChange(e.target.value)}
        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
      />
    );
  }

  // Number input
  if (dataType.includes('INT') || dataType.includes('NUMBER') || dataType.includes('DECIMAL') || dataType.includes('FLOAT') || dataType.includes('DOUBLE')) {
    return (
      <input
        type="number"
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value)}
        placeholder="数値を入力"
        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
      />
    );
  }

  // Default text input
  return (
    <input
      type="text"
      value={String(value || '')}
      onChange={(e) => onChange(e.target.value)}
      placeholder="値を入力"
      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
    />
  );
}

import { useState, useMemo } from 'react';
import { Check, Search, GripVertical, Hash, Type, Calendar, ToggleLeft } from 'lucide-react';
import { ColumnInfo } from '../../types';

interface ColumnSelectorProps {
  availableColumns: ColumnInfo[];
  selectedColumns: string[];
  onSelectionChange: (columns: string[]) => void;
  mode?: 'checkbox' | 'single' | 'reorderable';
  placeholder?: string;
  emptyMessage?: string;
  showDataTypes?: boolean;
}

// Data type icon mapping
const getDataTypeIcon = (dataType: string) => {
  const type = dataType.toUpperCase();
  if (type.includes('INT') || type.includes('NUMBER') || type.includes('DECIMAL') || type.includes('FLOAT') || type.includes('DOUBLE')) {
    return <Hash size={12} className="text-blue-500" />;
  }
  if (type.includes('DATE') || type.includes('TIME') || type.includes('TIMESTAMP')) {
    return <Calendar size={12} className="text-purple-500" />;
  }
  if (type.includes('BOOL')) {
    return <ToggleLeft size={12} className="text-green-500" />;
  }
  return <Type size={12} className="text-gray-500" />;
};

export default function ColumnSelector({
  availableColumns,
  selectedColumns,
  onSelectionChange,
  mode = 'checkbox',
  placeholder = 'カラムを検索...',
  emptyMessage = '利用可能なカラムがありません',
  showDataTypes = true,
}: ColumnSelectorProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);

  const filteredColumns = useMemo(() => {
    if (!searchTerm) return availableColumns;
    const term = searchTerm.toLowerCase();
    return availableColumns.filter(
      (col) =>
        col.name.toLowerCase().includes(term) ||
        col.data_type.toLowerCase().includes(term)
    );
  }, [availableColumns, searchTerm]);

  const handleToggle = (columnName: string) => {
    if (mode === 'single') {
      onSelectionChange([columnName]);
    } else {
      if (selectedColumns.includes(columnName)) {
        onSelectionChange(selectedColumns.filter((c) => c !== columnName));
      } else {
        onSelectionChange([...selectedColumns, columnName]);
      }
    }
  };

  const handleSelectAll = () => {
    if (selectedColumns.length === availableColumns.length) {
      onSelectionChange([]);
    } else {
      onSelectionChange(availableColumns.map((c) => c.name));
    }
  };

  const handleDragStart = (index: number) => {
    setDraggedIndex(index);
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === index) return;

    const newSelection = [...selectedColumns];
    const [removed] = newSelection.splice(draggedIndex, 1);
    newSelection.splice(index, 0, removed);
    onSelectionChange(newSelection);
    setDraggedIndex(index);
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
  };

  if (availableColumns.length === 0) {
    return (
      <div className="text-center py-4 text-gray-500 text-sm bg-gray-50 rounded-lg border border-dashed border-gray-300">
        <p>{emptyMessage}</p>
        <p className="text-xs mt-1">上流ノードを接続してください</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {/* Search */}
      <div className="relative">
        <Search size={14} className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder={placeholder}
          className="w-full pl-7 pr-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:ring-1 focus:ring-snowflake-blue focus:border-snowflake-blue"
        />
      </div>

      {/* Select All (for checkbox mode) */}
      {mode === 'checkbox' && (
        <div className="flex items-center justify-between text-xs text-gray-500 px-1">
          <span>{selectedColumns.length} / {availableColumns.length} 選択中</span>
          <button
            onClick={handleSelectAll}
            className="text-snowflake-blue hover:underline"
          >
            {selectedColumns.length === availableColumns.length ? 'すべて解除' : 'すべて選択'}
          </button>
        </div>
      )}

      {/* Column List */}
      <div className="max-h-48 overflow-y-auto border border-gray-200 rounded-lg divide-y divide-gray-100">
        {mode === 'reorderable' ? (
          // Reorderable mode: show only selected columns with drag handles
          selectedColumns.length === 0 ? (
            <div className="p-3 text-center text-gray-400 text-sm">
              カラムが選択されていません
            </div>
          ) : (
            selectedColumns.map((colName, index) => {
              const colInfo = availableColumns.find((c) => c.name === colName);
              return (
                <div
                  key={colName}
                  draggable
                  onDragStart={() => handleDragStart(index)}
                  onDragOver={(e) => handleDragOver(e, index)}
                  onDragEnd={handleDragEnd}
                  className={`flex items-center gap-2 px-2 py-1.5 bg-white hover:bg-gray-50 cursor-move ${
                    draggedIndex === index ? 'opacity-50' : ''
                  }`}
                >
                  <GripVertical size={14} className="text-gray-400 flex-shrink-0" />
                  {showDataTypes && colInfo && getDataTypeIcon(colInfo.data_type)}
                  <span className="flex-1 text-sm truncate">{colName}</span>
                  {showDataTypes && colInfo && (
                    <span className="text-xs text-gray-400">{colInfo.data_type}</span>
                  )}
                </div>
              );
            })
          )
        ) : (
          // Checkbox or single select mode
          filteredColumns.map((col) => {
            const isSelected = selectedColumns.includes(col.name);
            return (
              <div
                key={col.name}
                onClick={() => handleToggle(col.name)}
                className={`flex items-center gap-2 px-2 py-1.5 cursor-pointer transition-colors ${
                  isSelected ? 'bg-blue-50' : 'hover:bg-gray-50'
                }`}
              >
                <div
                  className={`w-4 h-4 rounded border flex items-center justify-center flex-shrink-0 ${
                    isSelected
                      ? 'bg-snowflake-blue border-snowflake-blue'
                      : 'border-gray-300'
                  }`}
                >
                  {isSelected && <Check size={12} className="text-white" />}
                </div>
                {showDataTypes && getDataTypeIcon(col.data_type)}
                <span className="flex-1 text-sm truncate">{col.name}</span>
                {showDataTypes && (
                  <span className="text-xs text-gray-400">{col.data_type}</span>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Filtered results info */}
      {searchTerm && filteredColumns.length !== availableColumns.length && (
        <p className="text-xs text-gray-400 px-1">
          {filteredColumns.length} 件の結果
        </p>
      )}
    </div>
  );
}

// Single column dropdown selector
interface SingleColumnDropdownProps {
  availableColumns: ColumnInfo[];
  selectedColumn: string;
  onSelect: (column: string) => void;
  placeholder?: string;
  showDataTypes?: boolean;
}

export function SingleColumnDropdown({
  availableColumns,
  selectedColumn,
  onSelect,
  placeholder = 'カラムを選択...',
  showDataTypes = true,
}: SingleColumnDropdownProps) {
  if (availableColumns.length === 0) {
    return (
      <select disabled className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-gray-50 text-gray-400">
        <option>上流ノードを接続してください</option>
      </select>
    );
  }

  return (
    <select
      value={selectedColumn}
      onChange={(e) => onSelect(e.target.value)}
      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
    >
      <option value="">{placeholder}</option>
      {availableColumns.map((col) => (
        <option key={col.name} value={col.name}>
          {col.name} {showDataTypes ? `(${col.data_type})` : ''}
        </option>
      ))}
    </select>
  );
}

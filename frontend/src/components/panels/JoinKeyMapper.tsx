import { useState, useRef, useEffect, useCallback } from 'react';
import { X, Link2, Zap, Hash, Type, Calendar, ToggleLeft } from 'lucide-react';
import { ColumnInfo, JoinCondition } from '../../types';

interface JoinKeyMapperProps {
  leftColumns: ColumnInfo[];
  rightColumns: ColumnInfo[];
  joinConditions: JoinCondition[];
  onConditionsChange: (conditions: JoinCondition[]) => void;
  leftLabel?: string;
  rightLabel?: string;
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

export default function JoinKeyMapper({
  leftColumns,
  rightColumns,
  joinConditions,
  onConditionsChange,
  leftLabel = '左テーブル',
  rightLabel = '右テーブル',
}: JoinKeyMapperProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [dragState, setDragState] = useState<{
    isDragging: boolean;
    sourceColumn: string;
    sourceSide: 'left' | 'right';
    mousePosition: { x: number; y: number };
  } | null>(null);

  // Auto-suggest matching columns
  const suggestMatches = useCallback(() => {
    const suggestions: JoinCondition[] = [];
    
    leftColumns.forEach((leftCol) => {
      const matchingRight = rightColumns.find(
        (rightCol) =>
          rightCol.name.toLowerCase() === leftCol.name.toLowerCase() &&
          !joinConditions.some(
            (c) => c.left_column === leftCol.name || c.right_column === rightCol.name
          )
      );
      if (matchingRight) {
        suggestions.push({
          left_column: leftCol.name,
          right_column: matchingRight.name,
        });
      }
    });

    if (suggestions.length > 0) {
      onConditionsChange([...joinConditions, ...suggestions]);
    }
  }, [leftColumns, rightColumns, joinConditions, onConditionsChange]);

  const handleDragStart = (columnName: string, side: 'left' | 'right', e: React.MouseEvent) => {
    e.preventDefault();
    setDragState({
      isDragging: true,
      sourceColumn: columnName,
      sourceSide: side,
      mousePosition: { x: e.clientX, y: e.clientY },
    });
  };

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (dragState?.isDragging) {
      setDragState((prev) =>
        prev ? { ...prev, mousePosition: { x: e.clientX, y: e.clientY } } : null
      );
    }
  }, [dragState?.isDragging]);

  const handleMouseUp = useCallback((e: MouseEvent) => {
    if (!dragState?.isDragging) return;

    const target = e.target as HTMLElement;
    const columnElement = target.closest('[data-column]');
    
    if (columnElement) {
      const targetColumn = columnElement.getAttribute('data-column');
      const targetSide = columnElement.getAttribute('data-side') as 'left' | 'right';
      
      if (targetColumn && targetSide !== dragState.sourceSide) {
        const leftCol = dragState.sourceSide === 'left' ? dragState.sourceColumn : targetColumn;
        const rightCol = dragState.sourceSide === 'right' ? dragState.sourceColumn : targetColumn;
        
        // Check if this connection already exists
        const exists = joinConditions.some(
          (c) => c.left_column === leftCol && c.right_column === rightCol
        );
        
        if (!exists) {
          onConditionsChange([
            ...joinConditions,
            { left_column: leftCol, right_column: rightCol },
          ]);
        }
      }
    }
    
    setDragState(null);
  }, [dragState, joinConditions, onConditionsChange]);

  useEffect(() => {
    if (dragState?.isDragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
      return () => {
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [dragState?.isDragging, handleMouseMove, handleMouseUp]);

  const removeCondition = (index: number) => {
    onConditionsChange(joinConditions.filter((_, i) => i !== index));
  };

  const getColumnPosition = (columnName: string, side: 'left' | 'right'): { x: number; y: number } | null => {
    if (!containerRef.current) return null;
    const selector = `[data-column="${columnName}"][data-side="${side}"]`;
    const element = containerRef.current.querySelector(selector);
    if (!element) return null;
    
    const containerRect = containerRef.current.getBoundingClientRect();
    const elementRect = element.getBoundingClientRect();
    
    return {
      x: side === 'left' 
        ? elementRect.right - containerRect.left 
        : elementRect.left - containerRect.left,
      y: elementRect.top - containerRect.top + elementRect.height / 2,
    };
  };

  const hasNoColumns = leftColumns.length === 0 && rightColumns.length === 0;

  if (hasNoColumns) {
    return (
      <div className="text-center py-6 text-gray-500 text-sm bg-gray-50 rounded-lg border border-dashed border-gray-300">
        <Link2 size={24} className="mx-auto mb-2 text-gray-400" />
        <p>結合するテーブルを接続してください</p>
        <p className="text-xs mt-1">左右のテーブルからノードを接続すると、カラムが表示されます</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Auto-suggest button */}
      {leftColumns.length > 0 && rightColumns.length > 0 && (
        <button
          onClick={suggestMatches}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-yellow-50 text-yellow-700 rounded-lg hover:bg-yellow-100 transition-colors text-sm border border-yellow-200"
        >
          <Zap size={14} />
          同名カラムを自動マッチング
        </button>
      )}

      {/* Visual Mapper */}
      <div
        ref={containerRef}
        className="relative bg-gray-50 rounded-lg border border-gray-200 p-3 min-h-[200px]"
        style={{ userSelect: 'none' }}
      >
        <div className="flex justify-between gap-4">
          {/* Left columns */}
          <div className="flex-1">
            <div className="text-xs font-medium text-gray-500 mb-2 text-center">{leftLabel}</div>
            <div className="space-y-1">
              {leftColumns.length === 0 ? (
                <div className="text-xs text-gray-400 text-center py-2">
                  カラムがありません
                </div>
              ) : (
                leftColumns.map((col) => {
                  const isConnected = joinConditions.some((c) => c.left_column === col.name);
                  const isBeingDragged = dragState?.sourceColumn === col.name && dragState?.sourceSide === 'left';
                  
                  return (
                    <div
                      key={col.name}
                      data-column={col.name}
                      data-side="left"
                      onMouseDown={(e) => handleDragStart(col.name, 'left', e)}
                      className={`flex items-center gap-1.5 px-2 py-1 rounded text-xs cursor-grab transition-all ${
                        isConnected
                          ? 'bg-orange-100 border border-orange-300'
                          : 'bg-white border border-gray-200 hover:border-orange-300'
                      } ${isBeingDragged ? 'ring-2 ring-orange-400' : ''}`}
                    >
                      {getDataTypeIcon(col.data_type)}
                      <span className="flex-1 truncate">{col.name}</span>
                      <div className="w-2 h-2 rounded-full bg-orange-400 flex-shrink-0" />
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Connection lines SVG */}
          <svg className="absolute inset-0 pointer-events-none" style={{ zIndex: 1 }}>
            {joinConditions.map((cond, index) => {
              const leftPos = getColumnPosition(cond.left_column, 'left');
              const rightPos = getColumnPosition(cond.right_column, 'right');
              
              if (!leftPos || !rightPos) return null;
              
              const midX = (leftPos.x + rightPos.x) / 2;
              
              return (
                <g key={index}>
                  <path
                    d={`M ${leftPos.x} ${leftPos.y} C ${midX} ${leftPos.y}, ${midX} ${rightPos.y}, ${rightPos.x} ${rightPos.y}`}
                    fill="none"
                    stroke="#f97316"
                    strokeWidth={2}
                    strokeDasharray="none"
                  />
                  <circle cx={leftPos.x} cy={leftPos.y} r={4} fill="#f97316" />
                  <circle cx={rightPos.x} cy={rightPos.y} r={4} fill="#f97316" />
                </g>
              );
            })}
            
            {/* Dragging line */}
            {dragState?.isDragging && containerRef.current && (
              <line
                x1={
                  dragState.sourceSide === 'left'
                    ? getColumnPosition(dragState.sourceColumn, 'left')?.x || 0
                    : dragState.mousePosition.x - containerRef.current.getBoundingClientRect().left
                }
                y1={
                  dragState.sourceSide === 'left'
                    ? getColumnPosition(dragState.sourceColumn, 'left')?.y || 0
                    : dragState.mousePosition.y - containerRef.current.getBoundingClientRect().top
                }
                x2={
                  dragState.sourceSide === 'right'
                    ? getColumnPosition(dragState.sourceColumn, 'right')?.x || 0
                    : dragState.mousePosition.x - containerRef.current.getBoundingClientRect().left
                }
                y2={
                  dragState.sourceSide === 'right'
                    ? getColumnPosition(dragState.sourceColumn, 'right')?.y || 0
                    : dragState.mousePosition.y - containerRef.current.getBoundingClientRect().top
                }
                stroke="#f97316"
                strokeWidth={2}
                strokeDasharray="4"
              />
            )}
          </svg>

          {/* Right columns */}
          <div className="flex-1">
            <div className="text-xs font-medium text-gray-500 mb-2 text-center">{rightLabel}</div>
            <div className="space-y-1">
              {rightColumns.length === 0 ? (
                <div className="text-xs text-gray-400 text-center py-2">
                  カラムがありません
                </div>
              ) : (
                rightColumns.map((col) => {
                  const isConnected = joinConditions.some((c) => c.right_column === col.name);
                  const isBeingDragged = dragState?.sourceColumn === col.name && dragState?.sourceSide === 'right';
                  
                  return (
                    <div
                      key={col.name}
                      data-column={col.name}
                      data-side="right"
                      onMouseDown={(e) => handleDragStart(col.name, 'right', e)}
                      className={`flex items-center gap-1.5 px-2 py-1 rounded text-xs cursor-grab transition-all ${
                        isConnected
                          ? 'bg-orange-100 border border-orange-300'
                          : 'bg-white border border-gray-200 hover:border-orange-300'
                      } ${isBeingDragged ? 'ring-2 ring-orange-400' : ''}`}
                    >
                      <div className="w-2 h-2 rounded-full bg-orange-400 flex-shrink-0" />
                      <span className="flex-1 truncate">{col.name}</span>
                      {getDataTypeIcon(col.data_type)}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Condition list */}
      {joinConditions.length > 0 && (
        <div className="space-y-1">
          <div className="text-xs font-medium text-gray-500">結合キー ({joinConditions.length})</div>
          {joinConditions.map((cond, index) => (
            <div
              key={index}
              className="flex items-center gap-2 px-2 py-1.5 bg-white rounded border border-gray-200"
            >
              <span className="flex-1 text-xs font-medium text-gray-700 truncate">
                {cond.left_column}
              </span>
              <Link2 size={12} className="text-orange-500 flex-shrink-0" />
              <span className="flex-1 text-xs font-medium text-gray-700 truncate text-right">
                {cond.right_column}
              </span>
              <button
                onClick={() => removeCondition(index)}
                className="p-0.5 hover:bg-red-50 rounded text-red-500"
              >
                <X size={12} />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Instructions */}
      <p className="text-xs text-gray-400 text-center">
        左右のカラムをドラッグして結合キーを設定
      </p>
    </div>
  );
}

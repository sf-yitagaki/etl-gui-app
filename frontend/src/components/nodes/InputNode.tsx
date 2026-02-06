import { memo } from 'react';
import { Handle, Position, NodeProps } from '@xyflow/react';
import { Database, Columns } from 'lucide-react';
import { ETLNodeData, InputNodeConfig } from '../../types';
import { useWorkflowStore } from '../../store/workflowStore';
import clsx from 'clsx';

function InputNode({ id, data, selected }: NodeProps) {
  const nodeData = data as ETLNodeData;
  const config = nodeData.config as InputNodeConfig;
  const setSelectedNode = useWorkflowStore((s) => s.setSelectedNode);

  const hasConfig = config.database && config.schema && config.table;
  const columnCount = nodeData.outputColumns?.length || 0;

  return (
    <div
      className={clsx('etl-node node-input', { selected })}
      onClick={() => setSelectedNode(id)}
    >
      <div className="etl-node-header">
        <Database size={16} />
        <span>{nodeData.label}</span>
      </div>
      <div className="etl-node-body">
        {hasConfig ? (
          <>
            <div className="truncate text-xs">
              <span className="text-gray-400">{config.database}.</span>
              <span className="text-gray-400">{config.schema}.</span>
              <span className="font-medium text-gray-700">{config.table}</span>
            </div>
            {columnCount > 0 && (
              <div className="flex items-center gap-1 mt-1 text-xs text-green-600">
                <Columns size={10} />
                <span>{columnCount} カラム</span>
              </div>
            )}
          </>
        ) : (
          <span className="text-gray-400 text-xs">テーブルを選択...</span>
        )}
      </div>
      <Handle
        type="source"
        position={Position.Bottom}
        className="!bg-green-500"
      />
    </div>
  );
}

export default memo(InputNode);

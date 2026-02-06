import { memo } from 'react';
import { Handle, Position, NodeProps } from '@xyflow/react';
import { Upload } from 'lucide-react';
import { ETLNodeData, OutputNodeConfig } from '../../types';
import { useWorkflowStore } from '../../store/workflowStore';
import clsx from 'clsx';

function OutputNode({ id, data, selected }: NodeProps) {
  const nodeData = data as ETLNodeData;
  const config = nodeData.config as OutputNodeConfig;
  const setSelectedNode = useWorkflowStore((s) => s.setSelectedNode);

  const hasConfig = config.database && config.schema && config.table;

  return (
    <div
      className={clsx('etl-node node-output', { selected })}
      onClick={() => setSelectedNode(id)}
    >
      <Handle
        type="target"
        position={Position.Top}
        className="!bg-purple-500"
      />
      <div className="etl-node-header">
        <Upload size={16} />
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
            <div className="text-xs text-gray-500 mt-1">Mode: {config.mode}</div>
          </>
        ) : (
          <span className="text-gray-400 text-xs">Configure output...</span>
        )}
      </div>
    </div>
  );
}

export default memo(OutputNode);

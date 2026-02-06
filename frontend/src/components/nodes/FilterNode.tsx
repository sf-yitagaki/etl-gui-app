import { memo } from 'react';
import { Handle, Position, NodeProps } from '@xyflow/react';
import { Filter } from 'lucide-react';
import { ETLNodeData, FilterNodeConfig } from '../../types';
import { useWorkflowStore } from '../../store/workflowStore';
import clsx from 'clsx';

function FilterNode({ id, data, selected }: NodeProps) {
  const nodeData = data as ETLNodeData;
  const config = nodeData.config as FilterNodeConfig;
  const setSelectedNode = useWorkflowStore((s) => s.setSelectedNode);

  const conditionCount = config.conditions?.length || 0;
  const hasInputColumns = (nodeData.inputColumns?.length || 0) > 0;

  return (
    <div
      className={clsx('etl-node node-transform', { selected })}
      onClick={() => setSelectedNode(id)}
    >
      <Handle
        type="target"
        position={Position.Top}
        className="!bg-blue-500"
      />
      <div className="etl-node-header">
        <Filter size={16} />
        <span>{nodeData.label}</span>
      </div>
      <div className="etl-node-body">
        {conditionCount > 0 ? (
          <span className="text-xs">
            {conditionCount} 件の条件 ({config.logic})
          </span>
        ) : hasInputColumns ? (
          <span className="text-gray-400 text-xs">条件を設定...</span>
        ) : (
          <span className="text-orange-500 text-xs">上流ノードを接続</span>
        )}
      </div>
      <Handle
        type="source"
        position={Position.Bottom}
        className="!bg-blue-500"
      />
    </div>
  );
}

export default memo(FilterNode);

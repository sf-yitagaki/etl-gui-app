import { memo } from 'react';
import { Handle, Position, NodeProps } from '@xyflow/react';
import { Columns3 } from 'lucide-react';
import { ETLNodeData, SelectNodeConfig } from '../../types';
import { useWorkflowStore } from '../../store/workflowStore';
import clsx from 'clsx';

function SelectNode({ id, data, selected }: NodeProps) {
  const nodeData = data as ETLNodeData;
  const config = nodeData.config as SelectNodeConfig;
  const setSelectedNode = useWorkflowStore((s) => s.setSelectedNode);

  const columnCount = config.columns?.length || 0;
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
        <Columns3 size={16} />
        <span>{nodeData.label}</span>
      </div>
      <div className="etl-node-body">
        {columnCount > 0 ? (
          <span className="text-xs">{columnCount} カラム選択</span>
        ) : hasInputColumns ? (
          <span className="text-gray-400 text-xs">全カラム</span>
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

export default memo(SelectNode);

import { memo } from 'react';
import { Handle, Position, NodeProps } from '@xyflow/react';
import { ArrowUpDown } from 'lucide-react';
import { ETLNodeData, SortNodeConfig } from '../../types';
import { useWorkflowStore } from '../../store/workflowStore';
import clsx from 'clsx';

function SortNode({ id, data, selected }: NodeProps) {
  const nodeData = data as ETLNodeData;
  const config = nodeData.config as SortNodeConfig;
  const setSelectedNode = useWorkflowStore((s) => s.setSelectedNode);

  const sortCount = config.columns?.length || 0;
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
        <ArrowUpDown size={16} />
        <span>{nodeData.label}</span>
      </div>
      <div className="etl-node-body">
        {sortCount > 0 ? (
          <span className="text-xs">{sortCount} カラムでソート</span>
        ) : hasInputColumns ? (
          <span className="text-gray-400 text-xs">ソート設定なし</span>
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

export default memo(SortNode);

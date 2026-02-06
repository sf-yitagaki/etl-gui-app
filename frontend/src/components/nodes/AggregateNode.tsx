import { memo } from 'react';
import { Handle, Position, NodeProps } from '@xyflow/react';
import { BarChart3 } from 'lucide-react';
import { ETLNodeData, AggregateNodeConfig } from '../../types';
import { useWorkflowStore } from '../../store/workflowStore';
import clsx from 'clsx';

function AggregateNode({ id, data, selected }: NodeProps) {
  const nodeData = data as ETLNodeData;
  const config = nodeData.config as AggregateNodeConfig;
  const setSelectedNode = useWorkflowStore((s) => s.setSelectedNode);

  const groupByCount = config.group_by?.length || 0;
  const aggCount = config.aggregations?.length || 0;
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
        <BarChart3 size={16} />
        <span>{nodeData.label}</span>
      </div>
      <div className="etl-node-body text-xs">
        {groupByCount > 0 && (
          <div>グループ: {groupByCount} カラム</div>
        )}
        {aggCount > 0 && (
          <div>集計: {aggCount} 関数</div>
        )}
        {groupByCount === 0 && aggCount === 0 && (
          hasInputColumns ? (
            <span className="text-gray-400">集計を設定...</span>
          ) : (
            <span className="text-orange-500">上流ノードを接続</span>
          )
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

export default memo(AggregateNode);

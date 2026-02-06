import { memo } from 'react';
import { Handle, Position, NodeProps } from '@xyflow/react';
import { GitMerge } from 'lucide-react';
import { ETLNodeData, JoinNodeConfig } from '../../types';
import { useWorkflowStore } from '../../store/workflowStore';
import clsx from 'clsx';

const joinTypeLabels: Record<string, string> = {
  'INNER': '内部結合',
  'LEFT': '左結合',
  'RIGHT': '右結合',
  'FULL': '完全結合',
};

function JoinNode({ id, data, selected }: NodeProps) {
  const nodeData = data as ETLNodeData;
  const config = nodeData.config as JoinNodeConfig;
  const setSelectedNode = useWorkflowStore((s) => s.setSelectedNode);

  const hasLeftInput = (nodeData.leftInputColumns?.length || 0) > 0;
  const hasRightInput = (nodeData.rightInputColumns?.length || 0) > 0;
  const keyCount = config.conditions?.length || 0;

  return (
    <div
      className={clsx('etl-node node-join', { selected })}
      onClick={() => setSelectedNode(id)}
    >
      <Handle
        type="target"
        position={Position.Top}
        id="left"
        style={{ left: '30%' }}
        className="!bg-orange-500"
      />
      <Handle
        type="target"
        position={Position.Top}
        id="right"
        style={{ left: '70%' }}
        className="!bg-orange-500"
      />
      <div className="etl-node-header">
        <GitMerge size={16} />
        <span>{nodeData.label}</span>
      </div>
      <div className="etl-node-body">
        <span className="text-xs font-medium">
          {joinTypeLabels[config.join_type || 'INNER'] || config.join_type}
        </span>
        {keyCount > 0 ? (
          <span className="text-xs text-gray-500 ml-1">
            ({keyCount} キー)
          </span>
        ) : hasLeftInput && hasRightInput ? (
          <span className="text-xs text-orange-500 ml-1">
            キーを設定
          </span>
        ) : (
          <span className="text-xs text-orange-500 ml-1">
            テーブルを接続
          </span>
        )}
      </div>
      <Handle
        type="source"
        position={Position.Bottom}
        className="!bg-orange-500"
      />
    </div>
  );
}

export default memo(JoinNode);

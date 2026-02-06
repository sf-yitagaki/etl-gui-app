import { memo } from 'react';
import { Handle, Position, NodeProps } from '@xyflow/react';
import { Calculator, Copy, Hash } from 'lucide-react';
import { ETLNodeData, CalculatedNodeConfig, DistinctNodeConfig, LimitNodeConfig } from '../../types';
import { useWorkflowStore } from '../../store/workflowStore';
import clsx from 'clsx';

// Calculated Column Node
export const CalculatedNode = memo(function CalculatedNode({ id, data, selected }: NodeProps) {
  const nodeData = data as ETLNodeData;
  const config = nodeData.config as CalculatedNodeConfig;
  const setSelectedNode = useWorkflowStore((s) => s.setSelectedNode);
  const calcCount = config.calculations?.length || 0;

  return (
    <div
      className={clsx('etl-node node-transform', { selected })}
      onClick={() => setSelectedNode(id)}
    >
      <Handle type="target" position={Position.Top} className="!bg-blue-500" />
      <div className="etl-node-header">
        <Calculator size={16} />
        <span>{nodeData.label}</span>
      </div>
      <div className="etl-node-body text-xs">
        {calcCount > 0 ? (
          <span>{calcCount} calculated column{calcCount !== 1 ? 's' : ''}</span>
        ) : (
          <span className="text-gray-400">Add calculations</span>
        )}
      </div>
      <Handle type="source" position={Position.Bottom} className="!bg-blue-500" />
    </div>
  );
});

// Distinct Node
export const DistinctNode = memo(function DistinctNode({ id, data, selected }: NodeProps) {
  const nodeData = data as ETLNodeData;
  const config = nodeData.config as DistinctNodeConfig;
  const setSelectedNode = useWorkflowStore((s) => s.setSelectedNode);
  const colCount = config.columns?.length || 0;

  return (
    <div
      className={clsx('etl-node node-transform', { selected })}
      onClick={() => setSelectedNode(id)}
    >
      <Handle type="target" position={Position.Top} className="!bg-blue-500" />
      <div className="etl-node-header">
        <Copy size={16} />
        <span>{nodeData.label}</span>
      </div>
      <div className="etl-node-body text-xs">
        {colCount > 0 ? (
          <span>By {colCount} column{colCount !== 1 ? 's' : ''}</span>
        ) : (
          <span className="text-gray-400">All columns</span>
        )}
      </div>
      <Handle type="source" position={Position.Bottom} className="!bg-blue-500" />
    </div>
  );
});

// Limit Node
export const LimitNode = memo(function LimitNode({ id, data, selected }: NodeProps) {
  const nodeData = data as ETLNodeData;
  const config = nodeData.config as LimitNodeConfig;
  const setSelectedNode = useWorkflowStore((s) => s.setSelectedNode);

  return (
    <div
      className={clsx('etl-node node-transform', { selected })}
      onClick={() => setSelectedNode(id)}
    >
      <Handle type="target" position={Position.Top} className="!bg-blue-500" />
      <div className="etl-node-header">
        <Hash size={16} />
        <span>{nodeData.label}</span>
      </div>
      <div className="etl-node-body text-xs">
        <span>Limit: {config.limit || 100}</span>
        {(config.offset || 0) > 0 && <span>, Offset: {config.offset}</span>}
      </div>
      <Handle type="source" position={Position.Bottom} className="!bg-blue-500" />
    </div>
  );
});

// Union Node
export const UnionNode = memo(function UnionNode({ id, data, selected }: NodeProps) {
  const nodeData = data as ETLNodeData;
  const setSelectedNode = useWorkflowStore((s) => s.setSelectedNode);
  const config = nodeData.config as { all?: boolean };

  return (
    <div
      className={clsx('etl-node node-join', { selected })}
      onClick={() => setSelectedNode(id)}
    >
      <Handle
        type="target"
        position={Position.Top}
        id="input1"
        style={{ left: '30%' }}
        className="!bg-orange-500"
      />
      <Handle
        type="target"
        position={Position.Top}
        id="input2"
        style={{ left: '70%' }}
        className="!bg-orange-500"
      />
      <div className="etl-node-header">
        <Copy size={16} />
        <span>{nodeData.label}</span>
      </div>
      <div className="etl-node-body text-xs">
        <span>{config.all !== false ? 'UNION ALL' : 'UNION'}</span>
      </div>
      <Handle type="source" position={Position.Bottom} className="!bg-orange-500" />
    </div>
  );
});

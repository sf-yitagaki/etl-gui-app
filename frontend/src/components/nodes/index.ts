import InputNode from './InputNode';
import FilterNode from './FilterNode';
import SelectNode from './SelectNode';
import SortNode from './SortNode';
import JoinNode from './JoinNode';
import AggregateNode from './AggregateNode';
import OutputNode from './OutputNode';
import { CalculatedNode, DistinctNode, LimitNode, UnionNode } from './OtherNodes';

export const nodeTypes = {
  input: InputNode,
  filter: FilterNode,
  select: SelectNode,
  sort: SortNode,
  join: JoinNode,
  aggregate: AggregateNode,
  calculated: CalculatedNode,
  distinct: DistinctNode,
  limit: LimitNode,
  union: UnionNode,
  output: OutputNode,
};

export {
  InputNode,
  FilterNode,
  SelectNode,
  SortNode,
  JoinNode,
  AggregateNode,
  OutputNode,
  CalculatedNode,
  DistinctNode,
  LimitNode,
  UnionNode,
};

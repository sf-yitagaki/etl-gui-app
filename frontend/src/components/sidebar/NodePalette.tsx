import { DragEvent } from 'react';
import {
  Database,
  Filter,
  Columns3,
  ArrowUpDown,
  GitMerge,
  BarChart3,
  Calculator,
  Copy,
  Hash,
  Upload,
  Layers,
} from 'lucide-react';
import { NodeType } from '../../types';

interface NodeItem {
  type: NodeType;
  label: string;
  icon: React.ReactNode;
  category: 'input' | 'transform' | 'output';
  description: string;
}

const nodeItems: NodeItem[] = [
  {
    type: 'input',
    label: '入力',
    icon: <Database size={18} />,
    category: 'input',
    description: 'Snowflakeテーブルからデータを読み込み',
  },
  {
    type: 'filter',
    label: 'フィルター',
    icon: <Filter size={18} />,
    category: 'transform',
    description: '条件で行を絞り込み',
  },
  {
    type: 'select',
    label: 'カラム選択',
    icon: <Columns3 size={18} />,
    category: 'transform',
    description: 'カラムを選択・リネーム',
  },
  {
    type: 'sort',
    label: 'ソート',
    icon: <ArrowUpDown size={18} />,
    category: 'transform',
    description: 'カラムで行を並べ替え',
  },
  {
    type: 'join',
    label: '結合',
    icon: <GitMerge size={18} />,
    category: 'transform',
    description: '2つのデータソースを結合',
  },
  {
    type: 'aggregate',
    label: '集計',
    icon: <BarChart3 size={18} />,
    category: 'transform',
    description: 'グループ化と集計',
  },
  {
    type: 'calculated',
    label: '計算',
    icon: <Calculator size={18} />,
    category: 'transform',
    description: '計算カラムを追加',
  },
  {
    type: 'distinct',
    label: '重複除去',
    icon: <Copy size={18} />,
    category: 'transform',
    description: '重複行を削除',
  },
  {
    type: 'limit',
    label: '件数制限',
    icon: <Hash size={18} />,
    category: 'transform',
    description: '行数を制限',
  },
  {
    type: 'union',
    label: 'ユニオン',
    icon: <Layers size={18} />,
    category: 'transform',
    description: '2つのデータソースを結合',
  },
  {
    type: 'output',
    label: '出力',
    icon: <Upload size={18} />,
    category: 'output',
    description: 'Snowflakeテーブルに書き込み',
  },
];

const categoryColors = {
  input: 'bg-green-100 border-green-300 text-green-700 hover:bg-green-200',
  transform: 'bg-blue-100 border-blue-300 text-blue-700 hover:bg-blue-200',
  output: 'bg-purple-100 border-purple-300 text-purple-700 hover:bg-purple-200',
};

const categoryLabels = {
  input: '入力',
  transform: '変換',
  output: '出力',
};

export default function NodePalette() {
  const onDragStart = (event: DragEvent, nodeType: NodeType) => {
    event.dataTransfer.setData('application/reactflow', nodeType);
    event.dataTransfer.effectAllowed = 'move';
  };

  const categories = ['input', 'transform', 'output'] as const;

  return (
    <div className="w-64 bg-white border-r border-gray-200 flex flex-col h-full">
      <div className="p-4 border-b border-gray-200">
        <h2 className="text-lg font-semibold text-gray-800">ノードパレット</h2>
        <p className="text-xs text-gray-500 mt-1">ノードをキャンバスにドラッグ</p>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {categories.map((category) => (
          <div key={category}>
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
              {categoryLabels[category]}
            </h3>
            <div className="space-y-2">
              {nodeItems
                .filter((item) => item.category === category)
                .map((item) => (
                  <div
                    key={item.type}
                    className={`p-3 rounded-lg border cursor-grab transition-colors ${categoryColors[category]}`}
                    draggable
                    onDragStart={(e) => onDragStart(e, item.type)}
                  >
                    <div className="flex items-center gap-2">
                      {item.icon}
                      <span className="font-medium">{item.label}</span>
                    </div>
                    <p className="text-xs mt-1 opacity-75">{item.description}</p>
                  </div>
                ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

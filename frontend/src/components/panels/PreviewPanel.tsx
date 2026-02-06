import { X, Code, Table } from 'lucide-react';
import { useState } from 'react';
import { useWorkflowStore } from '../../store/workflowStore';

export default function PreviewPanel() {
  const { previewData, setPreview, isPreviewOpen } = useWorkflowStore();
  const [showSQL, setShowSQL] = useState(false);

  if (!isPreviewOpen || !previewData) {
    return null;
  }

  return (
    <div className="absolute bottom-0 left-0 right-0 h-80 bg-white border-t border-gray-200 shadow-lg z-10 flex flex-col">
      <div className="flex items-center justify-between px-4 py-2 border-b border-gray-200 bg-gray-50">
        <div className="flex items-center gap-4">
          <h3 className="font-semibold text-gray-800">データプレビュー</h3>
          <span className="text-sm text-gray-500">
            {previewData.total_rows.toLocaleString()} 件中 {previewData.data.length} 件表示
          </span>
          <div className="flex gap-2">
            <button
              onClick={() => setShowSQL(false)}
              className={`px-3 py-1 rounded text-sm flex items-center gap-1 ${
                !showSQL ? 'bg-snowflake-blue text-white' : 'bg-gray-200 text-gray-700'
              }`}
            >
              <Table size={14} />
              データ
            </button>
            <button
              onClick={() => setShowSQL(true)}
              className={`px-3 py-1 rounded text-sm flex items-center gap-1 ${
                showSQL ? 'bg-snowflake-blue text-white' : 'bg-gray-200 text-gray-700'
              }`}
            >
              <Code size={14} />
              SQL
            </button>
          </div>
        </div>
        <button
          onClick={() => setPreview(null, null)}
          className="p-1 hover:bg-gray-200 rounded"
        >
          <X size={18} />
        </button>
      </div>

      <div className="flex-1 overflow-auto">
        {showSQL ? (
          <div className="p-4">
            <pre className="bg-gray-900 text-gray-100 p-4 rounded-lg text-sm overflow-auto whitespace-pre-wrap font-mono">
              {previewData.generated_sql || 'SQLが生成されていません'}
            </pre>
          </div>
        ) : (
          <div className="overflow-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-100 sticky top-0">
                <tr>
                  {previewData.columns.map((col) => (
                    <th
                      key={col}
                      className="px-4 py-2 text-left font-medium text-gray-700 border-b border-gray-200 whitespace-nowrap"
                    >
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {previewData.data.map((row, rowIndex) => (
                  <tr key={rowIndex} className="hover:bg-gray-50">
                    {previewData.columns.map((col) => (
                      <td
                        key={col}
                        className="px-4 py-2 border-b border-gray-100 whitespace-nowrap max-w-xs truncate"
                        title={String(row[col] ?? '')}
                      >
                        {row[col] === null ? (
                          <span className="text-gray-400 italic">NULL</span>
                        ) : (
                          String(row[col])
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            {previewData.data.length === 0 && (
              <div className="text-center py-8 text-gray-500">データがありません</div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

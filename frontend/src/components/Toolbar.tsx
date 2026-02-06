import { useState, useEffect } from 'react';
import { Save, FolderOpen, Plus, AlertCircle, CheckCircle, Play } from 'lucide-react';
import { useWorkflowStore } from '../store/workflowStore';
import { workflowAPI, executeAPI } from '../utils/api';
import { ETLNode, ETLEdge, OutputNodeConfig } from '../types';

export default function Toolbar() {
  const {
    nodes,
    edges,
    workflowId,
    workflowName,
    workflowDescription,
    isDirty,
    setWorkflowMeta,
    loadWorkflow,
    clearWorkflow,
    setDirty,
    setLoading,
  } = useWorkflowStore();

  const [isSaving, setIsSaving] = useState(false);
  const [isExecuting, setIsExecuting] = useState(false);
  const [showWorkflowList, setShowWorkflowList] = useState(false);
  const [workflows, setWorkflows] = useState<Array<{ id: string; name: string; description?: string }>>([]);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleSave = async () => {
    if (!workflowName.trim()) {
      setMessage({ type: 'error', text: 'ワークフロー名を入力してください' });
      return;
    }

    setIsSaving(true);
    try {
      const result = await workflowAPI.save({
        id: workflowId || undefined,
        name: workflowName,
        description: workflowDescription,
        nodes: nodes.map(n => ({
          id: n.id,
          type: n.type,
          position: n.position,
          data: n.data,
        })),
        edges: edges.map(e => ({
          id: e.id,
          source: e.source,
          target: e.target,
          sourceHandle: e.sourceHandle,
          targetHandle: e.targetHandle,
        })),
      });

      if (result.success) {
        setWorkflowMeta(result.id, workflowName, workflowDescription);
        setDirty(false);
        setMessage({ type: 'success', text: 'ワークフローを保存しました' });
      }
    } catch (err) {
      setMessage({ type: 'error', text: err instanceof Error ? err.message : '保存に失敗しました' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleLoad = async () => {
    try {
      const result = await workflowAPI.list();
      setWorkflows(result.workflows);
      setShowWorkflowList(true);
    } catch (err) {
      setMessage({ type: 'error', text: 'ワークフローの読み込みに失敗しました' });
    }
  };

  const handleLoadWorkflow = async (id: string) => {
    try {
      const workflow = await workflowAPI.get(id);
      loadWorkflow(
        workflow.nodes as ETLNode[],
        workflow.edges as ETLEdge[],
        workflow.id,
        workflow.name,
        workflow.description || ''
      );
      setShowWorkflowList(false);
      setMessage({ type: 'success', text: 'ワークフローを読み込みました' });
    } catch (err) {
      setMessage({ type: 'error', text: 'ワークフローの読み込みに失敗しました' });
    }
  };

  const handleExecute = async () => {
    const outputNodes = nodes.filter(n => n.type === 'output');
    if (outputNodes.length === 0) {
      setMessage({ type: 'error', text: '出力ノードを追加してワークフローを実行してください' });
      return;
    }

    setIsExecuting(true);
    setLoading(true);

    try {
      for (const outputNode of outputNodes) {
        const config = outputNode.data.config as OutputNodeConfig;
        if (!config.database || !config.schema || !config.table) {
          setMessage({ type: 'error', text: `出力ノード「${outputNode.data.label}」が設定されていません` });
          continue;
        }

        const result = await executeAPI.output({
          nodes: nodes.map(n => ({
            id: n.id,
            type: n.type,
            position: n.position,
            data: n.data,
          })),
          edges: edges.map(e => ({
            id: e.id,
            source: e.source,
            target: e.target,
            sourceHandle: e.sourceHandle,
            targetHandle: e.targetHandle,
          })),
          output_node_id: outputNode.id,
          database: config.database,
          schema_name: config.schema,
          table: config.table,
          mode: config.mode || 'CREATE',
        });

        if (result.success) {
          setMessage({ type: 'success', text: result.message });
        } else {
          setMessage({ type: 'error', text: result.error || '実行に失敗しました' });
        }
      }
    } catch (err) {
      setMessage({ type: 'error', text: err instanceof Error ? err.message : '実行に失敗しました' });
    } finally {
      setIsExecuting(false);
      setLoading(false);
    }
  };

  useEffect(() => {
    if (message) {
      const timer = setTimeout(() => setMessage(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [message]);

  return (
    <>
      <div className="h-14 bg-white border-b border-gray-200 flex items-center justify-between px-4">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-snowflake-blue rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">ETL</span>
            </div>
            <span className="font-semibold text-gray-800">パイプラインビルダー</span>
          </div>

          <div className="h-6 w-px bg-gray-200" />

          <input
            type="text"
            value={workflowName}
            onChange={(e) => setWorkflowMeta(workflowId, e.target.value, workflowDescription)}
            placeholder="ワークフロー名"
            className="border border-gray-300 rounded px-3 py-1 text-sm w-48"
          />

          {isDirty && (
            <span className="text-xs text-orange-500 flex items-center gap-1">
              <AlertCircle size={12} />
              未保存の変更があります
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={clearWorkflow}
            className="flex items-center gap-1 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-100 rounded"
          >
            <Plus size={16} />
            新規
          </button>
          <button
            onClick={handleLoad}
            className="flex items-center gap-1 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-100 rounded"
          >
            <FolderOpen size={16} />
            開く
          </button>
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="flex items-center gap-1 px-3 py-1.5 text-sm bg-gray-100 hover:bg-gray-200 rounded disabled:opacity-50"
          >
            <Save size={16} />
            {isSaving ? '保存中...' : '保存'}
          </button>
          <button
            onClick={handleExecute}
            disabled={isExecuting || nodes.length === 0}
            className="flex items-center gap-1 px-4 py-1.5 text-sm bg-green-500 text-white hover:bg-green-600 rounded disabled:opacity-50"
          >
            <Play size={16} />
            {isExecuting ? '実行中...' : '実行'}
          </button>
        </div>
      </div>

      {message && (
        <div
          className={`absolute top-16 left-1/2 transform -translate-x-1/2 z-50 px-4 py-2 rounded-lg shadow-lg flex items-center gap-2 ${
            message.type === 'success' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
          }`}
        >
          {message.type === 'success' ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
          {message.text}
        </div>
      )}

      {showWorkflowList && (
        <div className="absolute inset-0 bg-black/50 z-50 flex items-center justify-center">
          <div className="bg-white rounded-lg shadow-xl w-96 max-h-96 overflow-hidden">
            <div className="p-4 border-b border-gray-200 flex items-center justify-between">
              <h3 className="font-semibold">ワークフローを開く</h3>
              <button onClick={() => setShowWorkflowList(false)} className="text-gray-500 hover:text-gray-700">
                ×
              </button>
            </div>
            <div className="overflow-y-auto max-h-72">
              {workflows.length === 0 ? (
                <p className="p-4 text-gray-500 text-center">保存されたワークフローはありません</p>
              ) : (
                workflows.map((wf) => (
                  <button
                    key={wf.id}
                    onClick={() => handleLoadWorkflow(wf.id)}
                    className="w-full p-4 text-left hover:bg-gray-50 border-b border-gray-100"
                  >
                    <div className="font-medium">{wf.name}</div>
                    {wf.description && (
                      <div className="text-sm text-gray-500 truncate">{wf.description}</div>
                    )}
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

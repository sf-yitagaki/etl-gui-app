import { useState } from 'react';
import { ReactFlowProvider } from '@xyflow/react';
import { Workflow, Calendar } from 'lucide-react';
import FlowCanvas from './components/FlowCanvas';
import NodePalette from './components/sidebar/NodePalette';
import ConfigPanel from './components/panels/ConfigPanel';
import PreviewPanel from './components/panels/PreviewPanel';
import Toolbar from './components/Toolbar';
import JobsPage from './pages/JobsPage';
import { useWorkflowStore } from './store/workflowStore';

type TabType = 'workflow' | 'jobs';

function App() {
  const [activeTab, setActiveTab] = useState<TabType>('workflow');
  const { selectedNodeId, isLoading, error, setError } = useWorkflowStore();

  return (
    <div className="h-screen flex flex-col bg-gray-50">
      {/* Tab Navigation Header */}
      <div className="h-12 bg-white border-b border-gray-200 flex items-center px-4">
        <div className="flex items-center gap-2 mr-6">
          <div className="w-8 h-8 bg-snowflake-blue rounded-lg flex items-center justify-center">
            <span className="text-white font-bold text-sm">ETL</span>
          </div>
          <span className="font-semibold text-gray-800">パイプラインビルダー</span>
        </div>
        
        <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-1">
          <button
            onClick={() => setActiveTab('workflow')}
            className={`flex items-center gap-2 px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${
              activeTab === 'workflow'
                ? 'bg-white text-snowflake-blue shadow-sm'
                : 'text-gray-600 hover:text-gray-800'
            }`}
          >
            <Workflow size={16} />
            ワークフロー
          </button>
          <button
            onClick={() => setActiveTab('jobs')}
            className={`flex items-center gap-2 px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${
              activeTab === 'jobs'
                ? 'bg-white text-snowflake-blue shadow-sm'
                : 'text-gray-600 hover:text-gray-800'
            }`}
          >
            <Calendar size={16} />
            ジョブ管理
          </button>
        </div>
      </div>

      {/* Main Content */}
      {activeTab === 'workflow' ? (
        <>
          <Toolbar />
          <div className="flex-1 flex overflow-hidden relative">
            <NodePalette />
            
            <div className="flex-1 relative">
              <ReactFlowProvider>
                <FlowCanvas />
              </ReactFlowProvider>
              
              <PreviewPanel />
              
              {isLoading && (
                <div className="absolute inset-0 bg-white/50 flex items-center justify-center z-20">
                  <div className="flex items-center gap-3 bg-white px-6 py-4 rounded-lg shadow-lg">
                    <div className="w-6 h-6 border-2 border-snowflake-blue border-t-transparent rounded-full animate-spin" />
                    <span className="text-gray-600">Processing...</span>
                  </div>
                </div>
              )}
            </div>
            
            {selectedNodeId && <ConfigPanel />}
          </div>
        </>
      ) : (
        <JobsPage />
      )}

      {/* Error Toast */}
      {error && (
        <div className="absolute bottom-4 right-4 bg-red-100 border border-red-200 text-red-800 px-4 py-3 rounded-lg shadow-lg max-w-md z-50">
          <div className="flex items-start gap-2">
            <span className="flex-1">{error}</span>
            <button
              onClick={() => setError(null)}
              className="text-red-600 hover:text-red-800"
            >
              ×
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;

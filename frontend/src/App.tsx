import { ReactFlowProvider } from '@xyflow/react';
import FlowCanvas from './components/FlowCanvas';
import NodePalette from './components/sidebar/NodePalette';
import ConfigPanel from './components/panels/ConfigPanel';
import PreviewPanel from './components/panels/PreviewPanel';
import Toolbar from './components/Toolbar';
import { useWorkflowStore } from './store/workflowStore';

function App() {
  const { selectedNodeId, isLoading, error, setError } = useWorkflowStore();

  return (
    <div className="h-screen flex flex-col bg-gray-50">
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

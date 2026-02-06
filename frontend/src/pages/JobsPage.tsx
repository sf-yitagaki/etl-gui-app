import { useState, useEffect, useCallback } from 'react';
import { Plus, RefreshCw } from 'lucide-react';
import { jobAPI } from '../utils/api';
import { JobInfo } from '../types';
import JobList from '../components/jobs/JobList';
import JobCreateWizard from '../components/jobs/JobCreateWizard';
import JobDetailModal from '../components/jobs/JobDetailModal';

export default function JobsPage() {
  const [jobs, setJobs] = useState<JobInfo[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreateWizard, setShowCreateWizard] = useState(false);
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);

  const loadJobs = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await jobAPI.list();
      setJobs(result.jobs);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ジョブの読み込みに失敗しました');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  const handleJobAction = async (jobId: string, action: 'resume' | 'suspend' | 'execute' | 'delete') => {
    try {
      switch (action) {
        case 'resume':
          await jobAPI.resume(jobId);
          break;
        case 'suspend':
          await jobAPI.suspend(jobId);
          break;
        case 'execute':
          await jobAPI.execute(jobId);
          break;
        case 'delete':
          if (window.confirm('このジョブを削除してもよろしいですか？')) {
            await jobAPI.delete(jobId);
          } else {
            return;
          }
          break;
      }
      await loadJobs();
    } catch (err) {
      setError(err instanceof Error ? err.message : '操作に失敗しました');
    }
  };

  const handleCreateSuccess = () => {
    setShowCreateWizard(false);
    loadJobs();
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Header */}
      <div className="h-14 bg-white border-b border-gray-200 flex items-center justify-between px-6">
        <div className="flex items-center gap-4">
          <h1 className="text-lg font-semibold text-gray-800">ジョブ管理</h1>
          <span className="text-sm text-gray-500">
            {jobs.length} 件のジョブ
          </span>
        </div>
        
        <div className="flex items-center gap-2">
          <button
            onClick={loadJobs}
            disabled={isLoading}
            className="flex items-center gap-2 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-100 rounded-lg disabled:opacity-50"
          >
            <RefreshCw size={16} className={isLoading ? 'animate-spin' : ''} />
            更新
          </button>
          <button
            onClick={() => setShowCreateWizard(true)}
            className="flex items-center gap-2 px-4 py-1.5 text-sm bg-snowflake-blue text-white hover:bg-blue-600 rounded-lg"
          >
            <Plus size={16} />
            新規ジョブ作成
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto p-6">
        {error && (
          <div className="mb-4 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg">
            {error}
            <button
              onClick={() => setError(null)}
              className="ml-4 text-red-500 hover:text-red-700"
            >
              ✕
            </button>
          </div>
        )}

        {isLoading && jobs.length === 0 ? (
          <div className="flex items-center justify-center h-64">
            <div className="flex items-center gap-3">
              <div className="w-6 h-6 border-2 border-snowflake-blue border-t-transparent rounded-full animate-spin" />
              <span className="text-gray-600">読み込み中...</span>
            </div>
          </div>
        ) : jobs.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-gray-500">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
              <Plus size={32} className="text-gray-400" />
            </div>
            <p className="text-lg font-medium mb-2">ジョブがありません</p>
            <p className="text-sm mb-4">新規ジョブを作成して、ワークフローを自動実行しましょう</p>
            <button
              onClick={() => setShowCreateWizard(true)}
              className="flex items-center gap-2 px-4 py-2 bg-snowflake-blue text-white hover:bg-blue-600 rounded-lg"
            >
              <Plus size={16} />
              新規ジョブ作成
            </button>
          </div>
        ) : (
          <JobList
            jobs={jobs}
            onAction={handleJobAction}
            onSelect={setSelectedJobId}
          />
        )}
      </div>

      {/* Create Wizard Modal */}
      {showCreateWizard && (
        <JobCreateWizard
          onClose={() => setShowCreateWizard(false)}
          onSuccess={handleCreateSuccess}
        />
      )}

      {/* Job Detail Modal */}
      {selectedJobId && (
        <JobDetailModal
          jobId={selectedJobId}
          onClose={() => setSelectedJobId(null)}
          onAction={handleJobAction}
        />
      )}
    </div>
  );
}

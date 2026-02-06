import { useState, useEffect } from 'react';
import { X, Play, Pause, Clock, Database, Calendar, AlertCircle, CheckCircle, XCircle, History } from 'lucide-react';
import { JobInfo, JobExecutionHistory } from '../../types';
import { jobAPI } from '../../utils/api';

interface JobDetailModalProps {
  jobId: string;
  onClose: () => void;
  onAction: (jobId: string, action: 'resume' | 'suspend' | 'execute' | 'delete') => Promise<void>;
}

export default function JobDetailModal({ jobId, onClose, onAction }: JobDetailModalProps) {
  const [job, setJob] = useState<JobInfo | null>(null);
  const [executions, setExecutions] = useState<JobExecutionHistory[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchJobDetail();
  }, [jobId]);

  const fetchJobDetail = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await jobAPI.get(jobId);
      setJob(response.job);
      setExecutions(response.recent_executions || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ジョブの取得に失敗しました');
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (action: 'resume' | 'suspend' | 'execute') => {
    try {
      setActionLoading(true);
      setError(null);
      await onAction(jobId, action);
      await fetchJobDetail();
    } catch (err) {
      setError(err instanceof Error ? err.message : '操作に失敗しました');
    } finally {
      setActionLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'running':
        return (
          <span className="flex items-center gap-1 px-2 py-1 bg-green-100 text-green-700 rounded-full text-sm">
            <CheckCircle size={14} />
            実行中
          </span>
        );
      case 'suspended':
        return (
          <span className="flex items-center gap-1 px-2 py-1 bg-gray-100 text-gray-600 rounded-full text-sm">
            <Pause size={14} />
            停止中
          </span>
        );
      case 'failed':
        return (
          <span className="flex items-center gap-1 px-2 py-1 bg-red-100 text-red-700 rounded-full text-sm">
            <XCircle size={14} />
            エラー
          </span>
        );
      default:
        return (
          <span className="px-2 py-1 bg-gray-100 text-gray-600 rounded-full text-sm">
            {status}
          </span>
        );
    }
  };

  const formatDateTime = (dateStr?: string) => {
    if (!dateStr) return '-';
    const date = new Date(dateStr);
    return date.toLocaleString('ja-JP');
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-xl p-8">
          <div className="flex items-center gap-3">
            <div className="w-6 h-6 border-2 border-snowflake-blue border-t-transparent rounded-full animate-spin" />
            <span>読み込み中...</span>
          </div>
        </div>
      </div>
    );
  }

  if (!job) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-xl p-8">
          <p className="text-red-600">ジョブが見つかりません</p>
          <button onClick={onClose} className="mt-4 px-4 py-2 bg-gray-200 rounded-lg">
            閉じる
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[80vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-bold text-gray-900">{job.name}</h2>
            {getStatusBadge(job.status)}
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100"
          >
            <X size={20} />
          </button>
        </div>

        <div className="overflow-y-auto max-h-[calc(80vh-140px)]">
          {/* Error */}
          {error && (
            <div className="mx-6 mt-4 flex items-center gap-2 bg-red-50 border border-red-200 rounded-lg p-3">
              <AlertCircle size={16} className="text-red-600" />
              <span className="text-sm text-red-600">{error}</span>
            </div>
          )}

          {/* Job Info */}
          <div className="p-6 space-y-4">
            {job.description && (
              <p className="text-gray-600">{job.description}</p>
            )}

            <div className="grid grid-cols-2 gap-4">
              {/* Job Type */}
              <div className="bg-gray-50 rounded-lg p-4">
                <div className="flex items-center gap-2 text-sm font-medium text-gray-500 mb-2">
                  {job.job_type === 'scheduled' ? <Clock size={16} /> : <Database size={16} />}
                  ジョブタイプ
                </div>
                <div className="text-gray-900">
                  {job.job_type === 'scheduled' ? 'スケジュール実行' : 'イベントトリガー'}
                </div>
              </div>

              {/* Schedule/Trigger Info */}
              <div className="bg-gray-50 rounded-lg p-4">
                <div className="flex items-center gap-2 text-sm font-medium text-gray-500 mb-2">
                  <Calendar size={16} />
                  {job.job_type === 'scheduled' ? 'スケジュール' : 'トリガー'}
                </div>
                <div className="text-gray-900 text-sm">
                  {job.job_type === 'scheduled' && job.schedule ? (
                    job.schedule.schedule_type === 'cron' ? (
                      <code className="bg-gray-200 px-1 rounded">{job.schedule.cron_expression}</code>
                    ) : (
                      `${job.schedule.interval_value} ${job.schedule.interval_unit === 'HOURS' ? '時間' : job.schedule.interval_unit === 'MINUTES' ? '分' : '秒'}ごと`
                    )
                  ) : job.trigger ? (
                    <code className="bg-gray-200 px-1 rounded text-xs">
                      {job.trigger.source_database}.{job.trigger.source_schema}.{job.trigger.source_table}
                    </code>
                  ) : '-'}
                </div>
              </div>

              {/* Last Run */}
              <div className="bg-gray-50 rounded-lg p-4">
                <div className="text-sm font-medium text-gray-500 mb-2">最終実行</div>
                <div className="text-gray-900">{formatDateTime(job.last_run_at)}</div>
              </div>

              {/* Next Run */}
              <div className="bg-gray-50 rounded-lg p-4">
                <div className="text-sm font-medium text-gray-500 mb-2">次回実行</div>
                <div className="text-gray-900">{formatDateTime(job.next_run_at)}</div>
              </div>
            </div>

            {/* Snowflake Objects */}
            <div className="bg-blue-50 rounded-lg p-4">
              <div className="text-sm font-medium text-blue-800 mb-2">Snowflake オブジェクト</div>
              <div className="space-y-1 text-sm">
                {job.task_name && (
                  <div className="flex items-center gap-2">
                    <span className="text-blue-600">TASK:</span>
                    <code className="bg-blue-100 px-2 py-0.5 rounded">{job.task_name}</code>
                  </div>
                )}
                {job.stream_name && (
                  <div className="flex items-center gap-2">
                    <span className="text-blue-600">STREAM:</span>
                    <code className="bg-blue-100 px-2 py-0.5 rounded">{job.stream_name}</code>
                  </div>
                )}
              </div>
            </div>

            {/* Execution History */}
            <div>
              <div className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-3">
                <History size={16} />
                実行履歴
              </div>
              {executions.length === 0 ? (
                <div className="text-center py-4 text-gray-500">実行履歴がありません</div>
              ) : (
                <div className="border border-gray-200 rounded-lg overflow-hidden">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-2 text-left font-medium text-gray-600">実行日時</th>
                        <th className="px-4 py-2 text-left font-medium text-gray-600">状態</th>
                        <th className="px-4 py-2 text-left font-medium text-gray-600">処理時間</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {executions.slice(0, 10).map((exec) => (
                        <tr key={exec.execution_id} className="hover:bg-gray-50">
                          <td className="px-4 py-2 text-gray-900">
                            {formatDateTime(exec.started_at)}
                          </td>
                          <td className="px-4 py-2">
                            {exec.status === 'SUCCEEDED' ? (
                              <span className="text-green-600 flex items-center gap-1">
                                <CheckCircle size={14} /> 成功
                              </span>
                            ) : exec.status === 'FAILED' ? (
                              <span className="text-red-600 flex items-center gap-1">
                                <XCircle size={14} /> 失敗
                              </span>
                            ) : exec.status === 'RUNNING' ? (
                              <span className="text-blue-600 flex items-center gap-1">
                                <Play size={14} /> 実行中
                              </span>
                            ) : (
                              <span className="text-gray-600">{exec.status}</span>
                            )}
                          </td>
                          <td className="px-4 py-2 text-gray-600">
                            {exec.duration_seconds != null
                              ? `${exec.duration_seconds}秒`
                              : '-'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-gray-200 bg-gray-50">
          <div className="text-xs text-gray-500">
            作成日: {formatDateTime(job.created_at)}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => handleAction('execute')}
              disabled={actionLoading}
              className="flex items-center gap-2 px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              <Play size={16} />
              今すぐ実行
            </button>
            {job.status === 'suspended' ? (
              <button
                onClick={() => handleAction('resume')}
                disabled={actionLoading}
                className="flex items-center gap-2 px-4 py-2 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
              >
                <Play size={16} />
                開始
              </button>
            ) : (
              <button
                onClick={() => handleAction('suspend')}
                disabled={actionLoading}
                className="flex items-center gap-2 px-4 py-2 text-sm bg-orange-600 text-white rounded-lg hover:bg-orange-700 disabled:opacity-50"
              >
                <Pause size={16} />
                停止
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

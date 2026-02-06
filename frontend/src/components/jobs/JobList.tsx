import { 
  Play, Pause, PlayCircle, Trash2, Clock, Zap, 
  CheckCircle, XCircle, AlertCircle, MoreVertical 
} from 'lucide-react';
import { JobInfo } from '../../types';
import { useState } from 'react';

interface JobListProps {
  jobs: JobInfo[];
  onAction: (jobId: string, action: 'resume' | 'suspend' | 'execute' | 'delete') => void;
  onSelect: (jobId: string) => void;
}

export default function JobList({ jobs, onAction, onSelect }: JobListProps) {
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'running':
        return <CheckCircle size={16} className="text-green-500" />;
      case 'suspended':
        return <Pause size={16} className="text-gray-400" />;
      case 'failed':
        return <XCircle size={16} className="text-red-500" />;
      default:
        return <AlertCircle size={16} className="text-yellow-500" />;
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'running':
        return '実行中';
      case 'suspended':
        return '停止中';
      case 'failed':
        return '失敗';
      default:
        return status;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'running':
        return 'bg-green-100 text-green-800';
      case 'suspended':
        return 'bg-gray-100 text-gray-600';
      case 'failed':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-yellow-100 text-yellow-800';
    }
  };

  const formatSchedule = (job: JobInfo) => {
    if (job.job_type === 'triggered' && job.trigger) {
      return `${job.trigger.source_table} 変更時`;
    }
    if (job.schedule) {
      if (job.schedule.schedule_type === 'interval') {
        const unit = job.schedule.interval_unit === 'HOURS' ? '時間' 
          : job.schedule.interval_unit === 'MINUTES' ? '分' : '秒';
        return `${job.schedule.interval_value}${unit}ごと`;
      }
      if (job.schedule.schedule_type === 'cron') {
        return job.schedule.cron_expression || 'カスタムスケジュール';
      }
    }
    return '-';
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return '-';
    try {
      const date = new Date(dateStr);
      return date.toLocaleString('ja-JP', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="space-y-3">
      {jobs.map((job) => (
        <div
          key={job.id}
          className="bg-white rounded-lg border border-gray-200 hover:border-gray-300 hover:shadow-sm transition-all"
        >
          <div className="p-4">
            <div className="flex items-start justify-between">
              {/* Left: Job Info */}
              <div 
                className="flex-1 cursor-pointer"
                onClick={() => onSelect(job.id)}
              >
                <div className="flex items-center gap-3 mb-2">
                  {/* Job Type Icon */}
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                    job.job_type === 'scheduled' ? 'bg-blue-100' : 'bg-purple-100'
                  }`}>
                    {job.job_type === 'scheduled' ? (
                      <Clock size={20} className="text-blue-600" />
                    ) : (
                      <Zap size={20} className="text-purple-600" />
                    )}
                  </div>
                  
                  {/* Job Name and Workflow */}
                  <div>
                    <h3 className="font-semibold text-gray-900">{job.name}</h3>
                    <p className="text-sm text-gray-500">
                      {job.workflow_name || 'ワークフロー未設定'}
                    </p>
                  </div>
                </div>

                {/* Description */}
                {job.description && (
                  <p className="text-sm text-gray-600 mb-3 ml-13">
                    {job.description}
                  </p>
                )}

                {/* Meta Info */}
                <div className="flex items-center gap-4 text-sm text-gray-500 ml-13">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${getStatusColor(job.status)}`}>
                    {getStatusIcon(job.status)}
                    <span className="ml-1">{getStatusLabel(job.status)}</span>
                  </span>
                  
                  <span className="flex items-center gap-1">
                    {job.job_type === 'scheduled' ? (
                      <Clock size={14} />
                    ) : (
                      <Zap size={14} />
                    )}
                    {formatSchedule(job)}
                  </span>

                  {job.last_run_at && (
                    <span>
                      最終実行: {formatDate(job.last_run_at)}
                    </span>
                  )}
                </div>
              </div>

              {/* Right: Actions */}
              <div className="flex items-center gap-2">
                {/* Quick Actions */}
                {job.status === 'suspended' ? (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onAction(job.id, 'resume');
                    }}
                    className="flex items-center gap-1 px-3 py-1.5 text-sm bg-green-50 text-green-700 hover:bg-green-100 rounded-lg"
                    title="開始"
                  >
                    <Play size={14} />
                    開始
                  </button>
                ) : (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onAction(job.id, 'suspend');
                    }}
                    className="flex items-center gap-1 px-3 py-1.5 text-sm bg-gray-100 text-gray-700 hover:bg-gray-200 rounded-lg"
                    title="停止"
                  >
                    <Pause size={14} />
                    停止
                  </button>
                )}

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onAction(job.id, 'execute');
                  }}
                  className="flex items-center gap-1 px-3 py-1.5 text-sm bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-lg"
                  title="今すぐ実行"
                >
                  <PlayCircle size={14} />
                  実行
                </button>

                {/* More Menu */}
                <div className="relative">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setOpenMenuId(openMenuId === job.id ? null : job.id);
                    }}
                    className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded"
                  >
                    <MoreVertical size={16} />
                  </button>
                  
                  {openMenuId === job.id && (
                    <>
                      <div 
                        className="fixed inset-0 z-10"
                        onClick={() => setOpenMenuId(null)}
                      />
                      <div className="absolute right-0 top-full mt-1 w-36 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-20">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setOpenMenuId(null);
                            onSelect(job.id);
                          }}
                          className="w-full px-3 py-2 text-sm text-left text-gray-700 hover:bg-gray-50"
                        >
                          詳細を表示
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setOpenMenuId(null);
                            onAction(job.id, 'delete');
                          }}
                          className="w-full px-3 py-2 text-sm text-left text-red-600 hover:bg-red-50"
                        >
                          <Trash2 size={14} className="inline mr-2" />
                          削除
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

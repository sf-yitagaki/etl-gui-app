import { useState, useEffect } from 'react';
import { X, Clock, Zap, ChevronRight, ChevronLeft, Check } from 'lucide-react';
import { jobAPI, workflowAPI } from '../../utils/api';
import { JobCreateRequest, ScheduleConfig, TriggerConfig, WorkflowItem, SCHEDULE_PRESETS } from '../../types';
import ScheduleBuilder from './ScheduleBuilder';
import TriggerBuilder from './TriggerBuilder';

interface JobCreateWizardProps {
  onClose: () => void;
  onSuccess: () => void;
}

type Step = 'type' | 'workflow' | 'config' | 'confirm';

export default function JobCreateWizard({ onClose, onSuccess }: JobCreateWizardProps) {
  const [step, setStep] = useState<Step>('type');
  const [jobType, setJobType] = useState<'scheduled' | 'triggered'>('scheduled');
  const [workflows, setWorkflows] = useState<WorkflowItem[]>([]);
  const [selectedWorkflowId, setSelectedWorkflowId] = useState<string>('');
  const [jobName, setJobName] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [schedule, setSchedule] = useState<ScheduleConfig>(SCHEDULE_PRESETS[3].config); // 毎日 9:00
  const [trigger, setTrigger] = useState<TriggerConfig>({
    trigger_type: 'stream',
    source_database: '',
    source_schema: '',
    source_table: '',
    stream_type: 'standard',
    check_interval_minutes: 5,
  });
  const [serverlessSize, setServerlessSize] = useState<'XSMALL' | 'SMALL' | 'MEDIUM' | 'LARGE' | 'XLARGE'>('XSMALL');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadWorkflows();
  }, []);

  const loadWorkflows = async () => {
    try {
      const result = await workflowAPI.list();
      setWorkflows(result.workflows);
    } catch (err) {
      setError('ワークフローの読み込みに失敗しました');
    }
  };

  const getSelectedWorkflow = () => {
    return workflows.find(w => w.id === selectedWorkflowId);
  };

  const canProceed = () => {
    switch (step) {
      case 'type':
        return true;
      case 'workflow':
        return selectedWorkflowId !== '';
      case 'config':
        if (!jobName.trim()) return false;
        if (jobType === 'triggered') {
          return trigger.source_database && trigger.source_schema && trigger.source_table;
        }
        return true;
      case 'confirm':
        return true;
      default:
        return false;
    }
  };

  const handleNext = () => {
    const steps: Step[] = ['type', 'workflow', 'config', 'confirm'];
    const currentIndex = steps.indexOf(step);
    if (currentIndex < steps.length - 1) {
      setStep(steps[currentIndex + 1]);
    }
  };

  const handleBack = () => {
    const steps: Step[] = ['type', 'workflow', 'config', 'confirm'];
    const currentIndex = steps.indexOf(step);
    if (currentIndex > 0) {
      setStep(steps[currentIndex - 1]);
    }
  };

  const handleSubmit = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const request: JobCreateRequest = {
        name: jobName,
        description: jobDescription || undefined,
        workflow_id: selectedWorkflowId,
        job_type: jobType,
        schedule: jobType === 'scheduled' ? schedule : undefined,
        trigger: jobType === 'triggered' ? trigger : undefined,
        serverless_size: serverlessSize,
      };

      await jobAPI.create(request);
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ジョブの作成に失敗しました');
    } finally {
      setIsLoading(false);
    }
  };

  const renderStepIndicator = () => {
    const steps = [
      { key: 'type', label: 'タイプ選択' },
      { key: 'workflow', label: 'ワークフロー' },
      { key: 'config', label: '設定' },
      { key: 'confirm', label: '確認' },
    ];

    return (
      <div className="flex items-center justify-center mb-6">
        {steps.map((s, index) => (
          <div key={s.key} className="flex items-center">
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                step === s.key
                  ? 'bg-snowflake-blue text-white'
                  : steps.findIndex(x => x.key === step) > index
                  ? 'bg-green-500 text-white'
                  : 'bg-gray-200 text-gray-500'
              }`}
            >
              {steps.findIndex(x => x.key === step) > index ? (
                <Check size={16} />
              ) : (
                index + 1
              )}
            </div>
            <span className={`ml-2 text-sm ${step === s.key ? 'text-gray-900 font-medium' : 'text-gray-500'}`}>
              {s.label}
            </span>
            {index < steps.length - 1 && (
              <div className="w-8 h-px bg-gray-300 mx-3" />
            )}
          </div>
        ))}
      </div>
    );
  };

  const renderTypeSelection = () => (
    <div className="space-y-4">
      <h3 className="text-lg font-medium text-gray-900 mb-4">ジョブタイプを選択</h3>
      
      <div className="grid grid-cols-2 gap-4">
        <button
          onClick={() => setJobType('scheduled')}
          className={`p-6 rounded-xl border-2 text-left transition-all ${
            jobType === 'scheduled'
              ? 'border-snowflake-blue bg-blue-50'
              : 'border-gray-200 hover:border-gray-300'
          }`}
        >
          <div className={`w-12 h-12 rounded-lg flex items-center justify-center mb-4 ${
            jobType === 'scheduled' ? 'bg-snowflake-blue' : 'bg-gray-100'
          }`}>
            <Clock size={24} className={jobType === 'scheduled' ? 'text-white' : 'text-gray-500'} />
          </div>
          <h4 className="font-semibold text-gray-900 mb-2">スケジュール実行</h4>
          <p className="text-sm text-gray-600">
            定期的なスケジュールでワークフローを自動実行します。
            毎日、毎時、週次などの設定が可能です。
          </p>
        </button>

        <button
          onClick={() => setJobType('triggered')}
          className={`p-6 rounded-xl border-2 text-left transition-all ${
            jobType === 'triggered'
              ? 'border-purple-500 bg-purple-50'
              : 'border-gray-200 hover:border-gray-300'
          }`}
        >
          <div className={`w-12 h-12 rounded-lg flex items-center justify-center mb-4 ${
            jobType === 'triggered' ? 'bg-purple-500' : 'bg-gray-100'
          }`}>
            <Zap size={24} className={jobType === 'triggered' ? 'text-white' : 'text-gray-500'} />
          </div>
          <h4 className="font-semibold text-gray-900 mb-2">イベントトリガー</h4>
          <p className="text-sm text-gray-600">
            テーブルのデータ変更を検知して自動実行します。
            リアルタイムなデータ連携に最適です。
          </p>
        </button>
      </div>
    </div>
  );

  const renderWorkflowSelection = () => (
    <div className="space-y-4">
      <h3 className="text-lg font-medium text-gray-900 mb-4">実行するワークフローを選択</h3>
      
      {workflows.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          <p>保存されたワークフローがありません</p>
          <p className="text-sm mt-2">先にワークフローを作成して保存してください</p>
        </div>
      ) : (
        <div className="space-y-2 max-h-64 overflow-y-auto">
          {workflows.map((workflow) => (
            <button
              key={workflow.id}
              onClick={() => {
                setSelectedWorkflowId(workflow.id);
                if (!jobName) {
                  setJobName(`${workflow.name} ジョブ`);
                }
              }}
              className={`w-full p-4 rounded-lg border-2 text-left transition-all ${
                selectedWorkflowId === workflow.id
                  ? 'border-snowflake-blue bg-blue-50'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <div className="font-medium text-gray-900">{workflow.name}</div>
              {workflow.description && (
                <div className="text-sm text-gray-500 mt-1">{workflow.description}</div>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );

  const renderConfiguration = () => (
    <div className="space-y-6">
      <h3 className="text-lg font-medium text-gray-900 mb-4">ジョブ設定</h3>
      
      {/* Job Name & Description */}
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            ジョブ名 <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={jobName}
            onChange={(e) => setJobName(e.target.value)}
            placeholder="例: 日次売上集計ジョブ"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-snowflake-blue focus:border-transparent"
          />
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            説明（任意）
          </label>
          <textarea
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            placeholder="このジョブの説明を入力..."
            rows={2}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-snowflake-blue focus:border-transparent"
          />
        </div>
      </div>

      {/* Schedule or Trigger Configuration */}
      {jobType === 'scheduled' ? (
        <ScheduleBuilder schedule={schedule} onChange={setSchedule} />
      ) : (
        <TriggerBuilder trigger={trigger} onChange={setTrigger} />
      )}

      {/* Compute Size */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          コンピュートサイズ
        </label>
        <div className="flex gap-2">
          {(['XSMALL', 'SMALL', 'MEDIUM', 'LARGE', 'XLARGE'] as const).map((size) => (
            <button
              key={size}
              onClick={() => setServerlessSize(size)}
              className={`px-3 py-1.5 text-sm rounded-lg border transition-colors ${
                serverlessSize === size
                  ? 'border-snowflake-blue bg-blue-50 text-snowflake-blue'
                  : 'border-gray-200 text-gray-600 hover:border-gray-300'
              }`}
            >
              {size}
            </button>
          ))}
        </div>
        <p className="text-xs text-gray-500 mt-1">
          サーバーレスコンピュートを使用します。処理量に応じてサイズを選択してください。
        </p>
      </div>
    </div>
  );

  const renderConfirmation = () => {
    const selectedWorkflow = getSelectedWorkflow();
    
    return (
      <div className="space-y-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">設定内容の確認</h3>
        
        <div className="bg-gray-50 rounded-lg p-4 space-y-4">
          <div className="flex justify-between">
            <span className="text-gray-600">ジョブ名</span>
            <span className="font-medium">{jobName}</span>
          </div>
          
          <div className="flex justify-between">
            <span className="text-gray-600">タイプ</span>
            <span className="font-medium">
              {jobType === 'scheduled' ? 'スケジュール実行' : 'イベントトリガー'}
            </span>
          </div>
          
          <div className="flex justify-between">
            <span className="text-gray-600">ワークフロー</span>
            <span className="font-medium">{selectedWorkflow?.name || '-'}</span>
          </div>
          
          {jobType === 'scheduled' && schedule && (
            <div className="flex justify-between">
              <span className="text-gray-600">スケジュール</span>
              <span className="font-medium">
                {schedule.schedule_type === 'interval'
                  ? `${schedule.interval_value} ${schedule.interval_unit}ごと`
                  : schedule.cron_expression}
              </span>
            </div>
          )}
          
          {jobType === 'triggered' && trigger && (
            <div className="flex justify-between">
              <span className="text-gray-600">トリガーテーブル</span>
              <span className="font-medium">
                {trigger.source_database}.{trigger.source_schema}.{trigger.source_table}
              </span>
            </div>
          )}
          
          <div className="flex justify-between">
            <span className="text-gray-600">コンピュートサイズ</span>
            <span className="font-medium">{serverlessSize}</span>
          </div>
        </div>

        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <p className="text-sm text-yellow-800">
            ジョブは作成後「停止中」の状態で作成されます。
            実行を開始するには、ジョブ一覧から「開始」ボタンをクリックしてください。
          </p>
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900">新規ジョブ作成</h2>
          <button
            onClick={onClose}
            className="p-1 text-gray-400 hover:text-gray-600 rounded"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {renderStepIndicator()}
          
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
              {error}
            </div>
          )}

          {step === 'type' && renderTypeSelection()}
          {step === 'workflow' && renderWorkflowSelection()}
          {step === 'config' && renderConfiguration()}
          {step === 'confirm' && renderConfirmation()}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-gray-200">
          <button
            onClick={step === 'type' ? onClose : handleBack}
            className="flex items-center gap-1 px-4 py-2 text-gray-600 hover:text-gray-800"
          >
            <ChevronLeft size={16} />
            {step === 'type' ? 'キャンセル' : '戻る'}
          </button>

          {step === 'confirm' ? (
            <button
              onClick={handleSubmit}
              disabled={isLoading || !canProceed()}
              className="flex items-center gap-2 px-6 py-2 bg-snowflake-blue text-white rounded-lg hover:bg-blue-600 disabled:opacity-50"
            >
              {isLoading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  作成中...
                </>
              ) : (
                <>
                  <Check size={16} />
                  ジョブを作成
                </>
              )}
            </button>
          ) : (
            <button
              onClick={handleNext}
              disabled={!canProceed()}
              className="flex items-center gap-1 px-4 py-2 bg-snowflake-blue text-white rounded-lg hover:bg-blue-600 disabled:opacity-50"
            >
              次へ
              <ChevronRight size={16} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

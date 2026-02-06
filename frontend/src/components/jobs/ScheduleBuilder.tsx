import { useState } from 'react';
import { Clock, Settings } from 'lucide-react';
import { ScheduleConfig, SCHEDULE_PRESETS } from '../../types';

interface ScheduleBuilderProps {
  schedule: ScheduleConfig;
  onChange: (schedule: ScheduleConfig) => void;
}

export default function ScheduleBuilder({ schedule, onChange }: ScheduleBuilderProps) {
  const [mode, setMode] = useState<'preset' | 'custom'>(
    SCHEDULE_PRESETS.some(p => 
      p.config.schedule_type === schedule.schedule_type &&
      p.config.cron_expression === schedule.cron_expression &&
      p.config.interval_value === schedule.interval_value
    ) ? 'preset' : 'custom'
  );

  const handlePresetSelect = (preset: typeof SCHEDULE_PRESETS[0]) => {
    onChange(preset.config);
  };

  const handleIntervalChange = (value: number, unit: 'SECONDS' | 'MINUTES' | 'HOURS') => {
    onChange({
      ...schedule,
      schedule_type: 'interval',
      interval_value: value,
      interval_unit: unit,
      cron_expression: undefined,
    });
  };

  const handleCronChange = (cron: string) => {
    onChange({
      ...schedule,
      schedule_type: 'cron',
      cron_expression: cron,
      interval_value: undefined,
      interval_unit: undefined,
    });
  };

  const handleTimezoneChange = (tz: string) => {
    onChange({
      ...schedule,
      timezone: tz,
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <label className="block text-sm font-medium text-gray-700">
          スケジュール設定
        </label>
        <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-0.5">
          <button
            onClick={() => setMode('preset')}
            className={`flex items-center gap-1 px-3 py-1 text-sm rounded-md transition-colors ${
              mode === 'preset'
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-600 hover:text-gray-800'
            }`}
          >
            <Clock size={14} />
            かんたん設定
          </button>
          <button
            onClick={() => setMode('custom')}
            className={`flex items-center gap-1 px-3 py-1 text-sm rounded-md transition-colors ${
              mode === 'custom'
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-600 hover:text-gray-800'
            }`}
          >
            <Settings size={14} />
            詳細設定
          </button>
        </div>
      </div>

      {mode === 'preset' ? (
        <div className="grid grid-cols-2 gap-2">
          {SCHEDULE_PRESETS.map((preset) => {
            const isSelected = 
              schedule.schedule_type === preset.config.schedule_type &&
              schedule.cron_expression === preset.config.cron_expression &&
              schedule.interval_value === preset.config.interval_value;
            
            return (
              <button
                key={preset.id}
                onClick={() => handlePresetSelect(preset)}
                className={`p-3 rounded-lg border-2 text-left transition-all ${
                  isSelected
                    ? 'border-snowflake-blue bg-blue-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <div className="font-medium text-gray-900 text-sm">{preset.label}</div>
                <div className="text-xs text-gray-500">{preset.description}</div>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="space-y-4 bg-gray-50 rounded-lg p-4">
          {/* Schedule Type */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              スケジュールタイプ
            </label>
            <div className="flex gap-2">
              <button
                onClick={() => onChange({ ...schedule, schedule_type: 'interval' })}
                className={`px-4 py-2 text-sm rounded-lg border transition-colors ${
                  schedule.schedule_type === 'interval'
                    ? 'border-snowflake-blue bg-blue-50 text-snowflake-blue'
                    : 'border-gray-200 text-gray-600 hover:border-gray-300'
                }`}
              >
                間隔指定
              </button>
              <button
                onClick={() => onChange({ ...schedule, schedule_type: 'cron' })}
                className={`px-4 py-2 text-sm rounded-lg border transition-colors ${
                  schedule.schedule_type === 'cron'
                    ? 'border-snowflake-blue bg-blue-50 text-snowflake-blue'
                    : 'border-gray-200 text-gray-600 hover:border-gray-300'
                }`}
              >
                CRON式
              </button>
            </div>
          </div>

          {schedule.schedule_type === 'interval' ? (
            <div className="flex items-center gap-3">
              <input
                type="number"
                min={1}
                value={schedule.interval_value || 60}
                onChange={(e) => handleIntervalChange(
                  parseInt(e.target.value) || 1,
                  schedule.interval_unit || 'MINUTES'
                )}
                className="w-24 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-snowflake-blue focus:border-transparent"
              />
              <select
                value={schedule.interval_unit || 'MINUTES'}
                onChange={(e) => handleIntervalChange(
                  schedule.interval_value || 60,
                  e.target.value as 'SECONDS' | 'MINUTES' | 'HOURS'
                )}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-snowflake-blue focus:border-transparent"
              >
                <option value="SECONDS">秒</option>
                <option value="MINUTES">分</option>
                <option value="HOURS">時間</option>
              </select>
              <span className="text-gray-600">ごとに実行</span>
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <label className="block text-xs text-gray-500 mb-1">
                  CRON式（分 時 日 月 曜日）
                </label>
                <input
                  type="text"
                  value={schedule.cron_expression || '0 9 * * *'}
                  onChange={(e) => handleCronChange(e.target.value)}
                  placeholder="0 9 * * *"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-snowflake-blue focus:border-transparent font-mono"
                />
              </div>
              <div className="text-xs text-gray-500 bg-white rounded p-3 border border-gray-200">
                <div className="font-medium mb-2">CRON式の例:</div>
                <div className="grid grid-cols-2 gap-2">
                  <div><code className="bg-gray-100 px-1">0 9 * * *</code> 毎日 9:00</div>
                  <div><code className="bg-gray-100 px-1">0 0 * * *</code> 毎日 0:00</div>
                  <div><code className="bg-gray-100 px-1">0 */2 * * *</code> 2時間ごと</div>
                  <div><code className="bg-gray-100 px-1">0 9 * * MON</code> 毎週月曜 9:00</div>
                  <div><code className="bg-gray-100 px-1">0 9 1 * *</code> 毎月1日 9:00</div>
                  <div><code className="bg-gray-100 px-1">30 8 * * MON-FRI</code> 平日 8:30</div>
                </div>
              </div>
            </div>
          )}

          {/* Timezone */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              タイムゾーン
            </label>
            <select
              value={schedule.timezone}
              onChange={(e) => handleTimezoneChange(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-snowflake-blue focus:border-transparent"
            >
              <option value="Asia/Tokyo">Asia/Tokyo (日本標準時)</option>
              <option value="UTC">UTC (協定世界時)</option>
              <option value="America/New_York">America/New_York (東部標準時)</option>
              <option value="America/Los_Angeles">America/Los_Angeles (太平洋標準時)</option>
              <option value="Europe/London">Europe/London (グリニッジ標準時)</option>
            </select>
          </div>
        </div>
      )}

      {/* Preview */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
        <div className="text-sm text-blue-800">
          <span className="font-medium">設定内容: </span>
          {schedule.schedule_type === 'interval' ? (
            <span>{schedule.interval_value} {schedule.interval_unit === 'HOURS' ? '時間' : schedule.interval_unit === 'MINUTES' ? '分' : '秒'}ごとに実行</span>
          ) : (
            <span>CRON: {schedule.cron_expression} ({schedule.timezone})</span>
          )}
        </div>
      </div>
    </div>
  );
}

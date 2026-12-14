// Nhập mức hoàn thành nhiệm vụ và dẫn chứng từ bài làm gốc theo rubric.
import { useId } from 'react'
import { AlertTriangle, Info, Quote, Target } from 'lucide-react'
import {
  GradingFormSection,
  GradingNumberInput,
  GradingSelect,
  GradingTextArea,
} from '@/features/submissions/components/grading.form.controls'
import { selectQuickOutcome } from '@/features/submissions/helpers/teacher.quick.feedback'
import type { TeacherDraft, TeacherRubric } from '@/features/submissions/helpers/teacher.grading'
import type { DiscrepantArea } from '@/features/submissions/helpers/grading.comparison'
import { tUi, useUiLanguage } from '@/i18n/ui.text'

export function TeacherRubricTaskFields({
  rubric,
  value,
  onChange,
  disabled,
  speaking,
  flaggedOutcome,
  outcomeAnchorId,
}: {
  rubric: TeacherRubric
  value: TeacherDraft
  onChange: (value: TeacherDraft) => void
  disabled: boolean
  speaking: boolean
  flaggedOutcome?: DiscrepantArea | null
  outcomeAnchorId?: string
}) {
  useUiLanguage()
  const id = useId()
  if (!rubric.task_policy) return null
  return (
    <GradingFormSection
      icon={Target}
      title={tUi('Mức độ hoàn thành nhiệm vụ')}
      description={tUi('Xác định mức đáp ứng đề và ghi dẫn chứng trước khi cho điểm từng tiêu chí.')}
    >
      <div className="grid min-w-0 items-start gap-5 lg:grid-cols-2">
        <div className="min-w-0 space-y-5">
          <div
            id={outcomeAnchorId}
            tabIndex={flaggedOutcome ? -1 : undefined}
            className={`scroll-mt-28 space-y-2 ${
              flaggedOutcome
                ? `rounded-xl border-2 p-3.5 ${
                    flaggedOutcome.severity === 'HIGH'
                      ? 'border-rose-400 bg-rose-50/50 ring-2 ring-rose-500/15 dark:border-rose-600 dark:bg-rose-950/25'
                      : 'border-amber-400 bg-amber-50/50 ring-2 ring-amber-500/15 dark:border-amber-600 dark:bg-amber-950/25'
                  }`
                : ''
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor={`${id}-outcome`}
                className="text-sm font-medium text-slate-700 dark:text-slate-200"
              >
                {tUi('Mức đáp ứng đề')}
              </label>
              {flaggedOutcome && (
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10.5px] font-bold ${
                    flaggedOutcome.severity === 'HIGH'
                      ? 'border-rose-300 bg-rose-100 text-rose-800 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200'
                      : 'border-amber-300 bg-amber-100 text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200'
                  }`}
                >
                  <AlertTriangle aria-hidden="true" className="size-3" />
                  {tUi('Cần rà soát')}
                </span>
              )}
            </div>
            {flaggedOutcome && (
              <p className="text-[11px] leading-5 text-amber-900 dark:text-amber-200">
                {flaggedOutcome.hint}
              </p>
            )}
            <GradingSelect<TeacherDraft['outcome']>
              id={`${id}-outcome`}
              disabled={disabled}
              value={value.outcome}
              showSearch={false}
              placeholder={tUi('Chọn kết luận')}
              onChange={(next) => onChange(selectQuickOutcome(rubric, value, next))}
              options={[
                { value: 'ON_TASK', label: tUi('Đáp ứng đầy đủ nhiệm vụ') },
                { value: 'PARTIAL', label: tUi('Đáp ứng một phần') },
                { value: 'OFF_TOPIC', label: tUi('Hoàn toàn lệch đề — điểm bài 0') },
                { value: 'UNGRADABLE', label: tUi('Không có nội dung có thể chấm') },
              ]}
            />
          </div>
          {speaking &&
            (rubric.task_policy.version === 'independent-task-v2' || rubric.task_policy.requires_audio_failure_reason) &&
            value.outcome === 'UNGRADABLE' && (
              <div className="space-y-2">
                <label
                  htmlFor={`${id}-reason`}
                  className="text-sm font-medium text-slate-700 dark:text-slate-200"
                >
                  {tUi('Lý do không thể chấm')}
                </label>
                <GradingSelect<string>
                  id={`${id}-reason`}
                  disabled={disabled}
                  value={value.ungradableReason || ''}
                  showSearch={false}
                  placeholder={tUi('Chọn lý do')}
                  onChange={(next) => onChange({ ...value, ungradableReason: next })}
                  options={[
                    {
                      value: 'EMPTY_OR_MEANINGLESS',
                      label: tUi('Bài trống / không có nội dung có nghĩa'),
                    },
                    {
                      value: 'TECHNICAL_AUDIO',
                      label: tUi('Audio lỗi / quá nhỏ không nghe được — cần khôi phục'),
                    },
                  ]}
                />
              </div>
            )}
          {rubric.task_policy.version === 'independent-task-v2' && rubric.task_policy.coverage_mode === 'REFERENCE_COVERAGE' && (
            <div className="space-y-2">
              <label
                htmlFor={`${id}-coverage`}
                className="text-sm font-medium text-slate-700 dark:text-slate-200"
              >
                {tUi('Độ bao phủ văn bản mẫu (0–100%)')}
              </label>
              <GradingNumberInput
                id={`${id}-coverage`}
                suffix="%"
                min={0}
                max={100}
                step={1}
                value={value.referenceCoverage || ''}
                onChange={(e) => onChange({ ...value, referenceCoverage: e.target.value })}
                aria-describedby={`${id}-coverage-hint`}
                placeholder={tUi('Nhập tỷ lệ')}
              />
              <p
                id={`${id}-coverage-hint`}
                className="text-xs leading-5 text-slate-500 dark:text-slate-400"
              >
                {tUi('Đối chiếu lời nghe được với văn bản gốc. Đây là mức hoàn thành nội dung, không phải điểm phát âm.')}
              </p>
            </div>
          )}
          <GradingTextArea
            label={tUi('Căn cứ kết luận')}
            maxLength={3000}
            rows={4}
            value={value.reason}
            onChange={(e) => onChange({ ...value, reason: e.target.value })}
            placeholder={tUi('Giải thích mức đáp ứng đề dựa trên bài làm gốc…')}
            hint={tUi('Nêu nội dung đã thực hiện và những yêu cầu còn thiếu.')}
          />
        </div>
        <div className="min-w-0 space-y-4">
          {(Array.isArray(rubric.task_policy.requirements) ? rubric.task_policy.requirements : []).map((r) => {
            const item = value.requirements[r.id] || { status: '', evidence: '' }
            return (
              <div
                key={r.id}
                className="min-w-0 space-y-4 rounded-xl border border-slate-200 bg-slate-50/50 p-4 dark:border-slate-700 dark:bg-slate-950/20"
              >
                <div className="flex items-start gap-2.5">
                  <Quote aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-indigo-500" />
                  <p className="break-words text-sm leading-6 text-slate-700 dark:text-slate-200">
                    <span className="font-semibold">
                      {r.id === 'R0' ? tUi('Nhiệm vụ chính') : r.id}:{' '}
                    </span>
                    {r.text}
                  </p>
                </div>
                <div className="space-y-2">
                  <label
                    htmlFor={`${id}-${r.id}`}
                    className="text-sm font-medium text-slate-700 dark:text-slate-200"
                  >
                    {tUi('Mức thực hiện')}
                  </label>
                  <GradingSelect<string>
                    id={`${id}-${r.id}`}
                    disabled={disabled}
                    value={item.status}
                    showSearch={false}
                    placeholder={tUi('Chọn mức')}
                    onChange={(next) =>
                      onChange({
                        ...value,
                        requirements: { ...value.requirements, [r.id]: { ...item, status: next } },
                      })
                    }
                    options={[
                      { value: 'MET', label: tUi('Đã đáp ứng') },
                      { value: 'PARTIAL', label: tUi('Chưa đầy đủ') },
                      { value: 'MISSING', label: tUi('Chưa thực hiện') },
                    ]}
                  />
                </div>
                <GradingTextArea
                  label={`${
                    speaking
                      ? tUi('Ghi lời thực sự nghe được từ audio gốc')
                      : tUi('Trích nguyên văn từ bài làm')
                  } ${item.status === 'MISSING' ? tUi('(có thể để trống)') : tUi('(bắt buộc)')}`}
                  maxLength={1200}
                  rows={3}
                  value={item.evidence}
                  onChange={(e) =>
                    onChange({
                      ...value,
                      requirements: {
                        ...value.requirements,
                        [r.id]: { ...item, evidence: e.target.value },
                      },
                    })
                  }
                  placeholder={
                    speaking
                      ? tUi('Ghi chính xác lời học viên nói trong bản thu…')
                      : tUi('Trích dẫn chính xác từ bài viết của học viên…')
                  }
                />
              </div>
            )
          })}
        </div>
      </div>
      <div className="flex items-start gap-2.5 rounded-xl bg-indigo-50/70 p-3.5 text-xs leading-6 text-indigo-800 dark:bg-indigo-950/30 dark:text-indigo-200">
        <Info aria-hidden="true" className="mt-1 size-4 shrink-0" />
        <p>
          {speaking
            ? tUi('Nghe audio gốc để xác nhận từng mục tiêu; trích dẫn của giáo viên là minh chứng nghe thủ công. Bài không thực hiện nhiệm vụ nhận 0; bài tự do đạt một phần tối đa 79 theo band nội bộ. Hội thoại được giới hạn theo mức hoàn thành từng lượt (đầy đủ, một phần hoặc chưa thực hiện); bài đọc/nhại được giới hạn theo mức hoàn thành văn bản ở tiêu chí đáp ứng đề.')
            : tUi('Bài hoàn toàn lệch đề nhận 0 điểm bài làm; điểm ngôn ngữ vẫn được giữ để hướng dẫn học. Đáp ứng đầy đủ: tiêu chí đáp ứng đề từ 80; đáp ứng một phần: lớn hơn 0 và dưới 80.')}
        </p>
      </div>
    </GradingFormSection>
  )
}

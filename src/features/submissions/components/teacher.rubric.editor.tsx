// Biểu mẫu chấm rubric với nhóm nhiệm vụ, nhận định, điểm thành phần và kết quả máy chủ.
import {
  ClipboardCheck,
  Info,
  ListChecks,
  Loader2,
  ShieldCheck,
  Sparkles,
  TriangleAlert,
} from 'lucide-react'
import {
  GradingCheckbox,
  GradingFormSection,
  GradingTextArea,
} from '@/features/submissions/components/grading.form.controls'
import { TeacherRubricTaskFields } from '@/features/submissions/components/teacher.rubric.task.fields'
import { TeacherRubricScoreFields } from '@/features/submissions/components/teacher.rubric.score.fields'
import type {
  TeacherRubric,
  TeacherDraft,
  ScorePolicy,
} from '@/features/submissions/helpers/teacher.grading'
import type { DiscrepantArea } from '@/features/submissions/helpers/grading.comparison'
import { tUi, useUiLanguage } from '@/i18n/ui.text'

export function TeacherRubricEditor({
  rubric,
  value,
  onChange,
  calculated,
  pending,
  error,
  disabled = false,
  flaggedAreas,
  fieldIdPrefix,
}: {
  rubric: TeacherRubric
  value: TeacherDraft
  onChange: (value: TeacherDraft) => void
  calculated?: { raw: number; overall: number; score_policy?: ScorePolicy } | null
  pending?: boolean
  error?: string | null
  disabled?: boolean
  flaggedAreas?: DiscrepantArea[]
  fieldIdPrefix?: string
}) {
  useUiLanguage()
  const criteria = Array.isArray(rubric.criteria) ? rubric.criteria : []
  const speaking =
    rubric.skill === 'SPEAKING' || Boolean(rubric.task_policy?.version?.startsWith('speaking-task-gate-'))
  const flaggedOutcome = (flaggedAreas || []).find((a) => a.kind === 'TASK_OUTCOME') || null
  return (
    <fieldset
      disabled={disabled}
      className={`min-w-0 space-y-5 border-0 p-0 ${disabled ? 'select-none opacity-75' : ''}`}
    >
      <legend className="sr-only">{tUi('Phiếu chấm của giáo viên')}</legend>
      <div className="space-y-3 rounded-xl bg-slate-50 p-4 dark:bg-slate-950/30">
        <div className="flex items-start gap-2.5">
          <Info aria-hidden="true" className="mt-1 size-4 shrink-0 text-indigo-500" />
          <p className="text-sm leading-7 text-slate-600 dark:text-slate-300">
            {rubric.description}
          </p>
        </div>
        <details className="text-xs text-slate-500 dark:text-slate-400">
          <summary className="w-fit cursor-pointer rounded font-medium outline-none focus-visible:ring-2 focus-visible:ring-indigo-500">
            {tUi('Thông tin rubric')}
          </summary>
          <p className="mt-2 break-all">{tUi('Rubric đã lưu:')} {rubric.version}</p>
        </details>
      </div>
      {!!Object.keys(value.aiFeedback || {}).length && (
        <GradingFormSection
          icon={Sparkles}
          title={tUi('Kiểm duyệt nhận xét AI')}
          description={tUi('Đã điền theo kết quả AI. Đối chiếu bài gốc, bỏ chọn nhận xét sai hoặc sửa nội dung trước khi lưu. Điểm và dẫn chứng bên dưới cũng có thể chỉnh lại.')}
        >
          <div className="grid min-w-0 gap-4 md:grid-cols-2">
            {Object.entries(value.aiFeedback || {}).map(([key, comment]) => (
              <div key={key} className="min-w-0 space-y-3">
                <GradingCheckbox
                  label={tUi('{{v0}} · AI đề xuất', { v0: criteria.find((c) => c.key === key)?.label || key })}
                  checked={value.selectedAiFeedback?.includes(key) || false}
                  onChange={(e) =>
                    onChange({
                      ...value,
                      selectedAiFeedback: e.target.checked
                        ? [...(value.selectedAiFeedback || []), key]
                        : (value.selectedAiFeedback || []).filter((item) => item !== key),
                    })
                  }
                />
                {value.selectedAiFeedback?.includes(key) && (
                  <GradingTextArea
                    label={tUi('Sửa nhận xét AI: {{v0}}', { v0: criteria.find((c) => c.key === key)?.label || key })}
                    maxLength={3000}
                    rows={3}
                    value={comment}
                    onChange={(e) =>
                      onChange({
                        ...value,
                        aiFeedback: { ...value.aiFeedback, [key]: e.target.value },
                      })
                    }
                  />
                )}
              </div>
            ))}
          </div>
        </GradingFormSection>
      )}
      <TeacherRubricTaskFields
        rubric={rubric}
        value={value}
        onChange={onChange}
        disabled={disabled}
        speaking={speaking}
        flaggedOutcome={flaggedOutcome}
        outcomeAnchorId={fieldIdPrefix ? `${fieldIdPrefix}-task-outcome` : undefined}
      />
      {!!rubric.quick_feedback?.length && (
        <GradingFormSection
          icon={ListChecks}
          title={tUi('Nhận định chọn nhanh')}
          description={tUi('Chọn các lỗi đã xác nhận từ bài gốc. Các lựa chọn tạo nhận xét, không tự trừ điểm.')}
        >
          <div className="grid min-w-0 gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
            {rubric.quick_feedback.map((item) => (
              <GradingCheckbox
                key={item.code}
                label={item.label}
                checked={value.feedbackTags?.includes(item.code) || false}
                onChange={(e) =>
                  onChange({
                    ...value,
                    feedbackTags: e.target.checked
                      ? [...(value.feedbackTags || []), item.code]
                      : (value.feedbackTags || []).filter((code) => code !== item.code),
                  })
                }
              />
            ))}
          </div>
        </GradingFormSection>
      )}
      <TeacherRubricScoreFields
        rubric={rubric}
        value={value}
        onChange={onChange}
        flaggedAreas={flaggedAreas}
        fieldIdPrefix={fieldIdPrefix}
      />
      <div className="space-y-4 rounded-2xl border border-indigo-200 bg-indigo-50/60 p-4 dark:border-indigo-900 dark:bg-indigo-950/20 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white text-indigo-600 shadow-sm dark:bg-indigo-950 dark:text-indigo-400">
              {pending ? (
                <Loader2 aria-hidden="true" className="size-5 animate-spin" />
              ) : (
                <ClipboardCheck aria-hidden="true" className="size-5" />
              )}
            </span>
            <div>
              <h3 className="text-sm font-semibold text-indigo-950 dark:text-indigo-100">
                {tUi('Kết quả chấm của giáo viên')}
              </h3>
              <p
                aria-live="polite"
                className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400"
              >
                {pending
                  ? tUi('Đang kiểm tra điểm trên máy chủ…')
                  : calculated
                  ? tUi('Điểm tổng đã được tính theo rubric.')
                  : tUi('Nhập đủ phiếu chấm để tính điểm.')}
              </p>
            </div>
          </div>
          {calculated && !pending && (
            <p
              className="text-3xl font-bold tabular-nums tracking-tight text-indigo-700 dark:text-indigo-300"
              aria-label={tUi('Điểm giáo viên: {{v0}}/{{v1}}', { v0: calculated.raw, v1: rubric.max_score })}
              aria-live="polite"
              aria-atomic="true"
            >
              {calculated.raw}
              <span className="ml-1 text-sm font-medium text-slate-500 dark:text-slate-400">
                /{rubric.max_score}
              </span>
            </p>
          )}
        </div>
        {calculated && !pending && rubric.standard === 'TOEIC' && (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {tUi('Tỷ lệ nội bộ')} {calculated.overall}/100
          </p>
        )}
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm leading-6 text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
          >
            <TriangleAlert aria-hidden="true" className="mt-1 size-4 shrink-0" />
            <p className="min-w-0 whitespace-pre-line break-words">{error}</p>
          </div>
        )}
        {calculated?.score_policy?.applied_cap === 0 && (
          <p className="text-sm leading-6 text-slate-600 dark:text-slate-300">
            {tUi('Điểm trước điều kiện:')} {calculated.score_policy.pre_policy_score}{tUi('; điểm cuối: 0 do không thực hiện nhiệm vụ.')}
          </p>
        )}
        {calculated?.score_policy?.applied_cap != null &&
          calculated.score_policy.applied_cap > 0 && (
            <p className="text-sm leading-6 text-slate-600 dark:text-slate-300">
              {tUi('Điểm trước điều kiện:')} {calculated.score_policy.pre_policy_score}{tUi('; trần theo mức thực hiện nhiệm vụ:')} {calculated.score_policy.applied_cap}{tUi('; điểm cuối:')} {calculated.raw}.
            </p>
          )}
        <p className="flex items-start gap-2 border-t border-indigo-100 pt-3 text-xs leading-5 text-slate-500 dark:border-indigo-900 dark:text-slate-400">
          <ShieldCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          {tUi('Điểm tổng được kiểm tra và tính lại trên máy chủ. Nhận xét phải giải thích căn cứ chấm từ bài làm gốc.')}
        </p>
      </div>
    </fieldset>
  )
}

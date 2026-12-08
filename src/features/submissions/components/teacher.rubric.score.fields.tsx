// Các thẻ nhập điểm thành phần theo tiêu chí và trọng số rubric đã lưu.
import { useId } from 'react'
import {
  AudioLines,
  BookOpen,
  ClipboardCheck,
  Mail,
  MessageCircle,
  Network,
  SpellCheck,
  Target,
  Volume2,
  type LucideIcon,
} from 'lucide-react'
import {
  GradingFormSection,
  GradingNumberInput,
} from '@/features/submissions/components/grading.form.controls'
import type { TeacherDraft, TeacherRubric } from '@/features/submissions/helpers/teacher.grading'

const criterionIcons: Record<string, LucideIcon> = {
  pronunciation: Volume2,
  fluency: AudioLines,
  grammatical_accuracy: SpellCheck,
  lexical_resource: BookOpen,
  task_achievement: Target,
  naturalness: MessageCircle,
  coherence: Network,
  register: Mail,
}

export function TeacherRubricScoreFields({
  rubric,
  value,
  onChange,
}: {
  rubric: TeacherRubric
  value: TeacherDraft
  onChange: (value: TeacherDraft) => void
}) {
  const id = useId()
  const criteria = Array.isArray(rubric.criteria) ? rubric.criteria : []
  const bands = Array.isArray(rubric.bands) ? rubric.bands : []
  return (
    <GradingFormSection
      icon={ClipboardCheck}
      title="Chấm điểm theo tiêu chí"
      description="Nhập điểm từ 0 đến 100 cho từng tiêu chí được áp dụng."
    >
      <div className="grid min-w-0 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {criteria.map((c) => {
          const Icon = criterionIcons[c.key] || ClipboardCheck
          return (
            <div
              key={c.key}
              className="min-w-0 space-y-4 rounded-xl border border-slate-200 bg-white p-4 transition focus-within:border-indigo-300 focus-within:shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:focus-within:border-indigo-700"
            >
              <div className="flex items-start justify-between gap-3">
                <label
                  htmlFor={c.applicable ? `${id}-${c.key}` : undefined}
                  className="flex min-w-0 items-center gap-2 text-sm font-semibold leading-6 text-slate-800 dark:text-slate-100"
                >
                  <Icon
                    aria-hidden="true"
                    className="size-4 shrink-0 text-indigo-500 dark:text-indigo-400"
                  />
                  {c.label}
                </label>
                <span className="shrink-0 rounded-md bg-slate-100 px-2 py-1 text-[10px] font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                  {!c.applicable
                    ? 'Không áp dụng'
                    : rubric.aggregation === 'WEIGHTED'
                    ? `${Number((typeof c.weight === 'number' ? c.weight : 0).toFixed(2))}%`
                    : 'Chẩn đoán /100'}
                </span>
              </div>
              {c.applicable && (
                <>
                  <GradingNumberInput
                    id={`${id}-${c.key}`}
                    aria-label={`Điểm giáo viên: ${c.label}`}
                    aria-describedby={`${id}-${c.key}-hint`}
                    suffix="/100"
                    min={0}
                    max={100}
                    step={1}
                    placeholder="Nhập điểm"
                    value={value.scores[c.key] || ''}
                    onChange={(e) =>
                      onChange({ ...value, scores: { ...value.scores, [c.key]: e.target.value } })
                    }
                  />
                  <p
                    id={`${id}-${c.key}-hint`}
                    className="text-xs leading-6 text-slate-500 dark:text-slate-400"
                  >
                    {c.guidance}
                  </p>
                </>
              )}
            </div>
          )
        })}
      </div>
      {rubric.aggregation === 'HOLISTIC' && (
        <div className="grid gap-5 rounded-xl bg-slate-50 p-4 dark:bg-slate-950/30 lg:grid-cols-2">
          <div className="space-y-1 text-xs leading-6 text-slate-500 dark:text-slate-400">
            {bands.map((band) => (
              <p key={band}>{band}</p>
            ))}
          </div>
          <div className="space-y-2">
            <label
              htmlFor={`${id}-raw`}
              className="text-sm font-medium text-slate-700 dark:text-slate-200"
            >
              Điểm tác vụ của giáo viên (0–{rubric.max_score})
            </label>
            <GradingNumberInput
              id={`${id}-raw`}
              aria-label="Điểm tác vụ của giáo viên"
              suffix={`/${rubric.max_score}`}
              min={0}
              max={rubric.max_score}
              step={1}
              placeholder="Nhập điểm"
              value={value.raw}
              onChange={(e) => onChange({ ...value, raw: e.target.value })}
            />
          </div>
        </div>
      )}
    </GradingFormSection>
  )
}

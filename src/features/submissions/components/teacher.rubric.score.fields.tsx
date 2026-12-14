// Các thẻ nhập điểm thành phần theo tiêu chí và trọng số rubric đã lưu.
import { useId } from 'react'
import {
  AlertTriangle,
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
import type { DiscrepantArea } from '@/features/submissions/helpers/grading.comparison'
import { tUi, useUiLanguage } from '@/i18n/ui.text'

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

const DISCRETE_BANDS = [
  { code: 'B0', label: '0', min: 0, max: 0, mid: 0 },
  { code: 'B1', label: '1–39', min: 1, max: 39, mid: 30 },
  { code: 'B2', label: '40–54', min: 40, max: 54, mid: 48 },
  { code: 'B3', label: '55–69', min: 55, max: 69, mid: 62 },
  { code: 'B4', label: '70–79', min: 70, max: 79, mid: 75 },
  { code: 'B5', label: '80–89', min: 80, max: 89, mid: 84 },
  { code: 'B6', label: '90–100', min: 90, max: 100, mid: 93 },
] as const

function resolveBandCode(raw: string | undefined): string | null {
  if (raw === undefined || raw.trim() === '') return null
  const num = Number(raw)
  if (!Number.isFinite(num)) return null
  return DISCRETE_BANDS.find((b) => num >= b.min && num <= b.max)?.code ?? null
}

export function TeacherRubricScoreFields({
  rubric,
  value,
  onChange,
  flaggedAreas,
  fieldIdPrefix,
}: {
  rubric: TeacherRubric
  value: TeacherDraft
  onChange: (value: TeacherDraft) => void
  flaggedAreas?: DiscrepantArea[]
  fieldIdPrefix?: string
}) {
  useUiLanguage()
  const id = useId()
  const criteria = Array.isArray(rubric.criteria) ? rubric.criteria : []
  const bands = Array.isArray(rubric.bands) ? rubric.bands : []
  const flaggedByCriterion = new Map(
    (flaggedAreas || [])
      .filter((a) => a.kind === 'CRITERION')
      .map((a) => [a.key, a])
  )
  const flaggedHolistic = (flaggedAreas || []).find((a) => a.kind === 'HOLISTIC_SCORE') || null
  return (
    <GradingFormSection
      icon={ClipboardCheck}
      title={tUi('Chấm điểm theo tiêu chí')}
      description={tUi('Nhập điểm từ 0 đến 100 cho từng tiêu chí được áp dụng.')}
    >
      <div className="grid min-w-0 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {criteria.map((c) => {
          const Icon = criterionIcons[c.key] || ClipboardCheck
          const flagged = flaggedByCriterion.get(c.key)
          return (
            <div
              key={c.key}
              id={fieldIdPrefix ? `${fieldIdPrefix}-criterion-${c.key}` : undefined}
              tabIndex={flagged ? -1 : undefined}
              className={`min-w-0 scroll-mt-28 space-y-4 rounded-xl border p-4 transition focus-within:shadow-sm ${
                flagged
                  ? flagged.severity === 'HIGH'
                    ? 'border-2 border-rose-400 bg-rose-50/50 ring-2 ring-rose-500/15 dark:border-rose-600 dark:bg-rose-950/25'
                    : 'border-2 border-amber-400 bg-amber-50/50 ring-2 ring-amber-500/15 dark:border-amber-600 dark:bg-amber-950/25'
                  : 'border-slate-200 bg-white focus-within:border-indigo-300 dark:border-slate-700 dark:bg-slate-900 dark:focus-within:border-indigo-700'
              }`}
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
                    ? tUi('Không áp dụng')
                    : rubric.aggregation === 'WEIGHTED'
                    ? `${Number((typeof c.weight === 'number' ? c.weight : 0).toFixed(2))}%`
                    : tUi('Chẩn đoán /100')}
                </span>
              </div>
              {flagged && (
                <div
                  className={`flex items-start gap-2 rounded-lg border px-2.5 py-2 text-[11px] leading-4 ${
                    flagged.severity === 'HIGH'
                      ? 'border-rose-200 bg-rose-100/70 text-rose-800 dark:border-rose-800/70 dark:bg-rose-950/50 dark:text-rose-200'
                      : 'border-amber-200 bg-amber-100/70 text-amber-800 dark:border-amber-800/70 dark:bg-amber-950/50 dark:text-amber-200'
                  }`}
                >
                  <AlertTriangle aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
                  <p className="min-w-0">
                    <strong className="font-semibold">
                      {flagged.severity === 'HIGH' ? tUi('Lệch rất cao · Cần rà soát: ') : tUi('Cần rà soát: ')}
                    </strong>
                    {flagged.hint}
                  </p>
                </div>
              )}
              {c.applicable && (
                <>
                  <div
                    className="flex flex-wrap gap-1"
                    role="group"
                    aria-label={tUi('Chọn dải điểm nhanh cho {{v0}}', { v0: c.label })}
                  >
                    {DISCRETE_BANDS.map((band) => {
                      const active = resolveBandCode(value.scores[c.key]) === band.code
                      return (
                        <button
                          key={band.code}
                          type="button"
                          onClick={() =>
                            onChange({
                              ...value,
                              scores: { ...value.scores, [c.key]: String(band.mid) },
                            })
                          }
                          title={`${band.code}: ${band.label}`}
                          className={`rounded-md border px-1.5 py-0.5 text-[10px] font-semibold transition ${
                            active
                              ? 'border-indigo-500 bg-indigo-600 text-white'
                              : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-indigo-300 hover:bg-indigo-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                          }`}
                        >
                          {band.code} · {band.label}
                        </button>
                      )
                    })}
                  </div>
                  <GradingNumberInput
                    id={`${id}-${c.key}`}
                    aria-label={tUi('Điểm giáo viên: {{v0}}', { v0: c.label })}
                    aria-describedby={`${id}-${c.key}-hint`}
                    suffix="/100"
                    min={0}
                    max={100}
                    step={0.01}
                    placeholder={tUi('Nhập điểm')}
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
        <div
          id={fieldIdPrefix ? `${fieldIdPrefix}-holistic-raw` : undefined}
          tabIndex={flaggedHolistic ? -1 : undefined}
          className={`grid scroll-mt-28 gap-5 rounded-xl p-4 lg:grid-cols-2 ${
            flaggedHolistic
              ? 'border-2 border-rose-400 bg-rose-50/50 ring-2 ring-rose-500/15 dark:border-rose-600 dark:bg-rose-950/25'
              : 'bg-slate-50 dark:bg-slate-950/30'
          }`}
        >
          <div className="space-y-1 text-xs leading-6 text-slate-500 dark:text-slate-400">
            {flaggedHolistic && (
              <p className="mb-2 flex items-start gap-1.5 rounded-lg border border-rose-200 bg-rose-100/70 px-2.5 py-2 text-[11px] font-medium text-rose-800 dark:border-rose-800/70 dark:bg-rose-950/50 dark:text-rose-200">
                <AlertTriangle aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
                <span>{flaggedHolistic.hint}</span>
              </p>
            )}
            {bands.map((band) => (
              <p key={band}>{band}</p>
            ))}
          </div>
          <div className="space-y-2">
            <label
              htmlFor={`${id}-raw`}
              className="text-sm font-medium text-slate-700 dark:text-slate-200"
            >
              {tUi('Điểm tác vụ của giáo viên (0–')}{rubric.max_score})
            </label>
            <GradingNumberInput
              id={`${id}-raw`}
              aria-label={tUi('Điểm tác vụ của giáo viên')}
              suffix={`/${rubric.max_score}`}
              min={0}
              max={rubric.max_score}
              step={1}
              placeholder={tUi('Nhập điểm')}
              value={value.raw}
              onChange={(e) => onChange({ ...value, raw: e.target.value })}
            />
          </div>
        </div>
      )}
    </GradingFormSection>
  )
}

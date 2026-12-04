import { useTranslation } from 'react-i18next'

export type TeacherReviewDecision = 'KEEP' | 'ADJUST'

export function TeacherReviewDecisionSelect({ value, onChange, canKeep, keepLabel, disabled }: {
  value: TeacherReviewDecision
  onChange: (value: TeacherReviewDecision) => void
  canKeep: boolean
  keepLabel?: string
  disabled?: boolean
}) {
  const { i18n } = useTranslation()
  const vi = i18n.language === 'vi'
  return <select
    aria-label={vi ? 'Quyết định phúc khảo' : 'Grading decision'}
    value={value}
    onChange={event => onChange(event.target.value as TeacherReviewDecision)}
    disabled={disabled}
    className="min-h-11 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 sm:w-auto"
  >
    {canKeep && <option value="KEEP">{keepLabel || (vi ? 'Giữ nguyên điểm số hiện tại' : 'Keep current score')}</option>}
    <option value="ADJUST">{vi ? 'Điều chỉnh sang điểm mới' : 'Adjust to new score'}</option>
  </select>
}

import type { ToeicEstimate } from '@/types/toeic.estimate'
import { tUi, useUiLanguage } from '@/i18n/ui.text'

export function ToeicEstimateCard({ estimate }: { estimate?: ToeicEstimate | null }) {
  useUiLanguage()
  if (!estimate) return null
  const skills = [
    ['Listening', estimate.listening_scaled_score, 495],
    ['Reading', estimate.reading_scaled_score, 495],
    ['Speaking', estimate.speaking_scaled_score, 200],
    ['Writing', estimate.writing_scaled_score, 200],
  ] as const
  return <section className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 space-y-2">
    <h2 className="text-sm font-bold">{tUi('Điểm TOEIC ước tính')}</h2>
    <div className="flex flex-wrap gap-3 text-sm font-semibold text-indigo-600 dark:text-indigo-300">
      {estimate.total_scaled_score != null && <span>L&amp;R {estimate.total_scaled_score}/990</span>}
      {estimate.sw_total_scaled_score != null && <span>S&amp;W {estimate.sw_total_scaled_score}/400</span>}
    </div>
    <div className="flex flex-wrap gap-3 text-xs text-slate-500">
      {skills.map(([skill, score, max]) => score != null && <span key={skill}>{skill}: {score}/{max}</span>)}
    </div>
    <p className="text-xs text-slate-500">{tUi('Ước tính tham khảo, không phải điểm thi chính thức.')}</p>
  </section>
}

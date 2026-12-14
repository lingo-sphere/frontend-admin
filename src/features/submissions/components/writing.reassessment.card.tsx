// Hiển thị nhận xét AI chấm lại độc lập, không thay đổi phiếu chấm của giáo viên.
import { Sparkles } from 'lucide-react'
import { practiceDateLabel } from '@/features/submissions/helpers/practice.submission.display'
import type { IndependentWritingAssessment, WritingCriterionKey } from '@/features/submissions/types/writing.reassessment'
import { WritingTaskAssessmentSummary } from '@/features/submissions/components/writing.task.assessment'
import { tUi, useUiLanguage } from '@/i18n/ui.text'

const criteria: Array<{ key: WritingCriterionKey; label: string }> = [
  { key: 'task_achievement', get label() { return tUi('Đáp ứng đề') } },
  { key: 'grammatical_accuracy', get label() { return tUi('Ngữ pháp') } },
  { key: 'lexical_resource', get label() { return tUi('Từ vựng') } },
  { key: 'coherence', get label() { return tUi('Mạch lạc') } },
  { key: 'naturalness', get label() { return tUi('Tự nhiên') } },
  { key: 'register', get label() { return tUi('Văn phong') } },
]

export function WritingReassessmentCard({ assessment, official = false }: { assessment: IndependentWritingAssessment; official?: boolean }) {
  useUiLanguage()
  const strengths = Array.isArray(assessment.strengths) ? assessment.strengths : []
  const corrections = Array.isArray(assessment.corrections) ? assessment.corrections : []
  const tips = Array.isArray(assessment.actionable_tips) ? assessment.actionable_tips : []
  const weights = assessment.rubric_snapshot?.weights || ({} as Record<WritingCriterionKey, number>)
  return (
    <section className="space-y-4 rounded-xl border border-indigo-200 bg-indigo-50/40 p-4 text-sm dark:border-indigo-800 dark:bg-indigo-950/20">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 font-semibold"><Sparkles size={17} />{tUi('AI chấm lại độc lập')}</h3>
        <strong className="text-lg text-indigo-700 dark:text-indigo-300">{assessment.raw_score}/{assessment.max_score}</strong>
      </div>
      <p className={`text-xs ${official ? 'text-emerald-700 dark:text-emerald-300' : 'text-amber-700 dark:text-amber-300'}`}>{official ? tUi('Đã chốt thành điểm chính thức theo yêu cầu chủ hệ thống') : tUi('Kết quả AI tham khảo · Chờ giáo viên xem xét · Giữ nguyên điểm đã chốt')}</p>
      <p className="whitespace-pre-wrap">{assessment.summary}</p>
      <div className="grid gap-2 sm:grid-cols-2">
        {criteria.map(({ key, label }) => <div key={key} className="rounded-lg bg-white p-3 dark:bg-slate-900">
          <p className="flex justify-between gap-2 font-medium"><span>{label}</span><span>{assessment.criteria_scores?.[key] ?? '—'}/100</span></p>
          <p className="mt-1 text-xs text-slate-500">{(weights[key] ?? 0) > 0 ? tUi('Trọng số {{v0}}%', { v0: weights[key] }) : tUi('Chẩn đoán riêng, không cộng vào tổng')}</p>
          <p className="mt-2 text-xs leading-5">{assessment.criteria_feedback?.[key]?.comment || ''}</p>
        </div>)}
      </div>
      <WritingTaskAssessmentSummary evaluation={{ task_assessment: assessment.task_assessment, score_policy: assessment.score_policy }} title={tUi('Đối chiếu đề gốc')} />
      <details className="space-y-3">
        <summary className="cursor-pointer font-medium">{tUi('Điểm tốt, lỗi cụ thể và cách cải thiện')}</summary>
        <ul className="list-disc space-y-1 pl-5">{strengths.map((text, idx) => <li key={`${idx}:${text}`}>{text}</li>)}</ul>
        {corrections.length === 0 && <p>{tUi('Không phát hiện lỗi bắt buộc sửa.')}</p>}
        {corrections.map((error, index) => <div key={`${index}:${error.original}`} className="space-y-1 rounded-lg border border-slate-200 p-3 dark:border-slate-700">
          <p className="whitespace-pre-wrap break-words"><span className="font-medium">{tUi('Bài gốc:')} </span>{error.original}</p>
          <p className="whitespace-pre-wrap break-words"><span className="font-medium">{tUi('Gợi ý:')} </span>{error.corrected}</p>
          <p className="text-xs leading-5">{error.category}: {error.explanation}</p>
        </div>)}
        <p>{assessment.mechanics_feedback}</p>
        <ul className="list-disc space-y-1 pl-5">{tips.map((text, idx) => <li key={`${idx}:${text}`}>{text}</li>)}</ul>
      </details>
      <p className="break-all text-xs text-slate-500">{practiceDateLabel(assessment.assessed_at)} · {assessment.assessment_version} · {assessment.rubric_snapshot?.rubric_policy || ''}</p>
    </section>
  )
}

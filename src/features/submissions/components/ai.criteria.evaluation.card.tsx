// Thẻ hiển thị chi tiết nhận xét AI và lưới điểm từng tiêu chí trực quan có thanh tiến độ màu.
import { Sparkles, Quote } from 'lucide-react'

interface CriteriaFeedbackEntry {
  comment?: string
  evidence?: string[]
}

interface AiCriteriaEvaluationCardProps {
  isVi: boolean
  scoreLabel: string
  generalFeedback?: string
  criteria?: Record<string, number | null>
  criteriaFeedback?: Record<string, CriteriaFeedbackEntry>
}

const CRITERION_LABELS: Record<string, { vi: string; en: string }> = {
  PRONUNCIATION: { vi: 'Phát âm', en: 'Pronunciation' },
  FLUENCY: { vi: 'Độ trôi chảy', en: 'Fluency' },
  GRAMMATICAL_ACCURACY: { vi: 'Độ chính xác ngữ pháp', en: 'Grammatical Accuracy' },
  GRAMMAR: { vi: 'Ngữ pháp', en: 'Grammar' },
  LEXICAL_RESOURCE: { vi: 'Vốn từ vựng', en: 'Lexical Resource' },
  VOCABULARY: { vi: 'Từ vựng', en: 'Vocabulary' },
  TASK_ACHIEVEMENT: { vi: 'Hoàn thành nhiệm vụ', en: 'Task Achievement' },
  TASK_RESPONSE: { vi: 'Đáp ứng đề bài', en: 'Task Response' },
  NATURALNESS: { vi: 'Độ tự nhiên', en: 'Naturalness' },
  COHERENCE_COHESION: { vi: 'Mạch lạc & Liên kết', en: 'Coherence & Cohesion' },
  CONTENT: { vi: 'Nội dung', en: 'Content' },
  ORGANIZATION: { vi: 'Bố cục bài viết', en: 'Organization' },
  INTONATION: { vi: 'Ngữ điệu', en: 'Intonation' },
}

function getCriterionLabel(key: string, isVi: boolean): string {
  const mapped = CRITERION_LABELS[key.toUpperCase()]
  if (mapped) return isVi ? mapped.vi : mapped.en
  return key
    .toLowerCase()
    .split('_')
    .map((word) => (word ? word[0].toUpperCase() + word.slice(1) : ''))
    .join(' ')
}

function getScoreTone(val: number | null) {
  if (val === null || !Number.isFinite(val)) {
    return {
      card: 'border-dashed border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-800/25',
      badge: 'bg-slate-200/70 dark:bg-slate-800 text-slate-500 dark:text-slate-400',
      bar: 'bg-slate-300 dark:bg-slate-700',
      percent: 0,
    }
  }
  const percent = Math.max(0, Math.min(100, Math.round(val)))
  if (val >= 75) {
    return {
      card: 'border-emerald-200/75 dark:border-emerald-900/50 bg-gradient-to-br from-emerald-50/45 via-white to-white dark:from-emerald-950/20 dark:via-slate-900 dark:to-slate-900',
      badge: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
      bar: 'bg-emerald-500',
      percent,
    }
  }
  if (val >= 50) {
    return {
      card: 'border-indigo-200/75 dark:border-indigo-900/50 bg-gradient-to-br from-indigo-50/45 via-white to-white dark:from-indigo-950/20 dark:via-slate-900 dark:to-slate-900',
      badge: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300',
      bar: 'bg-indigo-500',
      percent,
    }
  }
  if (val >= 25) {
    return {
      card: 'border-amber-200/80 dark:border-amber-900/50 bg-gradient-to-br from-amber-50/45 via-white to-white dark:from-amber-950/20 dark:via-slate-900 dark:to-slate-900',
      badge: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
      bar: 'bg-amber-500',
      percent,
    }
  }
  return {
    card: 'border-rose-200/80 dark:border-rose-900/50 bg-gradient-to-br from-rose-50/45 via-white to-white dark:from-rose-950/20 dark:via-slate-900 dark:to-slate-900',
    badge: 'bg-rose-500/15 text-rose-700 dark:text-rose-300',
    bar: 'bg-rose-500',
    percent,
  }
}

export function AiCriteriaEvaluationCard({
  isVi,
  scoreLabel,
  generalFeedback,
  criteria,
  criteriaFeedback,
}: AiCriteriaEvaluationCardProps) {
  const entries = criteria ? Object.entries(criteria) : []

  return (
    <section className="rounded-2xl border border-slate-200/85 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-5 shadow-2xs">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800/80 pb-3.5">
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200/70 dark:border-indigo-800/60 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
            <Sparkles className="w-4 h-4" />
          </span>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-tight">
              {isVi ? 'Đánh giá từ AI hệ thống' : 'System AI Evaluation'}
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              {isVi
                ? 'Phân tích chi tiết theo từng tiêu chí chấm điểm và dẫn chứng trích xuất'
                : 'Detailed breakdown across scoring criteria and extracted evidence'}
            </p>
          </div>
        </div>

        <div className="inline-flex items-center gap-2 rounded-full bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200/80 dark:border-indigo-800/70 px-3 py-1">
          <span className="text-[11px] font-medium text-indigo-700/80 dark:text-indigo-300/80">
            {isVi ? 'Điểm AI gốc:' : 'Original AI:'}
          </span>
          <span className="font-mono font-black text-xs text-indigo-700 dark:text-indigo-300">
            {scoreLabel}
          </span>
        </div>
      </div>

      {generalFeedback && (
        <div className="rounded-2xl border border-indigo-100 dark:border-indigo-900/50 bg-indigo-50/40 dark:bg-indigo-950/20 p-4 space-y-1.5">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
            <Quote className="w-3.5 h-3.5" />
            <span>{isVi ? 'Nhận xét tổng quan từ AI' : 'Overall AI Feedback'}</span>
          </div>
          <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-wrap">
            {generalFeedback}
          </p>
        </div>
      )}

      {entries.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {isVi ? 'Điểm theo từng tiêu chí đánh giá' : 'Scores by evaluation criteria'}
            </span>
            <span className="text-[11px] font-medium text-slate-400">
              {entries.length} {isVi ? 'tiêu chí' : 'criteria'}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {entries.map(([criterionKey, val]) => {
              const fb = criteriaFeedback?.[criterionKey]
              const tone = getScoreTone(val)
              const label = getCriterionLabel(criterionKey, isVi)

              return (
                <div
                  key={criterionKey}
                  className={`p-4 rounded-2xl border transition-all space-y-2.5 ${tone.card}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-slate-900 dark:text-slate-100 truncate">
                        {label}
                      </p>
                      <p className="text-[10px] font-mono uppercase tracking-wider text-slate-400 mt-0.5 truncate">
                        {criterionKey}
                      </p>
                    </div>
                    <span
                      className={`font-mono font-black text-xs px-2.5 py-0.5 rounded-full shrink-0 ${tone.badge}`}
                    >
                      {val === null ? 'N/A' : `${val}/100`}
                    </span>
                  </div>

                  <div className="h-1.5 w-full rounded-full bg-slate-200/70 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${tone.bar}`}
                      style={{ width: `${tone.percent}%` }}
                    />
                  </div>

                  {fb?.comment && (
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {fb.comment}
                    </p>
                  )}

                  {Array.isArray(fb?.evidence) && fb.evidence.length > 0 && (
                    <div className="space-y-1.5 pt-0.5">
                      {fb.evidence.map((ev, evIdx) => (
                        <blockquote
                          key={evIdx}
                          className="pl-2.5 pr-2 py-1 rounded-r-lg border-l-2 border-indigo-400/80 bg-white/75 dark:bg-slate-900/50 text-[11px] text-slate-600 dark:text-slate-300 italic"
                        >
                          {ev}
                        </blockquote>
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}
    </section>
  )
}

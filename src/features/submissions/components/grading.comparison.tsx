// Thẻ hiển thị độ chênh lệch giữa điểm AI gốc và điểm giáo viên theo ngưỡng cho phép.
import { AlertTriangle, CheckCircle2, Scale, ShieldAlert } from 'lucide-react'
import {
  evaluateDiscrepancy,
  gradingComparison,
} from '@/features/submissions/helpers/grading.comparison'
import { tUi, useUiLanguage } from '@/i18n/ui.text'

export function GradingComparison({
  aiScore,
  teacherScore,
  gradingStandard,
  aiRawScore,
  teacherRawScore,
  maxScore,
  recheckedByTeacher,
  recheckNote,
}: {
  aiScore: unknown
  teacherScore: unknown
  gradingStandard?: string
  aiRawScore?: unknown
  teacherRawScore?: unknown
  maxScore?: unknown
  recheckedByTeacher?: boolean
  recheckNote?: string | null
}) {
  useUiLanguage()
  const comparison = gradingComparison(aiScore, teacherScore)
  const discrepancy = evaluateDiscrepancy({
    aiScore,
    teacherScore,
    aiRawScore,
    teacherRawScore,
    maxScore,
    gradingStandard,
  })
  const delta = comparison.delta_points
  const isLarge = discrepancy.is_large
  const isModerate = !isLarge && (
    discrepancy.unit === 'TOEIC_RAW'
      ? discrepancy.raw_delta !== null && Math.abs(discrepancy.raw_delta) > 0
      : comparison.status === 'REVIEW_REQUIRED'
  )
  const withinTolerance = !isLarge && !isModerate && delta !== null
  const isToeicRaw = discrepancy.unit === 'TOEIC_RAW' && discrepancy.raw_delta !== null
  const displayAi = isToeicRaw ? `${discrepancy.ai_raw_score}/${discrepancy.max_score}` : String(aiScore)
  const displayTeacher = isToeicRaw ? `${discrepancy.teacher_raw_score}/${discrepancy.max_score}` : String(teacherScore)
  const displayDelta = isToeicRaw
    ? tUi('{{v0}}{{v1}} bậc', { v0: discrepancy.raw_delta! > 0 ? '+' : '', v1: discrepancy.raw_delta })
    : `${delta! > 0 ? '+' : ''}${delta}`

  return (
    <section
      aria-label={tUi('Đối chiếu điểm AI và giáo viên')}
      aria-live="polite"
      className={`rounded-2xl border p-4 shadow-2xs space-y-3 ${
        isLarge
          ? 'border-rose-300/90 bg-gradient-to-br from-rose-50/80 via-white to-white dark:border-rose-800/70 dark:from-rose-950/35 dark:via-slate-900 dark:to-slate-900'
          : isModerate
            ? 'border-amber-300/90 bg-gradient-to-br from-amber-50/80 via-white to-white dark:border-amber-800/70 dark:from-amber-950/35 dark:via-slate-900 dark:to-slate-900'
            : 'border-slate-200/85 bg-white dark:border-slate-800 dark:bg-slate-900'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
              isLarge
                ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                : isModerate
                  ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                  : 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400'
            }`}
          >
            <Scale className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
              {tUi('Đối chiếu AI · Giáo viên')}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {isToeicRaw ? `Thang TOEIC (0–${discrepancy.max_score})` : tUi('Thang 100 điểm')}
            </p>
          </div>
        </div>

        {delta !== null && (
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 ${
              isLarge
                ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/25'
                : isModerate
                  ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/25'
                  : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20'
            }`}
          >
            {isLarge || isModerate ? (
              <AlertTriangle className="w-3 h-3" />
            ) : (
              <CheckCircle2 className="w-3 h-3" />
            )}
            <span>
              {isLarge
                ? recheckedByTeacher
                  ? tUi('Lệch lớn · Đã rà soát')
                  : isToeicRaw
                    ? tUi('Vượt ±{{v0}} bậc', { v0: discrepancy.threshold_points })
                    : tUi('Vượt ±{{v0}}', { v0: discrepancy.threshold_points })
                : isModerate
                  ? tUi('Chênh lệch vừa phải')
                  : isToeicRaw
                    ? tUi('Thống nhất')
                    : tUi('Đạt ngưỡng ±{{v0}}', { v0: comparison.threshold_points })}
            </span>
          </span>
        )}
      </div>

      {delta === null ? (
        <p className="text-xs text-slate-500 dark:text-slate-400 rounded-xl bg-slate-50 dark:bg-slate-800/50 px-3 py-2.5">
          {comparison.ai_score !== null
            ? tUi('Chưa đủ phiếu chấm để đối chiếu với điểm AI gốc.')
            : tUi('Chưa có điểm AI hợp lệ để đối chiếu.')}
        </p>
      ) : (
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60 px-2 py-2">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
              {tUi('AI gốc')}
            </p>
            <p className="text-sm font-black tabular-nums text-indigo-600 dark:text-indigo-400 mt-0.5">
              {displayAi}
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60 px-2 py-2">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
              {tUi('Giáo viên')}
            </p>
            <p className="text-sm font-black tabular-nums text-emerald-600 dark:text-emerald-400 mt-0.5">
              {displayTeacher}
            </p>
          </div>
          <div
            className={`rounded-xl border px-2 py-2 ${
              isLarge
                ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800/70'
                : isModerate
                  ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800/70'
                  : 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200/70 dark:border-emerald-900/50'
            }`}
          >
            <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
              {tUi('Chênh lệch')}
            </p>
            <p
              className={`text-sm font-black tabular-nums mt-0.5 ${
                isLarge
                  ? 'text-rose-700 dark:text-rose-300'
                  : isModerate
                    ? 'text-amber-700 dark:text-amber-300'
                    : withinTolerance
                      ? 'text-emerald-700 dark:text-emerald-300'
                      : 'text-slate-800 dark:text-slate-100'
              }`}
            >
              {displayDelta}
            </p>
          </div>
        </div>
      )}

      <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
        {tUi('Điểm AI gốc được giữ nguyên; hệ thống chỉ lưu đối chiếu theo từng lần giáo viên duyệt.')}
      </p>

      {isLarge && (
        <div className="text-[11px] font-medium leading-relaxed text-rose-800 dark:text-rose-200 rounded-xl bg-rose-100/70 dark:bg-rose-950/50 px-3 py-2 space-y-1">
          <p className="flex items-center gap-1.5 font-semibold">
            <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
            <span>
              {recheckedByTeacher
                ? tUi('Giáo viên đã rà soát lại bài gốc và xác nhận kết quả chấm này.')
                : tUi('Chênh lệch lớn chưa phải kết luận AI chấm sai. Cần đối chiếu rubric và bằng chứng trong bài gốc.')}
            </span>
          </p>
          {recheckNote && (
            <p className="font-normal text-slate-700 dark:text-slate-200">
              <strong>{tUi('Lý do rà soát:')}</strong> {recheckNote}
            </p>
          )}
        </div>
      )}
      {!isLarge && isModerate && (
        <p className="text-[11px] font-medium leading-relaxed text-amber-800 dark:text-amber-200 rounded-xl bg-amber-100/70 dark:bg-amber-950/50 px-3 py-2">
          {tUi('Chênh lệch mức vừa phải. Cần đối chiếu rubric và bằng chứng trong bài gốc khi xem lại.')}
        </p>
      )}
    </section>
  )
}

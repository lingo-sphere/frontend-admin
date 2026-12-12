// Thẻ hiển thị độ chênh lệch giữa điểm AI gốc và điểm giáo viên theo ngưỡng cho phép.
import { AlertTriangle, CheckCircle2, Scale } from 'lucide-react'
import { gradingComparison } from '@/features/submissions/helpers/grading.comparison'

export function GradingComparison({
  aiScore,
  teacherScore,
}: {
  aiScore: unknown
  teacherScore: unknown
}) {
  const comparison = gradingComparison(aiScore, teacherScore)
  const delta = comparison.delta_points
  const flagged = comparison.status === 'REVIEW_REQUIRED'
  const withinTolerance = comparison.status === 'WITHIN_TOLERANCE'

  return (
    <section
      aria-label="Đối chiếu điểm AI và giáo viên"
      aria-live="polite"
      className={`rounded-2xl border p-4 shadow-2xs space-y-3 ${
        flagged
          ? 'border-amber-300/90 bg-gradient-to-br from-amber-50/80 via-white to-white dark:border-amber-800/70 dark:from-amber-950/35 dark:via-slate-900 dark:to-slate-900'
          : 'border-slate-200/85 bg-white dark:border-slate-800 dark:bg-slate-900'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
              flagged
                ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                : 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400'
            }`}
          >
            <Scale className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
              Đối chiếu AI · Giáo viên
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Thang 100 điểm</p>
          </div>
        </div>

        {delta !== null && (
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 ${
              flagged
                ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/25'
                : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20'
            }`}
          >
            {flagged ? (
              <AlertTriangle className="w-3 h-3" />
            ) : (
              <CheckCircle2 className="w-3 h-3" />
            )}
            <span>
              {flagged
                ? `Vượt ±${comparison.threshold_points}`
                : `Đạt ngưỡng ±${comparison.threshold_points}`}
            </span>
          </span>
        )}
      </div>

      {delta === null ? (
        <p className="text-xs text-slate-500 dark:text-slate-400 rounded-xl bg-slate-50 dark:bg-slate-800/50 px-3 py-2.5">
          {comparison.ai_score !== null
            ? 'Chưa đủ phiếu chấm để đối chiếu với điểm AI gốc.'
            : 'Chưa có điểm AI hợp lệ để đối chiếu.'}
        </p>
      ) : (
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60 px-2 py-2">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
              AI gốc
            </p>
            <p className="text-sm font-black tabular-nums text-indigo-600 dark:text-indigo-400 mt-0.5">
              {String(aiScore)}
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60 px-2 py-2">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
              Giáo viên
            </p>
            <p className="text-sm font-black tabular-nums text-emerald-600 dark:text-emerald-400 mt-0.5">
              {String(teacherScore)}
            </p>
          </div>
          <div
            className={`rounded-xl border px-2 py-2 ${
              flagged
                ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800/70'
                : 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200/70 dark:border-emerald-900/50'
            }`}
          >
            <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
              Chênh lệch
            </p>
            <p
              className={`text-sm font-black tabular-nums mt-0.5 ${
                flagged
                  ? 'text-amber-700 dark:text-amber-300'
                  : withinTolerance
                    ? 'text-emerald-700 dark:text-emerald-300'
                    : 'text-slate-800 dark:text-slate-100'
              }`}
            >
              {delta > 0 ? '+' : ''}
              {delta}
            </p>
          </div>
        </div>
      )}

      <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
        Điểm AI gốc được giữ nguyên; hệ thống chỉ lưu đối chiếu theo từng lần giáo viên duyệt.
      </p>

      {flagged && (
        <p className="text-[11px] font-medium leading-relaxed text-amber-800 dark:text-amber-200 rounded-xl bg-amber-100/70 dark:bg-amber-950/50 px-3 py-2">
          Cảnh báo chênh lệch chưa phải kết luận AI chấm sai. Cần đối chiếu rubric và bằng chứng
          trong bài gốc.
        </p>
      )}
    </section>
  )
}

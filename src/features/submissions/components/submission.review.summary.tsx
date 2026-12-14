// Thẻ tóm tắt trạng thái yêu cầu phúc khảo và thao tác nhận chấm cho giáo viên/quản trị viên.
import type { ReactNode } from 'react'
import { Clock, Flag } from 'lucide-react'
import { tUi, useUiLanguage } from '@/i18n/ui.text'

export function SubmissionReviewSummary({
  title,
  requestedAt,
  status,
  reason,
  actions,
}: {
  title?: string
  requestedAt?: string
  status: ReactNode
  reason?: string
  actions?: ReactNode
}) {
  useUiLanguage()
  return (
    <section
      aria-label={title || tUi('Trạng thái chấm bài')}
      className="rounded-2xl border border-amber-200/80 dark:border-amber-900/60 bg-gradient-to-br from-amber-50/70 via-white to-white dark:from-amber-950/30 dark:via-slate-900 dark:to-slate-900 p-4 shadow-2xs"
    >
      <div className="flex flex-col gap-3">
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <Flag className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h2 className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                {title || tUi('Trạng thái phúc khảo')}
              </h2>
              {requestedAt && (
                <p className="inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                  <Clock className="w-3 h-3" />
                  <span>{requestedAt}</span>
                </p>
              )}
            </div>
          </div>
          {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
        </div>

        <div
          role="status"
          className="text-xs font-medium text-amber-800 dark:text-amber-200/90 leading-relaxed"
        >
          {status}
        </div>

        {reason && (
          <div className="rounded-xl border border-amber-200/70 dark:border-amber-900/50 bg-white/80 dark:bg-slate-900/60 px-3 py-2.5">
            <p className="text-xs leading-relaxed text-slate-800 dark:text-slate-200 whitespace-pre-wrap break-words">
              {reason}
            </p>
          </div>
        )}
      </div>
    </section>
  )
}

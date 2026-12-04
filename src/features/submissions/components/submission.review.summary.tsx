import type { ReactNode } from 'react'

export function SubmissionReviewSummary({ title, requestedAt, status, reason, actions }: {
  title?: string
  requestedAt?: string
  status: ReactNode
  reason?: string
  actions?: ReactNode
}) {
  return (
    <section aria-label={title || 'Trạng thái chấm bài'} className="rounded-xl border border-indigo-200 dark:border-indigo-800 p-4 text-sm">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1 space-y-2">
          {(title || requestedAt) && <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
            {title && <h2 className="font-semibold text-slate-900 dark:text-slate-100">{title}</h2>}
            {requestedAt && <span className="text-xs text-slate-500 dark:text-slate-400">{requestedAt}</span>}
          </div>}
          <div role="status" className="break-words text-slate-600 dark:text-slate-400">{status}</div>
          {reason && <p className="whitespace-pre-wrap break-words leading-relaxed text-slate-900 dark:text-slate-100">{reason}</p>}
        </div>
        {actions && <div className="flex shrink-0 flex-wrap gap-2 self-start">{actions}</div>}
      </div>
    </section>
  )
}

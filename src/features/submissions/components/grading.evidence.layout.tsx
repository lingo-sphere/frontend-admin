// Bố cục thẻ dữ liệu gốc và thông báo trong không gian chấm bài độc lập.
import type { ReactNode } from 'react'
import { AlertTriangle, type LucideIcon } from 'lucide-react'

export function GradingEvidenceSection({
  icon: Icon,
  title,
  description,
  accent = 'indigo',
  children,
}: {
  icon: LucideIcon
  title: string
  description: string
  accent?: 'indigo' | 'teal'
  children: ReactNode
}) {
  return (
    <section className="min-w-0 overflow-hidden rounded-2xl border border-slate-200/80 bg-white text-slate-700 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
      <div className="flex items-start gap-3 border-b border-slate-100 px-5 py-5 dark:border-slate-800 sm:px-6">
        <span
          className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${
            accent === 'teal'
              ? 'bg-teal-50 text-teal-600 dark:bg-teal-950/60 dark:text-teal-400'
              : 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400'
          }`}
        >
          <Icon aria-hidden="true" className="size-5" />
        </span>
        <div className="min-w-0">
          <h3 className="font-semibold text-slate-900 dark:text-slate-100">{title}</h3>
          <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">{description}</p>
        </div>
      </div>
      <div className="space-y-4 p-5 sm:p-6">{children}</div>
    </section>
  )
}

export function GradingEvidenceNotice({ children }: { children: ReactNode }) {
  return (
    <div
      role="status"
      className="flex items-start gap-3 rounded-xl border border-amber-200/80 bg-amber-50/70 px-4 py-3 text-sm leading-6 text-amber-900 dark:border-amber-900/80 dark:bg-amber-950/30 dark:text-amber-200"
    >
      <AlertTriangle
        aria-hidden="true"
        className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400"
      />
      <div className="min-w-0 break-words">{children}</div>
    </div>
  )
}

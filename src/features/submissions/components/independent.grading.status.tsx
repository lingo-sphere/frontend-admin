// Nhãn trạng thái của phiên chấm điểm độc lập.
import { CheckCircle2, Clock3, CircleDashed } from 'lucide-react'
import { tUi, useUiLanguage } from '@/i18n/ui.text'

export function IndependentGradingStatus({ status }: { status?: string; count?: number }) {
  useUiLanguage()
  const label =
    status === 'FINALIZED' ? tUi('Đã chốt điểm') : status === 'IN_PROGRESS' ? tUi('Đang chấm') : tUi('Chưa chấm')
  const Icon =
    status === 'FINALIZED' ? CheckCircle2 : status === 'IN_PROGRESS' ? Clock3 : CircleDashed
  const color =
    status === 'FINALIZED'
      ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
      : status === 'IN_PROGRESS'
      ? 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-300'
      : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${color}`}
    >
      <Icon aria-hidden="true" className="size-3.5" />
      {label}
    </span>
  )
}

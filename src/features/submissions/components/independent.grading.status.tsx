export function IndependentGradingStatus({ status }: { status?: string; count?: number }) {
  const label = status === 'FINALIZED' ? 'Đã chốt điểm' : status === 'IN_PROGRESS' ? 'Đang chấm' : 'Chưa chấm'
  return <span className="inline-flex rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">{label}</span>
}

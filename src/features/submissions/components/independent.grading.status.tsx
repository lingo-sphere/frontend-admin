export function IndependentGradingStatus({ status, count = 0 }: { status?: string; count?: number }) {
  const label = status === 'FINALIZED' ? 'Đã chốt & Khóa' : status === 'ADJUDICATION_REQUIRED' ? 'Cần trọng tài GV3 (2/3)'
    : status === 'IN_PROGRESS' ? 'Đang chờ GV2 (1/2)' : `Chưa chấm (${count}/2)`
  return <span className="inline-flex rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">{label}</span>
}

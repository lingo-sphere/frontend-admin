// Nhãn hiển thị giáo viên đang giữ suất chấm bài (lease còn hiệu lực).
import type { GradingClaim } from '../helpers/grading.claim'
import { tUi, useUiLanguage } from '@/i18n/ui.text'

export function GradingClaimBadge({ claims }: { claims?: GradingClaim[] }) {
  useUiLanguage()
  const active = (claims || []).filter(c => Date.parse(c.lease_until) > Date.now())
  if (!active.length) return null
  const names = [...new Set(active.map(c => `${c.reviewer_name}${c.is_mine ? tUi(' (bạn)') : ''}`))]
  return (
    <span className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-indigo-200 bg-white px-2.5 py-1 text-xs font-medium text-indigo-700 dark:border-indigo-800 dark:bg-slate-900 dark:text-indigo-300">
      <span className="relative flex size-2 shrink-0">
        <span className="absolute inline-flex size-full animate-ping rounded-full bg-indigo-400 opacity-60" />
        <span className="relative inline-flex size-2 rounded-full bg-indigo-500" />
      </span>
      <span className="truncate">{tUi('Đang chấm:')} {names.join(', ')}</span>
    </span>
  )
}

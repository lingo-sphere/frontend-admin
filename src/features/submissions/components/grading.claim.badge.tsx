import type { GradingClaim } from '../helpers/grading.claim'

export function GradingClaimBadge({ claims }: { claims?: GradingClaim[] }) {
  const active = (claims || []).filter(c => Date.parse(c.lease_until) > Date.now())
  if (!active.length) return null
  const names = [...new Set(active.map(c => `${c.reviewer_name}${c.is_mine ? ' (bạn)' : ''}`))]
  return <div className="space-y-1 text-xs leading-5">
    <p className="font-medium text-indigo-700 dark:text-indigo-300">Đang chấm: {names.join(', ')}</p>
    {active.some(c => !c.is_mine) && !active.some(c => c.is_mine) && <p className="text-slate-500">Bạn chỉ được xem</p>}
  </div>
}

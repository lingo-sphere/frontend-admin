import { GradingClaimBadge } from './grading.claim.badge'
import type { GradingClaim } from '../helpers/grading.claim'
import { useQuery } from '@tanstack/react-query'
import { Button } from 'antd'
import { RotateCcw } from 'lucide-react'
import { api } from '@/services/api.client'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { IndependentGradingStatus } from './independent.grading.status'

interface Comparison {
  grading_claims?: GradingClaim[]
  read_only?: boolean
  grading_status: string
  ai_score: number | null
  ai_outcome?: string
  delivery_status?: string
  official_score?: number | null
  section?: string
  container_only?: boolean
  children?: Array<{ id: string; skill: string }>
  ratings: Array<{
    reviewer_id: string
    reviewer_name?: string | null
    label?: string
    score: number
    outcome?: string
    feedback: string
  }>
  consensus: {
    score?: number
    final_score?: number
    outcome?: string
    method?: string
    feedback?: string
  } | null
}

function outcomeLabel(outcome?: string | null): string {
  switch (outcome) {
    case 'ON_TASK':
    case 'VALID':
    case 'PASS':
      return 'Đáp ứng yêu cầu đề'
    case 'PARTIAL':
      return 'Đáp ứng một phần'
    case 'OFF_TOPIC':
      return 'Lạc đề'
    case 'UNGRADABLE':
      return 'Không thể chấm'
    default:
      return ''
  }
}

export function IndependentGradingComparison({ endpoint }: { endpoint: string }) {
  const reviewer = useAuthStore(s => s.user?.user_id || s.profile?.user_id)
  const query = useQuery({ queryKey: ['independent-comparison', endpoint, reviewer],
    queryFn: () => api.post<Comparison>(`${endpoint}/comparison`, {}), retry: false, refetchInterval: 15000 })
  if (query.isPending) return <p role="status" className="text-sm">Đang tải đối chiếu…</p>
  if (query.isError) return <p role="alert" className="text-sm text-rose-700">{query.error.message}</p>
  const data = query.data as Partial<Comparison> | null | undefined
  if (!data || typeof data !== 'object') {
    return <p role="alert" className="text-sm text-rose-700">Không nhận được dữ liệu đối chiếu từ máy chủ.</p>
  }
  const ratings = Array.isArray(data.ratings) ? data.ratings : []
  const approvedAi = data.consensus?.method === 'ADMIN_APPROVED_AI'
  const consensusScore = data.consensus?.score ?? data.consensus?.final_score ?? data.official_score ?? null
  const teacherScore = ratings[0]?.score ?? consensusScore
  const teacherName = ratings[0]?.reviewer_name || ratings[0]?.label || 'Giáo viên'
  const teacherFeedback = ratings.map((r) => r.feedback?.trim()).find(Boolean) || data.consensus?.feedback?.trim() || ''
  const aiOutcomeText = outcomeLabel(data.ai_outcome)
  const finalOutcomeText = outcomeLabel(data.consensus?.outcome ?? ratings[0]?.outcome)
  if (data.container_only) return <div className="space-y-4">{data.children?.map(s => <section key={s.id} className="space-y-2"><h2 className="font-semibold">Đối chiếu {s.skill}</h2><IndependentGradingComparison endpoint={`/progress/teacher/independent/submissions/${s.id}`} /></section>)}</div>
  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <Button size="small" shape="round" icon={<RotateCcw size={13} />} loading={query.isFetching} onClick={() => void query.refetch()}>
          Làm mới
        </Button>
      </div>
      <section className="space-y-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">Đối chiếu kết quả chấm</h2>
          <IndependentGradingStatus status={data.grading_status} count={ratings.length || (consensusScore != null ? 1 : 0)} />
        </div>
        {data.grading_status !== 'FINALIZED' && <GradingClaimBadge claims={data.grading_claims} />}
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200/70 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/50">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Điểm AI đánh giá</p>
            <p className="mt-1.5 text-xl font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
              {data.ai_score == null ? '—' : `${data.ai_score}/100`}
            </p>
            {aiOutcomeText && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{aiOutcomeText}</p>}
          </div>
          <div className="rounded-xl border border-slate-200/70 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/50">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Giáo viên chấm</p>
            {teacherScore != null ? (
              <>
                <p className="mt-1.5 text-xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                  {teacherScore}/100
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{teacherName}</p>
              </>
            ) : (
              <p className="mt-2 text-sm text-slate-500">Chưa chấm</p>
            )}
          </div>
          <div className="rounded-xl border border-emerald-200/70 bg-emerald-50/60 p-4 dark:border-emerald-900/50 dark:bg-emerald-950/20">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {approvedAi ? 'Điểm chính thức (theo AI)' : data.section === 'OBJECTIVE' ? 'Điểm trắc nghiệm' : 'Điểm chốt chính thức'}
            </p>
            <p className="mt-1.5 text-xl font-bold tabular-nums text-slate-900 dark:text-white">
              {consensusScore == null ? 'Chưa chốt' : `${consensusScore}/100`}
            </p>
            {finalOutcomeText && <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-300">{finalOutcomeText}</p>}
          </div>
        </div>
        {data.grading_status === 'FINALIZED' && teacherFeedback && (
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-800/40">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Nhận xét của giáo viên
            </p>
            <p className="mt-1.5 whitespace-pre-wrap text-sm leading-6 text-slate-700 dark:text-slate-200">
              {teacherFeedback}
            </p>
          </div>
        )}
      </section>
    </div>
  )
}

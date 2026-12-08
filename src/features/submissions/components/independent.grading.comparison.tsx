import { GradingClaimBadge } from './grading.claim.badge'
import type { GradingClaim } from '../helpers/grading.claim'
import { useQuery } from '@tanstack/react-query'
import { Button } from 'antd'
import { RotateCcw } from 'lucide-react'
import { api } from '@/services/api.client'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { IndependentGradingStatus } from './independent.grading.status'

interface Comparison { grading_claims?: GradingClaim[]; read_only?: boolean; grading_status: string; ai_score: number | null; ai_outcome?: string; delivery_status?: string
  official_score?: number | null; section?: string
  container_only?: boolean; children?: Array<{ id: string; skill: string }>
  ratings: Array<{ reviewer_id: string; label?: string; score: number; outcome: string; feedback: string }>
  consensus: { score: number; outcome: string; method: string } | null }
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
  if (data.container_only) return <div className="space-y-4">{data.children?.map(s => <section key={s.id} className="space-y-2"><h2 className="font-semibold">Đối chiếu {s.skill}</h2><IndependentGradingComparison endpoint={`/progress/teacher/independent/submissions/${s.id}`} /></section>)}</div>
  return <div className="space-y-3">
    <div className="flex justify-end">
      <Button size="small" shape="round" icon={<RotateCcw size={13} />} loading={query.isFetching} onClick={() => void query.refetch()}>
        Làm mới
      </Button>
    </div>
    <section className="space-y-3 rounded-xl border border-indigo-200/80 dark:border-indigo-800/70 bg-white dark:bg-slate-900/40 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold">Đối chiếu AI · Giáo viên · Điểm chốt</h2><IndependentGradingStatus status={data.grading_status} count={ratings.length} /></div>
      <GradingClaimBadge claims={data.grading_claims} />
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800"><p className="text-xs text-slate-500">Điểm tự động gốc</p><p className="mt-1 font-semibold">{data.ai_score == null ? 'Không có' : `${data.ai_score}/100`}</p><p className="text-xs">{data.ai_outcome}</p></div>
        <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800"><p className="text-xs text-slate-500">Phiếu giáo viên</p>{!ratings.length && <p className="mt-1 text-sm text-slate-500">Chưa có phiếu đã nộp.</p>}{ratings.map((r) => <p key={r.reviewer_id} className="mt-1 text-sm">{r.label || 'Giáo viên'}: <strong>{r.score}/100</strong> · {r.outcome}</p>)}</div>
        <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800"><p className="text-xs text-slate-500">{approvedAi ? 'Điểm AI đã được duyệt' : data.section === 'OBJECTIVE' ? 'Điểm chốt phần trắc nghiệm' : 'Điểm giáo viên đã chốt'}</p><p className="mt-1 font-semibold">{data.consensus ? `${data.consensus.score}/100` : 'Chưa chốt'}</p>{data.consensus && <p className="text-xs">{data.consensus.outcome} · {data.delivery_status === 'APPLIED' ? 'Đã đồng bộ cho học viên' : 'Đang chờ đồng bộ cho học viên'}</p>}<p className="mt-2 text-xs text-slate-500">{data.section === 'OBJECTIVE' ? 'Điểm toàn bài học viên đang thấy' : 'Điểm học viên đang thấy'}: {data.official_score == null ? 'Chưa có' : `${data.official_score}/100`}</p></div>
      </div>
      {data.grading_status !== 'FINALIZED' && <p className="text-xs text-slate-500">Chưa có quyết định điểm của giáo viên.</p>}
      {data.grading_status === 'FINALIZED' && ratings.map((r) => <details key={r.reviewer_id} className="rounded-lg border border-slate-200 dark:border-slate-700 p-3 text-sm"><summary>Nhận xét {r.label || 'Giáo viên'}</summary><p className="mt-2 whitespace-pre-wrap">{r.feedback}</p></details>)}
    </section>
  </div>
}

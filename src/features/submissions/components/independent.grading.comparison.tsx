import { useQuery } from '@tanstack/react-query'
import { api } from '@/services/api.client'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { IndependentGradingStatus } from './independent.grading.status'

interface Comparison { grading_status: string; ai_score: number | null; ai_outcome?: string; delivery_status?: string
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
  const data = query.data
  if (data.container_only) return <div className="space-y-4">{data.children?.map(s => <section key={s.id} className="space-y-2"><h2 className="font-semibold">Đối chiếu {s.skill}</h2><IndependentGradingComparison endpoint={`/progress/teacher/independent/submissions/${s.id}`} /></section>)}</div>
  return <section className="space-y-3 rounded-xl border p-4">
    <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold">Đối chiếu AI · Giáo viên · Điểm chốt</h2><IndependentGradingStatus status={data.grading_status} count={data.ratings.length} /></div>
    <div className="grid gap-3 sm:grid-cols-3">
      <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800"><p className="text-xs text-slate-500">Điểm tự động gốc</p><p className="mt-1 font-semibold">{data.ai_score == null ? 'Không có' : `${data.ai_score}/100`}</p><p className="text-xs">{data.ai_outcome}</p></div>
      <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800"><p className="text-xs text-slate-500">Phiếu giáo viên</p>{data.ratings.map((r, i) => <p key={r.reviewer_id} className="mt-1 text-sm">{r.label || `GV${i + 1}`}: <strong>{r.score}/100</strong> · {r.outcome}</p>)}</div>
      <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800"><p className="text-xs text-slate-500">{data.section === 'OBJECTIVE' ? 'Điểm chốt phần trắc nghiệm' : 'Điểm chốt đồng thuận'}</p><p className="mt-1 font-semibold">{data.consensus ? `${data.consensus.score}/100` : 'Chưa chốt'}</p>{data.consensus && <p className="text-xs">{data.consensus.outcome} · {data.delivery_status === 'APPLIED' ? 'Đã đồng bộ cho học viên' : 'Đang chờ đồng bộ cho học viên'}</p>}<p className="mt-2 text-xs text-slate-500">{data.section === 'OBJECTIVE' ? 'Điểm toàn bài học viên đang thấy' : 'Điểm học viên đang thấy'}: {data.official_score == null ? 'Chưa có' : `${data.official_score}/100`}</p></div>
    </div>
    {data.grading_status !== 'FINALIZED' && <p className="text-xs text-slate-500">Chỉ hiển thị phiếu của chính bạn. Phiếu của người khác được giữ kín đến khi chốt bài.</p>}
    {data.grading_status === 'FINALIZED' && data.ratings.map((r, i) => <details key={r.reviewer_id} className="rounded-lg border p-3 text-sm"><summary>Nhận xét {r.label || `GV${i + 1}`}</summary><p className="mt-2 whitespace-pre-wrap">{r.feedback}</p></details>)}
  </section>
}

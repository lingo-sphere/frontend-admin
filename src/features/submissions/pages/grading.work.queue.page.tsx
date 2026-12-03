import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api } from '@/services/api.client'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { IndependentReviewDialog } from '../components/independent.review.dialog'
import { IndependentGradingStatus } from '../components/independent.grading.status'

interface WorkItem {
  id: string; source_key: string; skill: string; title: string; source_kind: 'PRACTICE' | 'COURSE_SKILL' | 'COURSE_SESSION'
  course_id?: string; since: string; has_appeal: boolean; grading_status: string; review_count: number; priority: number; priority_badge: string | null
}
const button = 'min-h-10 rounded-lg border border-slate-300 px-3 py-2 text-sm hover:bg-slate-100 disabled:opacity-50 dark:hover:bg-slate-800'
function endpoint(item: WorkItem) {
  return item.source_kind === 'PRACTICE' ? `/practice/admin/submissions/${item.skill}/${item.id}/independent`
    : item.source_kind === 'COURSE_SKILL' ? `/progress/teacher/independent/submissions/${item.id}`
      : `/progress/teacher/independent/courses/${item.course_id}/sessions/${item.id}`
}
export function GradingWorkQueuePage() {
  const userId = useAuthStore(s => s.user?.user_id || s.profile?.user_id)
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState<WorkItem>()
  const queue = useQuery({ queryKey: ['grading-work-queue', userId],
    enabled: Boolean(userId), refetchInterval: 15000,
    queryFn: async () => {
      const results = await Promise.allSettled([
        api.get<WorkItem[]>('/practice/admin/independent-queue'),
        api.get<WorkItem[]>('/progress/teacher/independent/queue'),
      ])
      return { items: results.flatMap(r => r.status === 'fulfilled' ? r.value : []), failed: results.filter(r => r.status === 'rejected').length }
    },
  })
  const items = useMemo(() => [...(queue.data?.items || [])].sort((a, b) => a.priority - b.priority ||
    (a.priority === 3 ? Number(b.has_appeal || b.source_kind !== 'PRACTICE') - Number(a.has_appeal || a.source_kind !== 'PRACTICE') : 0) ||
    (Date.parse(a.since) || 0) - (Date.parse(b.since) || 0) || a.source_key.localeCompare(b.source_key)), [queue.data])
  const pages = Math.max(1, Math.ceil(items.length / 20)), current = Math.min(page, pages)
  const rows = items.slice((current - 1) * 20, current * 20)
  return <div className="space-y-5">
    <header className="flex flex-wrap items-start justify-between gap-3"><div><h1 className="text-xl font-bold">Cần xử lý · Chấm độc lập</h1><p className="mt-1 max-w-3xl text-sm leading-6 text-slate-500">Ưu tiên bài cần trọng tài, bài cần kiểm tra và bài chờ đủ hai phiếu. Bài mới có khiếu nại hoặc thuộc kiểm tra khóa học xếp trước bài luyện tập. Bài bạn đã nộp phiếu và bài đã khóa được ẩn.</p></div><button type="button" className={button} disabled={queue.isFetching} onClick={() => void queue.refetch()}>Tải lại</button></header>
    {(queue.error || Boolean(queue.data?.failed)) && <p role="alert" className="rounded-xl border border-rose-200 p-3 text-sm text-rose-700">{queue.error?.message || `Chưa tải được ${queue.data?.failed} nguồn bài; danh sách hiện tại chưa đầy đủ.`}</p>}
    {queue.isPending ? <p role="status">Đang tải hàng đợi theo tài khoản của bạn…</p> : <>
      <p className="text-sm text-slate-500">{items.length} bài phù hợp · Điểm và nhận xét trước đó được giữ kín trong phiếu chấm.</p>
      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700"><table className="w-full text-left text-sm"><thead className="bg-slate-50 dark:bg-slate-900"><tr>{['Ưu tiên', 'Bài làm', 'Tiến độ', 'Thời điểm chờ', 'Xử lý'].map(h => <th key={h} scope="col" className="p-3 font-semibold">{h}</th>)}</tr></thead><tbody>
        {!rows.length && <tr><td colSpan={5} className="p-8 text-center text-slate-500">Không còn bài cần bạn chấm.</td></tr>}
        {rows.map(item => <tr key={item.source_key} className="border-t border-slate-100 align-top dark:border-slate-800">
          <td className="p-3"><span className="inline-block rounded-lg bg-slate-100 px-2 py-1 text-xs font-medium dark:bg-slate-800">{item.priority_badge || (item.priority === 0 ? 'Chờ trọng tài' : item.priority === 2 ? 'Hoàn tất cặp chấm' : item.has_appeal ? 'Có khiếu nại' : item.source_kind !== 'PRACTICE' ? 'Kiểm tra khóa học' : 'Bài mới')}</span></td>
          <td className="min-w-48 p-3"><p className="font-medium">{item.title}</p><p className="mt-1 text-xs text-slate-500">{item.skill} · Mã {item.id.slice(-8)}</p></td>
          <td className="p-3"><IndependentGradingStatus status={item.grading_status} count={item.review_count} /></td>
          <td className="whitespace-nowrap p-3 text-xs text-slate-500">{item.since ? new Date(item.since).toLocaleString('vi-VN') : '—'}</td>
          <td className="p-3"><button type="button" className={button} onClick={() => setSelected(item)}>{item.grading_status === 'ADJUDICATION_REQUIRED' ? 'Chấm trọng tài' : 'Mở phiếu chấm'}</button></td>
        </tr>)}
      </tbody></table></div>
      <nav aria-label="Phân trang hàng đợi" className="flex items-center justify-end gap-3"><button type="button" className={button} disabled={current <= 1} onClick={() => setPage(current - 1)}>Trước</button><span className="text-sm">{current}/{pages}</span><button type="button" className={button} disabled={current >= pages} onClick={() => setPage(current + 1)}>Sau</button></nav>
    </>}
    {selected && <IndependentReviewDialog key={selected.source_key} endpoint={endpoint(selected)} title={selected.title} onClose={() => { setSelected(undefined); void queue.refetch() }} />}
  </div>
}

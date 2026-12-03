import { useState, type ReactNode } from 'react'
import { Tabs } from 'antd'
import { api } from '@/services/api.client'
import { IndependentGradingPanel } from './independent.grading.panel'
import { useIsMutating, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { IndependentGradingComparison } from './independent.grading.comparison'

export function GradingWorkspace({ endpoint, children, title, onClose, back }: {
  endpoint: string; children: ReactNode | ((navigation: ReactNode) => ReactNode); title: string; onClose?: () => void; back?: ReactNode
}) {
  const [mode, setMode] = useState('independent')
  const [aiViewed, setAiViewed] = useState(false)
  const [switching, setSwitching] = useState(false)
  const [error, setError] = useState('')
  const reviewer = useAuthStore(s => s.user?.user_id || s.profile?.user_id)
  const client = useQueryClient()
  const isSaving = useIsMutating({ mutationKey: ['independent-submit'] }) > 0
  const access = useQuery<{ can_view_comparison: boolean }>({ queryKey: ['independent-assessment', endpoint, reviewer], enabled: false })
  const selectMode = async (next: string) => {
    if (next === mode || switching || isSaving) return
    if (next === 'ai') {
      setSwitching(true); setError('')
      try { await api.post(`${endpoint}/exposure`, {}); setAiViewed(true) }
      catch (e) { setError(e instanceof Error ? e.message : 'Không ghi nhận được lần mở kết quả AI.'); return }
      finally { setSwitching(false) }
    }
    setMode(next)
  }
  const navigation = <div aria-busy={switching}>
    <Tabs activeKey={mode} onChange={next => void selectMode(next)} items={[
      { key: 'independent', label: 'Giáo viên chấm độc lập', disabled: switching || isSaving, children: <span className="sr-only">Phiếu chấm từ bài gốc</span> },
      { key: 'ai', label: 'Đối chiếu AI & phúc khảo', disabled: switching || isSaving || !access.data?.can_view_comparison, children: <span className="sr-only">Kết quả AI và quyết định điểm chính thức</span> },
    ]} />
    {error && <p role="alert" className="mb-3 text-sm text-rose-700">{error}</p>}
    {!access.data?.can_view_comparison && <p className="mb-3 text-xs text-slate-500">Nộp phiếu độc lập trước khi mở đối chiếu. Điểm người chấm khác được giữ kín đến khi chốt bài.</p>}
  </div>
  return <>
    <div hidden={mode !== 'independent'} className="space-y-4">
      {(back || onClose) && <div className="flex flex-wrap items-center justify-between gap-3">{back}<h1 className="text-lg font-semibold">{title}</h1>{onClose && <button type="button" disabled={isSaving} onClick={() => {
        const data = client.getQueryData<{ lease_token?: string }>(['independent-assessment', endpoint, reviewer])
        void api.post(`${endpoint}/release`, { lease_token: data?.lease_token }).finally(onClose).catch(() => undefined)
      }} className="min-h-10 rounded-lg border px-3 text-sm">Đóng</button>}</div>}
      {mode === 'independent' && navigation}
      <IndependentGradingPanel endpoint={endpoint} aiViewed={aiViewed} />
    </div>
    {mode === 'ai' && <div className="space-y-4"><IndependentGradingComparison endpoint={endpoint} />{typeof children === 'function' ? children(navigation) : <>{navigation}{children}</>}</div>}
  </>
}

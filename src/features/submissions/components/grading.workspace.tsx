// Không gian chấm điểm độc lập và đối chiếu AI cho giáo viên và quản trị viên.
import { useState, type ReactNode } from 'react'
import { Tabs } from 'antd'
import { api } from '@/services/api.client'
import { useIsMutating, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { IndependentGradingPanel } from '@/features/submissions/components/independent.grading.panel'
import { IndependentGradingComparison } from '@/features/submissions/components/independent.grading.comparison'

export function GradingWorkspace({ endpoint, children, onClose, back, viewOnly = false }: {
  endpoint: string; children: ReactNode | ((navigation: ReactNode) => ReactNode); title?: string; viewOnly?: boolean; onClose?: () => void; back?: ReactNode
}) {
  const [mode, setMode] = useState('independent')
  const [aiViewed, setAiViewed] = useState(false)
  const [switching, setSwitching] = useState(false)
  const [error, setError] = useState('')
  const reviewer = useAuthStore(s => s.user?.user_id || s.profile?.user_id)
  const client = useQueryClient()
  const isSaving = useIsMutating({ mutationKey: ['independent-submit'] }) > 0
  const access = useQuery<{ can_view_comparison: boolean; read_only?: boolean }>({ queryKey: ['independent-assessment', endpoint, reviewer], enabled: false })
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
      { key: 'ai', label: 'Đối chiếu AI', disabled: switching || isSaving || !access.data?.can_view_comparison, children: <span className="sr-only">Kết quả AI và quyết định điểm chính thức</span> },
    ]} />
    {access.data?.read_only && <p role="status" className="mb-3 rounded-lg border border-indigo-200 p-3 text-sm text-indigo-800 dark:text-indigo-200">Chế độ chỉ xem. Bạn được xem bài làm và kết quả AI; không được nhập hoặc lưu đánh giá.</p>}
    {error && <p role="alert" className="mb-3 text-sm text-rose-700">{error}</p>}
    {!access.data?.can_view_comparison && <p className="mb-3 text-xs text-slate-500">Chấm và chốt điểm từ bài làm gốc trước khi mở đối chiếu AI. Mỗi bài chỉ cần một giáo viên.</p>}
  </div>
  return (
    <div className="space-y-4">
      {(back || onClose) && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {back}
          {onClose && (
            <button
              type="button"
              disabled={isSaving}
              onClick={() => {
                const data = client.getQueryData<{ lease_token?: string }>(['independent-assessment', endpoint, reviewer])
                void api.post(`${endpoint}/release`, { lease_token: data?.lease_token }).finally(onClose).catch(() => undefined)
              }}
              className="min-h-10 rounded-lg border border-slate-200 dark:border-slate-700 px-3 text-sm"
            >
              Đóng
            </button>
          )}
        </div>
      )}
      {navigation}
      <div hidden={mode !== 'independent'} className="space-y-4">
        <IndependentGradingPanel endpoint={endpoint} aiViewed={aiViewed} readOnly={viewOnly} />
      </div>
      {mode === 'ai' && (
        <div className="space-y-4">
          <IndependentGradingComparison endpoint={endpoint} />
          {typeof children === 'function' ? children(null) : children}
        </div>
      )}
    </div>
  )
}

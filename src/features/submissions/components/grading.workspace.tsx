// Không gian chấm điểm độc lập và đối chiếu AI cho giáo viên và quản trị viên.
import { useState, type ReactNode } from 'react'
import { Tabs } from 'antd'
import {
  ClipboardCheck,
  Eye,
  LockKeyhole,
  ShieldCheck,
  Sparkles,
  type LucideIcon,
} from 'lucide-react'
import { api } from '@/services/api.client'
import { useIsMutating, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { IndependentGradingPanel } from '@/features/submissions/components/independent.grading.panel'
import { IndependentGradingComparison } from '@/features/submissions/components/independent.grading.comparison'
import { tUi, useUiLanguage } from '@/i18n/ui.text'

export function GradingWorkspace({
  endpoint,
  children,
  onClose,
  back,
  title,
  viewTitle,
  icon: Icon = ClipboardCheck,
  viewOnly = false,
}: {
  endpoint: string
  children: ReactNode | ((navigation: ReactNode) => ReactNode)
  title?: string
  viewTitle?: string
  icon?: LucideIcon
  viewOnly?: boolean
  onClose?: () => void
  back?: ReactNode
}) {
  useUiLanguage()
  const [mode, setMode] = useState('independent')
  const [aiViewed, setAiViewed] = useState(false)
  const [switching, setSwitching] = useState(false)
  const [error, setError] = useState('')
  const reviewer = useAuthStore((s) => s.user?.user_id || s.profile?.user_id)
  const client = useQueryClient()
  const isSaving = useIsMutating({ mutationKey: ['independent-submit'] }) > 0
  const access = useQuery<{
    can_view_comparison: boolean
    read_only?: boolean
    grading_status?: string
  }>({
    queryKey: ['independent-assessment', endpoint, reviewer],
    enabled: false,
  })
  const isFinalized = access.data?.grading_status === 'FINALIZED'
  const isReadOnlyMode = Boolean(viewOnly || access.data?.read_only || isFinalized)
  const resolvedTitle = isReadOnlyMode ? viewTitle || title : title
  const selectMode = async (next: string) => {
    if (next === mode || switching || isSaving) return
    if (next === 'ai') {
      setSwitching(true)
      setError('')
      try {
        await api.post(`${endpoint}/exposure`, {})
        setAiViewed(true)
      } catch (e) {
        setError(e instanceof Error ? e.message : tUi('Không ghi nhận được lần mở kết quả AI.'))
        return
      } finally {
        setSwitching(false)
      }
    }
    setMode(next)
  }
  const navigation = (
    <div
      aria-busy={switching}
      className="rounded-2xl border border-slate-200/80 bg-white px-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:px-6"
    >
      <Tabs
        className="[&_.ant-tabs-nav]:mb-0 [&_.ant-tabs-nav::before]:border-none [&_.ant-tabs-tab]:py-4"
        activeKey={mode}
        onChange={(next) => void selectMode(next)}
        items={[
          {
            key: 'independent',
            label: (
              <span className="inline-flex items-center gap-2 font-medium">
                <ShieldCheck aria-hidden="true" size={16} />
                {isReadOnlyMode ? tUi('Bài làm & Phiếu giáo viên') : tUi('Giáo viên chấm độc lập')}
              </span>
            ),
            disabled: switching || isSaving,
            children: <span className="sr-only">{tUi('Phiếu chấm từ bài gốc')}</span>,
          },
          {
            key: 'ai',
            label: (
              <span className="inline-flex items-center gap-2 font-medium">
                <Sparkles aria-hidden="true" size={16} />
                {tUi('Đối chiếu AI')}
              </span>
            ),
            disabled: switching || isSaving || !access.data?.can_view_comparison,
            children: <span className="sr-only">{tUi('Kết quả AI và quyết định điểm chính thức')}</span>,
          },
        ]}
      />
      {isReadOnlyMode && !isFinalized && (
        <p
          role="status"
          className="mb-4 flex items-start gap-2 rounded-xl bg-slate-50 px-3 py-2.5 text-xs leading-5 text-slate-600 dark:bg-slate-800/70 dark:text-slate-300"
        >
          <Eye aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <span>
            <strong className="font-semibold">{tUi('Chế độ chỉ xem.')}</strong> {tUi('Bạn được xem bài làm và kết quả AI; không được nhập hoặc lưu đánh giá.')}
          </span>
        </p>
      )}
      {error && (
        <p
          role="alert"
          className="mb-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700 dark:bg-rose-950/30 dark:text-rose-300"
        >
          {error}
        </p>
      )}
      {!access.data?.can_view_comparison && (
        <p className="mb-4 flex items-start gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50 px-3 py-2.5 text-xs leading-5 text-slate-600 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-300">
          <span className="flex size-6 shrink-0 items-center justify-center rounded-lg bg-white text-slate-500 shadow-xs dark:bg-slate-900 dark:text-slate-400">
            <LockKeyhole aria-hidden="true" className="size-3.5" />
          </span>
          <span className="pt-0.5">
            Tab <strong className="font-semibold">{tUi('Đối chiếu AI')}</strong> {tUi('mở sau khi giáo viên chấm và chốt điểm từ bài làm gốc. Mỗi bài chỉ cần một giáo viên.')}
          </span>
        </p>
      )}
    </div>
  )
  return (
    <div className="min-w-0 w-full space-y-5 pb-6 text-slate-900 dark:text-slate-100">
      {(back || onClose) && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {back}
          {onClose && (
            <button
              type="button"
              disabled={isSaving}
              onClick={() => {
                const data = client.getQueryData<{ lease_token?: string }>([
                  'independent-assessment',
                  endpoint,
                  reviewer,
                ])
                void api
                  .post(`${endpoint}/release`, { lease_token: data?.lease_token })
                  .finally(onClose)
                  .catch(() => undefined)
              }}
              className="min-h-9 rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
            >
              {tUi('Đóng')}
            </button>
          )}
        </div>
      )}
      {resolvedTitle && (
        <div className="relative overflow-hidden rounded-2xl border border-indigo-100 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-12 -top-20 size-64 rounded-full bg-indigo-50/80 blur-2xl dark:bg-indigo-950/40"
          />
          <div className="relative flex items-center gap-4">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-lg shadow-indigo-600/20">
              <Icon aria-hidden="true" className="size-6" />
            </span>
            <div className="min-w-0">
              <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-indigo-600 dark:text-indigo-400">
                {tUi('Chấm điểm & Phúc khảo')}
              </p>
              <h1 className="text-lg font-bold leading-snug text-slate-900 dark:text-white sm:text-2xl">
                {resolvedTitle}
              </h1>
              <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">
                {isReadOnlyMode
                  ? tUi('Xem lại đề bài, bài làm gốc, phiếu đánh giá của giáo viên và đối chiếu kết quả AI.')
                  : tUi('Xem bài làm gốc, đánh giá theo tiêu chí và theo dõi kết quả chấm.')}
              </p>
            </div>
          </div>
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

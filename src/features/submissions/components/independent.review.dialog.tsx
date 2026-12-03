import { useEffect, useRef } from 'react'
import { GradingWorkspace } from './grading.workspace'
import { api } from '@/services/api.client'
import { useIsMutating, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/features/auth/store/auth.store'

export function IndependentReviewDialog({ endpoint, title, onClose }: { endpoint: string; title: string; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const client = useQueryClient()
  const reviewer = useAuthStore(s => s.user?.user_id || s.profile?.user_id)
  const isSaving = useIsMutating({ mutationKey: ['independent-submit'] }) > 0
  useEffect(() => { const previous = document.activeElement as HTMLElement | null; ref.current?.focus(); return () => previous?.focus() }, [])
  const close = () => {
    if (isSaving) return
    const data = client.getQueryData<{ lease_token?: string }>(['independent-assessment', endpoint, reviewer])
    void api.post(`${endpoint}/release`, { lease_token: data?.lease_token }).finally(onClose).catch(() => undefined)
  }
  return <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/35 p-3 sm:p-5">
    <div ref={ref} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} onKeyDown={e => {
      if (e.key === 'Escape') close()
      if (e.key !== 'Tab') return
      const controls = Array.from(ref.current?.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), textarea:not(:disabled), select:not(:disabled), [tabindex="0"]') || []).filter(el => el.getClientRects().length)
      const first = controls[0], last = controls[controls.length - 1]
      if (e.shiftKey && (document.activeElement === first || document.activeElement === ref.current)) { e.preventDefault(); last?.focus() }
      else if (!e.shiftKey && (document.activeElement === last || document.activeElement === ref.current)) { e.preventDefault(); first?.focus() }
    }} className="max-h-[92vh] w-full max-w-5xl overflow-y-auto rounded-2xl border bg-white p-4 sm:p-6 dark:bg-slate-900">
      <GradingWorkspace endpoint={endpoint} title={title} onClose={close}>{navigation => <div className="space-y-3">{navigation}<button type="button" onClick={close} className="min-h-10 rounded-lg border px-3 text-sm">Đóng phiếu</button></div>}</GradingWorkspace>
    </div>
  </div>
}

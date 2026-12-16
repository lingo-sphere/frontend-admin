import type { ReactNode } from 'react'
import { Button, Space } from 'antd'
import { ArrowLeft, type LucideIcon } from 'lucide-react'
import { usePracticeText } from '@/features/practice/hooks/use.practice.text'

interface PracticeEditorPageProps {
  title: ReactNode
  icon: LucideIcon
  dirty: boolean
  busy: boolean
  onBack: () => void
  actions: ReactNode
  children: ReactNode
}

export function PracticeEditorPage({ title, icon: Icon, dirty, busy, onBack, actions, children }: PracticeEditorPageProps) {
  const p = usePracticeText()
  return <div className="mx-auto w-full max-w-7xl space-y-5 pb-6">
    <div className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex min-w-0 items-center gap-3">
        <Button icon={<ArrowLeft size={16} />} disabled={busy} onClick={onBack}>{p('Quay lại')}</Button>
        <div className="min-w-0">
          <h1 className="m-0 flex items-center gap-2 text-lg font-semibold text-slate-900 dark:text-slate-100">
            <Icon size={20} className="shrink-0 text-indigo-600" />
            {title}
          </h1>
          {dirty && <span className="text-xs text-amber-700 dark:text-amber-400">{p('Có thay đổi chưa lưu')}</span>}
        </div>
      </div>
      <Space wrap>{actions}</Space>
    </div>
    <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
      {children}
    </div>
  </div>
}

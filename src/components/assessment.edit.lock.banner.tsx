// Banner hiển thị trạng thái khóa chỉnh sửa khi có học viên đang làm bài hoặc khi quản trị viên đang giữ quyền chỉnh sửa.

import { Lock, RefreshCw, ShieldCheck } from 'lucide-react'

interface AssessmentEditLockBannerProps {
  isVi: boolean
  isChecking: boolean
  hasLock: boolean
  isLockedOut: boolean
  blockMessage: string | null
  onRecheck: () => void
}

export function AssessmentEditLockBanner({
  isVi,
  isChecking,
  hasLock,
  isLockedOut,
  blockMessage,
  onRecheck,
}: AssessmentEditLockBannerProps) {
  if (isLockedOut) {
    return (
      <div
        role="alert"
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-rose-300/90 dark:border-rose-800/80 bg-rose-50/90 dark:bg-rose-950/40 px-4 py-3.5 text-rose-900 dark:text-rose-200 shadow-xs"
      >
        <div className="flex items-start gap-3 min-w-0">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-100 dark:bg-rose-900/60 text-rose-600 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
            <Lock className="w-4 h-4" />
          </div>
          <div className="space-y-0.5 min-w-0">
            <p className="text-sm font-bold text-rose-800 dark:text-rose-200">
              {isVi
                ? 'Không thể chỉnh sửa lúc này'
                : 'Editing is currently locked'}
            </p>
            <p className="text-xs leading-relaxed text-rose-700 dark:text-rose-300/90">
              {blockMessage ||
                (isVi
                  ? 'Đang có học viên làm bài kiểm tra này nên không được chỉnh sửa. Vui lòng chờ học viên hoàn thành.'
                  : 'Learners are currently taking this assessment. Editing is locked until they finish.')}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onRecheck}
          disabled={isChecking}
          className="inline-flex items-center justify-center gap-1.5 self-start sm:self-center shrink-0 rounded-xl border border-rose-300 dark:border-rose-700 bg-white dark:bg-rose-950/70 hover:bg-rose-100/70 dark:hover:bg-rose-900/60 px-3.5 py-2 text-xs font-bold text-rose-700 dark:text-rose-200 transition-colors cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isChecking ? 'animate-spin' : ''}`} />
          <span>{isVi ? 'Kiểm tra lại' : 'Recheck'}</span>
        </button>
      </div>
    )
  }

  if (hasLock) {
    return (
      <div
        role="status"
        className="flex items-center justify-between gap-3 rounded-2xl border border-indigo-200/80 dark:border-indigo-800/70 bg-indigo-50/70 dark:bg-indigo-950/35 px-4 py-2.5 text-indigo-900 dark:text-indigo-200"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-100 dark:bg-indigo-900/60 text-indigo-600 dark:text-indigo-300">
            <ShieldCheck className="w-4 h-4" />
          </span>
          <p className="text-xs font-medium leading-snug">
            {isVi
              ? 'Đang giữ khóa chỉnh sửa — Học viên sẽ tạm không thể bắt đầu làm bài thi này cho tới khi bạn lưu hoặc rời khỏi trang.'
              : 'Edit lock active — Learners are temporarily prevented from starting this exam until you save or leave this page.'}
          </p>
        </div>
        <span className="hidden sm:inline-flex items-center gap-1.5 shrink-0 rounded-full bg-emerald-100 dark:bg-emerald-950/70 border border-emerald-200 dark:border-emerald-800 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
          {isVi ? 'Đang bảo vệ' : 'Protected'}
        </span>
      </div>
    )
  }

  return null
}

// Modal chọn gỡ 1 trong 4 thông báo đang ghim để thay thế khi đạt giới hạn ghim tối đa.
import { useState, useEffect } from 'react'
import { Pin, X, CheckCircle2, Circle, Loader2, ArrowRight } from 'lucide-react'
import {
  MAX_PINNED_NOTIFICATIONS,
  type Notification,
} from '@/features/notifications/data/notifications.data'
import { formatTimeAgo } from '@/features/notifications/helpers/notification.helper'
import { ViewportOverlay } from '@/components/viewport.overlay'

interface NotificationPinReplaceModalProps {
  isOpen: boolean
  isVietnamese: boolean
  targetNotification: Notification | null
  pinnedNotifications: Notification[]
  onClose: () => void
  onConfirmReplace: (unpinNotificationId: string, targetNotificationId: string) => Promise<void>
}

export function NotificationPinReplaceModal({
  isOpen,
  isVietnamese,
  targetNotification,
  pinnedNotifications,
  onClose,
  onConfirmReplace,
}: NotificationPinReplaceModalProps) {
  const [selectedUnpinId, setSelectedUnpinId] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden'
      setSelectedUnpinId(null)
    } else {
      document.body.style.overflow = ''
      setSelectedUnpinId(null)
      setIsSubmitting(false)
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [isOpen])

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen && !isSubmitting) {
        onClose()
      }
    }
    window.addEventListener('keydown', handleEscape)
    return () => window.removeEventListener('keydown', handleEscape)
  }, [isOpen, isSubmitting, onClose])

  if (!isOpen || !targetNotification) return null

  const targetTitle = isVietnamese
    ? targetNotification.title_vi || targetNotification.title
    : targetNotification.title
  const targetContent = isVietnamese
    ? targetNotification.content_vi || targetNotification.content
    : targetNotification.content

  const handleConfirm = async () => {
    if (!selectedUnpinId || isSubmitting) return
    setIsSubmitting(true)
    try {
      await onConfirmReplace(selectedUnpinId, targetNotification.id)
      onClose()
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <ViewportOverlay
      className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-black/45 backdrop-blur-[2px] animate-in fade-in duration-150"
      onClick={() => {
        if (!isSubmitting) onClose()
      }}
    >
      <div
        className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-2xl flex flex-col gap-4 animate-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800/80 flex items-center justify-center shrink-0">
              <Pin className="w-5 h-5 text-amber-600 dark:text-amber-400 fill-amber-500" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                {isVietnamese
                  ? `Đã đạt tối đa ${MAX_PINNED_NOTIFICATIONS} thông báo ghim`
                  : `Maximum ${MAX_PINNED_NOTIFICATIONS} pinned notifications reached`}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {isVietnamese
                  ? `Chọn 1 trong ${pinnedNotifications.length} thông báo đang ghim để gỡ trước khi ghim thông báo mới lên đầu.`
                  : `Choose 1 of ${pinnedNotifications.length} pinned notifications to unpin before pinning the new one.`}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-3.5 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/35 border border-indigo-200/70 dark:border-indigo-900/60 space-y-1">
          <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-indigo-700 dark:text-indigo-300">
            <span>{isVietnamese ? 'Thông báo sắp ghim mới' : 'New notification to pin'}</span>
            <span className="font-medium opacity-80">
              {formatTimeAgo(targetNotification.created_at, isVietnamese)}
            </span>
          </div>
          <p className="text-xs font-bold text-slate-900 dark:text-slate-100 line-clamp-1">
            {targetTitle}
          </p>
          <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 break-words">
            {targetContent}
          </p>
        </div>

        <div className="space-y-2">
          <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
            {isVietnamese
              ? `Chọn 1 thông báo cần gỡ ghim (${pinnedNotifications.length}/${MAX_PINNED_NOTIFICATIONS})`
              : `Select 1 notification to unpin (${pinnedNotifications.length}/${MAX_PINNED_NOTIFICATIONS})`}
          </label>
          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {pinnedNotifications.map((item) => {
              const isSelected = selectedUnpinId === item.id
              const itemTitle = isVietnamese ? item.title_vi || item.title : item.title
              const itemContent = isVietnamese ? item.content_vi || item.content : item.content

              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => setSelectedUnpinId(item.id)}
                  className={`w-full text-left p-3 rounded-2xl border transition-all cursor-pointer flex items-start gap-3 ${
                    isSelected
                      ? 'border-amber-500 bg-amber-50/75 dark:bg-amber-950/40 ring-2 ring-amber-500/20'
                      : 'border-slate-200 dark:border-slate-800 hover:border-amber-300 dark:hover:border-amber-700/80 bg-slate-50/60 dark:bg-slate-800/35'
                  }`}
                >
                  <div className="mt-0.5 shrink-0">
                    {isSelected ? (
                      <CheckCircle2 className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                    ) : (
                      <Circle className="w-4 h-4 text-slate-400" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                        {itemTitle}
                      </span>
                      <span className="text-[10.5px] text-slate-400 shrink-0">
                        {formatTimeAgo(item.created_at, isVietnamese)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 break-words">
                      {itemContent}
                    </p>
                    <div className="flex items-center gap-1.5 pt-0.5">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                        {item.notification_category}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20">
                        {isVietnamese ? 'Đang ghim' : 'Pinned'}
                      </span>
                    </div>
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-2">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="h-10 px-4 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 transition-colors disabled:opacity-50 cursor-pointer"
          >
            {isVietnamese ? 'Hủy' : 'Cancel'}
          </button>
          <button
            type="button"
            disabled={!selectedUnpinId || isSubmitting}
            onClick={() => void handleConfirm()}
            className="h-10 px-4 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold shadow-lg shadow-amber-600/20 transition-all flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
          >
            {isSubmitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <span>{isVietnamese ? 'Gỡ & Ghim mới' : 'Unpin & Pin New'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </>
            )}
          </button>
        </div>
      </div>
    </ViewportOverlay>
  )
}

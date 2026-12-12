// Hook quản lý truy vấn, sắp xếp ưu tiên ghim và thao tác dữ liệu thông báo quản trị.
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  notificationService,
  type CreateNotificationPayload,
} from '@/features/notifications/services/notification.service'
import { notificationsAdminKeys } from '@/features/notifications/keys/notifications.admin.keys'
import type { Notification } from '@/features/notifications/data/notifications.data'
import type { AppNotification } from '@/types/api.types'

function toTimestamp(value?: string | null): number {
  if (!value) return 0
  const parsed = Date.parse(value)
  return Number.isFinite(parsed) ? parsed : 0
}

export function sortNotificationsPinFirst<T extends { is_pinned?: boolean; pinned_at?: string | null; created_at?: string }>(
  items: T[],
): T[] {
  return [...items].sort((a, b) => {
    const aPinned = Boolean(a.is_pinned)
    const bPinned = Boolean(b.is_pinned)
    if (aPinned !== bPinned) return aPinned ? -1 : 1
    if (aPinned && bPinned) {
      const pinDiff = toTimestamp(b.pinned_at) - toTimestamp(a.pinned_at)
      if (pinDiff !== 0) return pinDiff
    }
    return toTimestamp(b.created_at) - toTimestamp(a.created_at)
  })
}

export function useNotificationsAdminQuery(enabled = true) {
  return useQuery<Notification[]>({
    queryKey: notificationsAdminKeys.list(),
    queryFn: async () => {
      const list = await notificationService.getMyNotifications()
      if (!Array.isArray(list)) return []
      const mapped = list.map((n: AppNotification) => ({
        id: n._id || '',
        recipient_id: n.recipient_id || 'ALL_USERS',
        recipient_type: (n.recipient_type as Notification['recipient_type']) || 'USER',
        notification_type: n.notification_type || 'SYSTEM_ALERT',
        notification_category:
          (n.notification_category as Notification['notification_category']) ||
          (n.category as Notification['notification_category']) ||
          'SYSTEM',
        channels: Array.isArray(n.channels) && n.channels.length > 0 ? n.channels : ['IN_APP'],
        title: n.title,
        title_vi: n.title_vi || n.title,
        content: n.content || '',
        content_vi: n.content_vi || n.content || '',
        priority: (n.priority as Notification['priority']) || 'NORMAL',
        is_read: Boolean(n.is_read),
        is_pinned: Boolean(n.is_pinned),
        pinned_at: n.pinned_at ?? null,
        created_at: n.created_at || new Date().toISOString(),
        read_at: undefined,
        action_url: n.action_url,
      }))
      return sortNotificationsPinFirst(mapped)
    },
    enabled,
    staleTime: 0,
  })
}

export function useNotificationAdminMutations() {
  const queryClient = useQueryClient()

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: notificationsAdminKeys.list() })
  }

  const markAsRead = useMutation({
    mutationFn: ({ id, isRead }: { id: string; isRead: boolean }) =>
      notificationService.markAsRead(id, isRead),
    onSuccess: invalidate,
  })

  const togglePin = useMutation({
    mutationFn: ({
      id,
      isPinned,
      replaceNotificationId,
    }: {
      id: string
      isPinned: boolean
      replaceNotificationId?: string
    }) => notificationService.togglePin(id, isPinned, replaceNotificationId),
    onSuccess: invalidate,
  })

  const markAllAsRead = useMutation({
    mutationFn: () => notificationService.markAllAsRead(),
    onSuccess: invalidate,
  })

  const deleteNotification = useMutation({
    mutationFn: (id: string) => notificationService.deleteNotification(id),
    onSuccess: invalidate,
  })

  const clearAllNotifications = useMutation({
    mutationFn: () => notificationService.clearAllNotifications(),
    onSuccess: invalidate,
  })

  const createNotification = useMutation({
    mutationFn: (payload: CreateNotificationPayload) =>
      notificationService.createNotification(payload),
    onSuccess: invalidate,
  })

  const triggerDailyReminders = useMutation({
    mutationFn: (
      params?:
        | {
            userIds?: string[]
            customMessage?: { title?: string; content?: string }
            channels?: string[]
          }
        | string[],
    ) => {
      if (Array.isArray(params)) {
        return notificationService.triggerDailyReminders(params)
      }
      return notificationService.triggerDailyReminders(
        params?.userIds,
        params?.customMessage,
        params?.channels,
      )
    },
    onSuccess: invalidate,
  })

  return {
    markAsRead,
    togglePin,
    markAllAsRead,
    deleteNotification,
    clearAllNotifications,
    createNotification,
    triggerDailyReminders,
  }
}

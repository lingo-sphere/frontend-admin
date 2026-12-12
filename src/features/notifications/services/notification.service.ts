// Service API xử lý các tác vụ quản trị thông báo, tạo thông báo phát toàn sàn và mẫu chiến dịch.
import { api } from '@/services/api.client'
import { API_CONFIG } from '@/config/api.config'
import type { AppNotification } from '@/types/api.types'

export type NotificationChannel = 'IN_APP' | 'PUSH' | 'EMAIL'

export interface NotificationDeliverySummary {
  channels: NotificationChannel[]
  in_app_sent: number
  push_sent: number
  email_sent: number
}

export type CreateNotificationResult = AppNotification & {
  delivery_summary?: NotificationDeliverySummary
}

export interface CreateNotificationPayload {
  recipient_id: string
  recipient_type?: string
  notification_type?: string
  notification_category?: string
  channels: NotificationChannel[]
  title: string
  title_vi?: string
  content: string
  content_vi?: string
  priority?: string
  action_url?: string
}

export interface NotificationTemplate {
  _id?: string
  name: string
  category: string
  subject: string
  template_body: string
}

export interface ReminderTimelineItem {
  id: string
  channel: 'EMAIL' | 'IN_APP' | string
  event_type: 'ON_TIME' | 'LATE_WARNING' | 'CHAPTER_LOCKED' | 'CHAPTER_UNLOCKED' | 'WEEKLY_INACTIVE' | string
  title: string
  content: string
  violation_count?: number
  status: 'DELIVERED' | 'FAILED' | string
  sent_at: string
  course_id?: string
  recipient_email?: string
}

export const notificationService = {
  async getMyNotifications(params?: { is_read?: boolean; category?: string }): Promise<AppNotification[]> {
    return api.get<AppNotification[]>(API_CONFIG.ENDPOINTS.NOTIFICATIONS.MY, params as Record<string, unknown>)
  },

  async createNotification(payload: CreateNotificationPayload): Promise<CreateNotificationResult> {
    const isBroadcast =
      payload.recipient_id === 'ALL' ||
      payload.recipient_id === 'ALL_USERS' ||
      payload.recipient_id === 'FREE_USERS' ||
      payload.recipient_id === 'PREMIUM_USERS'

    const body = {
      recipient_id: payload.recipient_id,
      recipient_type: payload.recipient_type || (isBroadcast ? 'BROADCAST' : 'USER'),
      notification_type: payload.notification_type || (isBroadcast ? 'SYSTEM_BROADCAST' : 'SYSTEM_ALERT'),
      notification_category: payload.notification_category || 'SYSTEM',
      channels: payload.channels,
      title: payload.title,
      title_vi: payload.title_vi || payload.title,
      content: payload.content,
      content_vi: payload.content_vi || payload.content,
      priority: payload.priority || 'NORMAL',
      action_url: payload.action_url,
    }
    return api.post<CreateNotificationResult>(API_CONFIG.ENDPOINTS.NOTIFICATIONS.CREATE, body)
  },

  async markAsRead(id: string, isRead = true): Promise<{ message: string }> {
    return api.put<{ message: string }>(`${API_CONFIG.ENDPOINTS.NOTIFICATIONS.MARK_READ(id)}?is_read=${isRead}`)
  },

  async markAllAsRead(): Promise<{ message: string }> {
    return api.put<{ message: string }>(API_CONFIG.ENDPOINTS.NOTIFICATIONS.MARK_ALL_READ)
  },

  async deleteNotification(id: string): Promise<{ message: string }> {
    return api.delete<{ message: string }>(API_CONFIG.ENDPOINTS.NOTIFICATIONS.DELETE(id))
  },

  async clearAllNotifications(): Promise<{ message: string }> {
    return api.delete<{ message: string }>(API_CONFIG.ENDPOINTS.NOTIFICATIONS.CLEAR_ALL)
  },

  async togglePin(
    id: string,
    isPinned: boolean,
    replaceNotificationId?: string,
  ): Promise<{ message: string }> {
    const payload: { is_pinned: boolean; replace_notification_id?: string } = {
      is_pinned: isPinned,
    }
    if (replaceNotificationId) {
      payload.replace_notification_id = replaceNotificationId
    }
    return api.put<{ message: string }>(API_CONFIG.ENDPOINTS.NOTIFICATIONS.TOGGLE_PIN(id), payload)
  },

  async getAllTemplates(): Promise<NotificationTemplate[]> {
    return api.get<NotificationTemplate[]>(API_CONFIG.ENDPOINTS.NOTIFICATIONS.TEMPLATES)
  },

  async createTemplate(payload: Partial<NotificationTemplate>): Promise<NotificationTemplate> {
    return api.post<NotificationTemplate>(API_CONFIG.ENDPOINTS.NOTIFICATIONS.TEMPLATES, payload)
  },

  async createCampaign(payload: { name: string; target_audience: string; template_id: string; scheduled_at?: string }): Promise<{ message: string }> {
    return api.post<{ message: string }>(API_CONFIG.ENDPOINTS.NOTIFICATIONS.CAMPAIGNS, payload)
  },

  async triggerDailyReminders(
    userIds?: string[],
    customMessage?: { title?: string; content?: string },
    channels?: string[],
  ): Promise<{ message: string; sent_count?: number; push_sent_count?: number; email_sent_count?: number; channels?: string[] }> {
    const payload: Record<string, unknown> = {}
    if (userIds && userIds.length > 0) payload.user_ids = userIds
    if (customMessage?.title) payload.title = customMessage.title
    if (customMessage?.content) payload.content = customMessage.content
    if (channels && channels.length > 0) payload.channels = channels
    return api.post<{ message: string; sent_count?: number; push_sent_count?: number; email_sent_count?: number; channels?: string[] }>(
      API_CONFIG.ENDPOINTS.NOTIFICATIONS.CRON_DAILY_REMINDERS,
      payload,
    )
  },

  async getLearnerReminders(userId: string, courseId?: string): Promise<ReminderTimelineItem[]> {
    const qs = courseId ? `?course_id=${encodeURIComponent(courseId)}` : ''
    return api.get<ReminderTimelineItem[]>(`${API_CONFIG.ENDPOINTS.NOTIFICATIONS.LEARNER_REMINDERS(userId)}${qs}`)
  },
}

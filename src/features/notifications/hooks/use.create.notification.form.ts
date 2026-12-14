// Hook quản lý trạng thái form, chọn kênh phát, tải danh sách học viên và gửi thông báo theo nhóm đối tượng.

import { useState, useEffect, useMemo, useCallback } from 'react'
import {
  notificationService,
  type CreateNotificationPayload,
  type NotificationChannel,
} from '@/features/notifications/services/notification.service'
import { userService } from '@/features/users/services/user.service'
import type { UserProfile } from '@/features/users/schemas/user.schema'
import { toast } from '@/store/toast.store'
import { queryClient } from '@/config/query.config'
import { notificationsAdminKeys } from '@/features/notifications/keys/notifications.admin.keys'
import { tUi } from '@/i18n/ui.text'

export type TargetAudience = 'ALL_USERS' | 'PREMIUM_USERS' | 'FREE_USERS' | 'SPECIFIC_USER'

const ALL_NOTIFICATION_CHANNELS: NotificationChannel[] = ['IN_APP', 'PUSH', 'EMAIL']

const CHANNEL_DISPLAY_LABELS: Record<NotificationChannel, string> = {
  get IN_APP() { return tUi('Trong ứng dụng') },
  PUSH: 'Push Mobile',
  EMAIL: 'Email',
}

interface UseCreateNotificationFormOptions {
  isOpen: boolean
  onClose: () => void
  onSuccess?: () => void
}

export function useCreateNotificationForm({ isOpen, onClose, onSuccess }: UseCreateNotificationFormOptions) {
  const [targetAudience, setTargetAudience] = useState<TargetAudience>('ALL_USERS')
  const [selectedChannels, setSelectedChannels] = useState<NotificationChannel[]>(['IN_APP'])
  const [selectedLearnerIds, setSelectedLearnerIds] = useState<string[]>([])
  const [learners, setLearners] = useState<UserProfile[]>([])
  const [isLoadingLearners, setIsLoadingLearners] = useState<boolean>(false)
  const [learnerSearchTerm, setLearnerSearchTerm] = useState<string>('')

  const [category, setCategory] = useState<string>('SYSTEM')
  const [priority, setPriority] = useState<string>('NORMAL')

  const [titleVi, setTitleVi] = useState<string>('')
  const [titleEn, setTitleEn] = useState<string>('')
  const [contentVi, setContentVi] = useState<string>('')
  const [contentEn, setContentEn] = useState<string>('')
  const [actionUrl, setActionUrl] = useState<string>('')

  const [isSubmitting, setIsSubmitting] = useState<boolean>(false)

  const loadLearners = useCallback(async () => {
    setIsLoadingLearners(true)
    try {
      const res = await userService.getAllUsers({ role: 'STUDENT', limit: 200 })
      const items: UserProfile[] = Array.isArray(res) ? res : (res?.result || [])
      setLearners(items)
    } catch {
      toast.error(tUi('Không thể tải danh sách học viên'))
    } finally {
      setIsLoadingLearners(false)
    }
  }, [])

  useEffect(() => {
    if (isOpen) {
      if (learners.length === 0) {
        loadLearners()
      }
    }
  }, [isOpen, learners.length, loadLearners])

  const filteredLearners = useMemo(() => {
    if (!learnerSearchTerm.trim()) return learners
    const query = learnerSearchTerm.toLowerCase()
    return learners.filter((u) => {
      const name = (u.full_name || '').toLowerCase()
      const email = (u.email || '').toLowerCase()
      const id = (u.user_id || '').toLowerCase()
      return name.includes(query) || email.includes(query) || id.includes(query)
    })
  }, [learners, learnerSearchTerm])

  const isAllFilteredSelected =
    filteredLearners.length > 0 &&
    filteredLearners.every((l) => selectedLearnerIds.includes(l.user_id))

  const handleToggleSelectAll = () => {
    const filteredIds = filteredLearners
      .map((l) => l.user_id)
      .filter((id) => Boolean(id))

    if (isAllFilteredSelected) {
      setSelectedLearnerIds((prev) => prev.filter((id) => !filteredIds.includes(id)))
    } else {
      setSelectedLearnerIds((prev) => Array.from(new Set([...prev, ...filteredIds])))
    }
  }

  const handleToggleSelectLearner = (uid: string) => {
    setSelectedLearnerIds((prev) =>
      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]
    )
  }

  const handleToggleChannel = (channel: NotificationChannel) => {
    setSelectedChannels((prev) =>
      prev.includes(channel) ? prev.filter((item) => item !== channel) : [...prev, channel]
    )
  }

  const handleSelectAllChannels = () => {
    setSelectedChannels((prev) =>
      prev.length === ALL_NOTIFICATION_CHANNELS.length ? ['IN_APP'] : [...ALL_NOTIFICATION_CHANNELS]
    )
  }

  const resetForm = () => {
    setTitleVi('')
    setTitleEn('')
    setContentVi('')
    setContentEn('')
    setActionUrl('')
    setSelectedLearnerIds([])
    setTargetAudience('ALL_USERS')
    setSelectedChannels(['IN_APP'])
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (selectedChannels.length === 0) {
      toast.error(tUi('Vui lòng chọn ít nhất một kênh phát thông báo'))
      return
    }

    if (!titleVi.trim() || !contentVi.trim()) {
      toast.error(tUi('Vui lòng nhập đầy đủ tiêu đề và nội dung thông báo'))
      return
    }

    if (targetAudience === 'SPECIFIC_USER' && selectedLearnerIds.length === 0) {
      toast.error(tUi('Vui lòng tích chọn ít nhất một học viên nhận thông báo'))
      return
    }

    const channelNames = selectedChannels.map((ch) => CHANNEL_DISPLAY_LABELS[ch]).join(', ')

    setIsSubmitting(true)
    try {
      if (targetAudience === 'SPECIFIC_USER') {
        await Promise.all(
          selectedLearnerIds.map((userId) =>
            notificationService.createNotification({
              recipient_id: userId,
              recipient_type: 'USER',
              channels: selectedChannels,
              title: titleEn.trim() || titleVi.trim(),
              title_vi: titleVi.trim(),
              content: contentEn.trim() || contentVi.trim(),
              content_vi: contentVi.trim(),
              notification_category: category,
              priority,
              action_url: actionUrl.trim() || undefined,
            })
          )
        )
        toast.success(
          tUi('Đã phát thông báo qua [{{v0}}] đến {{v1}} học viên được chọn!', { v0: channelNames, v1: selectedLearnerIds.length }),
          tUi('Phát Thông Báo')
        )
      } else {
        const payload: CreateNotificationPayload = {
          recipient_id: targetAudience,
          recipient_type: 'BROADCAST',
          channels: selectedChannels,
          title: titleEn.trim() || titleVi.trim(),
          title_vi: titleVi.trim(),
          content: contentEn.trim() || contentVi.trim(),
          content_vi: contentVi.trim(),
          notification_category: category,
          priority,
          action_url: actionUrl.trim() || undefined,
        }
        const result = await notificationService.createNotification(payload)
        const summary = result?.delivery_summary
        const extraDetails = summary
          ? [
              selectedChannels.includes('PUSH') ? tUi('Push: {{v0}} thiết bị', { v0: summary.push_sent }) : null,
              selectedChannels.includes('EMAIL') ? tUi('Email: {{v0}} thư', { v0: summary.email_sent }) : null,
            ]
              .filter(Boolean)
              .join(' · ')
          : ''
        toast.success(
          extraDetails
            ? tUi('Đã phát thông báo qua [{{v0}}] ({{v1}})!', { v0: channelNames, v1: extraDetails })
            : tUi('Đã phát thông báo qua [{{v0}}] đến học viên!', { v0: channelNames }),
          tUi('Phát Thông Báo')
        )
      }

      resetForm()
      await queryClient.invalidateQueries({ queryKey: notificationsAdminKeys.list() })
      if (onSuccess) onSuccess()
      onClose()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : tUi('Không thể gửi thông báo.')
      toast.error(msg, tUi('Lỗi gửi thông báo'))
    } finally {
      setIsSubmitting(false)
    }
  }

  return {
    targetAudience,
    setTargetAudience,
    selectedChannels,
    handleToggleChannel,
    handleSelectAllChannels,
    selectedLearnerIds,
    setSelectedLearnerIds,
    learners,
    isLoadingLearners,
    learnerSearchTerm,
    setLearnerSearchTerm,
    filteredLearners,
    isAllFilteredSelected,
    handleToggleSelectAll,
    handleToggleSelectLearner,
    category,
    setCategory,
    priority,
    setPriority,
    titleVi,
    setTitleVi,
    titleEn,
    setTitleEn,
    contentVi,
    setContentVi,
    contentEn,
    setContentEn,
    actionUrl,
    setActionUrl,
    isSubmitting,
    handleSubmit,
  }
}

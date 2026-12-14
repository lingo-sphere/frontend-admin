// Hook quản lý truy xuất, làm mới và tùy chỉnh hạn mức AI cho từng học viên.

import { useState, useEffect, useCallback } from 'react'
import { aiAdminService, type UserAiQuotaStatus } from '@/features/settings/services/ai.service'
import { toast } from '@/store/toast.store'
import type { User } from '@/features/users/types/learner.types'
import { tUi } from '@/i18n/ui.text'

interface UseLearnerAiQuotaOptions {
  user: User | null
  isOpen: boolean
  onSuccess?: () => void
}

export function useLearnerAiQuota({ user, isOpen, onSuccess }: UseLearnerAiQuotaOptions) {
  const [quotaStatus, setQuotaStatus] = useState<UserAiQuotaStatus | null>(null)
  const [isLoading, setIsLoading] = useState<boolean>(false)
  const [isResetting, setIsResetting] = useState<boolean>(false)
  const [isSavingCustom, setIsSavingCustom] = useState<boolean>(false)

  const [customChatLimit, setCustomChatLimit] = useState<number>(30)
  const [customEvalLimit, setCustomEvalLimit] = useState<number>(15)
  const [customTransLimit, setCustomTransLimit] = useState<number>(5)
  const [customContextTokens, setCustomContextTokens] = useState<number>(1000)

  const loadUserQuota = useCallback(async () => {
    if (!user?.user_id) return
    setIsLoading(true)
    try {
      const res = await aiAdminService.getUserAiQuota(user.user_id)
      if (res?.status) {
        setQuotaStatus(res.status)
        setCustomChatLimit(res.status.chat.limit || 30)
        setCustomEvalLimit(res.status.evaluation?.limit || 15)
        setCustomTransLimit(res.status.translation.limit || 5)
        setCustomContextTokens(res.status.context_token_limit || 1000)
      }
    } catch {
      toast.error(tUi('Không thể tải dữ liệu hạn mức AI của học viên'), tUi('Lỗi'))
    } finally {
      setIsLoading(false)
    }
  }, [user?.user_id])

  useEffect(() => {
    if (isOpen && user) {
      loadUserQuota()
    }
  }, [isOpen, user, loadUserQuota])

  const handleResetQuota = async () => {
    if (!user?.user_id) return
    setIsResetting(true)
    try {
      const res = await aiAdminService.resetUserAiQuota(user.user_id)
      if (res?.quota) {
        setQuotaStatus(res.quota)
      }
      toast.success(tUi('Đã reset lượt dùng AI cho học viên {{v0}} về 0 thành công!', { v0: user.full_name }), tUi('Reset Thành Công'))
      if (onSuccess) onSuccess()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : tUi('Không thể reset hạn mức AI.')
      toast.error(msg, tUi('Lỗi Reset'))
    } finally {
      setIsResetting(false)
    }
  }

  const handleSaveCustomLimits = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user?.user_id) return
    setIsSavingCustom(true)
    try {
      const res = await aiAdminService.updateUserAiQuota(user.user_id, {
        chat_messages_limit: Number(customChatLimit),
        evaluation_quota_monthly: Number(customEvalLimit),
        translation_quota_monthly: Number(customTransLimit),
        context_token_limit: Number(customContextTokens),
      })
      if (res?.status) {
        setQuotaStatus(res.status)
      }
      toast.success(tUi('Đã cập nhật hạn mức AI riêng cho học viên {{v0}}!', { v0: user.full_name }), tUi('Thành Công'))
      if (onSuccess) onSuccess()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : tUi('Không thể cập nhật hạn mức.')
      toast.error(msg, tUi('Lỗi cập nhật'))
    } finally {
      setIsSavingCustom(false)
    }
  }

  const isUnlimited = Boolean(quotaStatus?.chat?.is_unlimited || user?.is_premium)
  const chatUsed = quotaStatus?.chat?.used || 0
  const chatLimit = quotaStatus?.chat?.limit || customChatLimit
  const chatPercent = isUnlimited ? 0 : Math.min(100, Math.round((chatUsed / (chatLimit || 1)) * 100))
  const evalUsed = quotaStatus?.evaluation?.used || 0
  const evalLimit = quotaStatus?.evaluation?.limit || customEvalLimit
  const transUsed = quotaStatus?.translation?.used || 0
  const transLimit = quotaStatus?.translation?.limit || customTransLimit
  const hasAnyUsage = chatUsed > 0 || evalUsed > 0 || transUsed > 0

  return {
    quotaStatus,
    isLoading,
    isResetting,
    isSavingCustom,
    customChatLimit,
    setCustomChatLimit,
    customEvalLimit,
    setCustomEvalLimit,
    customTransLimit,
    setCustomTransLimit,
    customContextTokens,
    setCustomContextTokens,
    isUnlimited,
    chatUsed,
    chatLimit,
    chatPercent,
    evalUsed,
    evalLimit,
    transUsed,
    transLimit,
    hasAnyUsage,
    loadUserQuota,
    handleResetQuota,
    handleSaveCustomLimits,
  }
}

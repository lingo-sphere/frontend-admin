// Hook quản lý truy xuất, làm mới và tùy chỉnh hạn mức AI & Luyện tập cho từng học viên.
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

function numOr(value: unknown, fallback: number): number {
  const n = Number(value)
  return Number.isFinite(n) && n >= 1 ? n : fallback
}

export function useLearnerAiQuota({ user, isOpen, onSuccess }: UseLearnerAiQuotaOptions) {
  const [quotaStatus, setQuotaStatus] = useState<UserAiQuotaStatus | null>(null)
  const [isLoading, setIsLoading] = useState<boolean>(false)
  const [isResetting, setIsResetting] = useState<boolean>(false)
  const [isSavingCustom, setIsSavingCustom] = useState<boolean>(false)

  const [customChatLimit, setCustomChatLimit] = useState<number>(5)
  const [customTransLimit, setCustomTransLimit] = useState<number>(5)
  const [customSpeakingLimit, setCustomSpeakingLimit] = useState<number>(5)
  const [customWritingLimit, setCustomWritingLimit] = useState<number>(5)
  const [customDiagnosisLimit, setCustomDiagnosisLimit] = useState<number>(3)
  const [customContextTokens, setCustomContextTokens] = useState<number>(1000)

  const [customListeningLimit, setCustomListeningLimit] = useState<number>(5)
  const [customReadingLimit, setCustomReadingLimit] = useState<number>(5)
  const [customGrammarLimit, setCustomGrammarLimit] = useState<number>(5)
  const [customIpaLimit, setCustomIpaLimit] = useState<number>(5)

  const [customOwnedDecksLimit, setCustomOwnedDecksLimit] = useState<number>(2)
  const [customSavedDecksLimit, setCustomSavedDecksLimit] = useState<number>(3)

  const hydrateFromResponse = useCallback(
    (status: UserAiQuotaStatus, rawQuota?: Record<string, unknown>) => {
      setQuotaStatus(status)
      setCustomChatLimit(numOr(rawQuota?.chat_quota_daily ?? status.chat?.limit, 5))
      setCustomTransLimit(numOr(rawQuota?.translation_quota_daily ?? status.translation?.limit, 5))
      setCustomSpeakingLimit(numOr(rawQuota?.speaking_quota_daily ?? status.practice_speaking?.limit, 5))
      setCustomWritingLimit(numOr(rawQuota?.writing_quota_daily ?? status.practice_writing?.limit, 5))
      setCustomDiagnosisLimit(
        numOr(rawQuota?.diagnosis_quota_daily ?? status.diagnosis?.limit, status.is_premium ? 20 : 3),
      )
      setCustomContextTokens(numOr(rawQuota?.context_token_limit ?? status.context_token_limit, status.is_premium ? 8000 : 1000))

      setCustomListeningLimit(numOr(rawQuota?.listening_quota_daily ?? status.practice_limits?.LISTENING?.limit, 5))
      setCustomReadingLimit(
        numOr(rawQuota?.reading_quota_daily ?? status.practice_limits?.READING?.limit ?? status.reading_explanation?.limit, 5),
      )
      setCustomGrammarLimit(numOr(rawQuota?.grammar_quota_daily ?? status.practice_limits?.GRAMMAR?.limit, 5))
      setCustomIpaLimit(numOr(rawQuota?.ipa_quota_daily ?? status.practice_limits?.IPA?.limit, 5))

      setCustomOwnedDecksLimit(numOr(rawQuota?.owned_decks_limit ?? status.vocab_decks?.owned_limit, 2))
      setCustomSavedDecksLimit(numOr(rawQuota?.saved_decks_limit ?? status.vocab_decks?.saved_limit, 3))
    },
    [],
  )

  const loadUserQuota = useCallback(async () => {
    if (!user?.user_id) return
    setIsLoading(true)
    try {
      const res = await aiAdminService.getUserAiQuota(user.user_id)
      if (res?.status) {
        hydrateFromResponse(res.status, res.quota)
      }
    } catch {
      toast.error(tUi('Không thể tải dữ liệu hạn mức AI của học viên'), tUi('Lỗi'))
    } finally {
      setIsLoading(false)
    }
  }, [user?.user_id, hydrateFromResponse])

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
      toast.success(
        tUi('Đã reset toàn bộ lượt dùng AI & Luyện tập cho học viên {{v0}} về 0 thành công!', { v0: user.full_name }),
        tUi('Reset Thành Công'),
      )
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
        chat_quota_daily: Number(customChatLimit),
        translation_quota_daily: Number(customTransLimit),
        speaking_quota_daily: Number(customSpeakingLimit),
        writing_quota_daily: Number(customWritingLimit),
        diagnosis_quota_daily: Number(customDiagnosisLimit),
        context_token_limit: Number(customContextTokens),
        listening_quota_daily: Number(customListeningLimit),
        reading_quota_daily: Number(customReadingLimit),
        grammar_quota_daily: Number(customGrammarLimit),
        ipa_quota_daily: Number(customIpaLimit),
        owned_decks_limit: Number(customOwnedDecksLimit),
        saved_decks_limit: Number(customSavedDecksLimit),
      })
      if (res?.status) {
        hydrateFromResponse(res.status, res.quota)
      }
      toast.success(
        tUi('Đã cập nhật hạn mức riêng cho học viên {{v0}}!', { v0: user.full_name }),
        tUi('Thành Công'),
      )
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
  const transUsed = quotaStatus?.translation?.used || 0
  const transLimit = quotaStatus?.translation?.limit || customTransLimit
  const practiceUsedSum =
    (quotaStatus?.practice_limits?.LISTENING?.used || 0) +
    (quotaStatus?.practice_limits?.READING?.used || 0) +
    (quotaStatus?.practice_limits?.GRAMMAR?.used || 0) +
    (quotaStatus?.practice_limits?.IPA?.used || 0)
  const hasAnyUsage =
    chatUsed > 0 ||
    transUsed > 0 ||
    (quotaStatus?.practice_speaking?.used || 0) > 0 ||
    (quotaStatus?.practice_writing?.used || 0) > 0 ||
    (quotaStatus?.reading_explanation?.used || 0) > 0 ||
    (quotaStatus?.diagnosis?.used || 0) > 0 ||
    practiceUsedSum > 0

  return {
    quotaStatus,
    isLoading,
    isResetting,
    isSavingCustom,
    customChatLimit,
    setCustomChatLimit,
    customTransLimit,
    setCustomTransLimit,
    customSpeakingLimit,
    setCustomSpeakingLimit,
    customWritingLimit,
    setCustomWritingLimit,
    customDiagnosisLimit,
    setCustomDiagnosisLimit,
    customContextTokens,
    setCustomContextTokens,
    customListeningLimit,
    setCustomListeningLimit,
    customReadingLimit,
    setCustomReadingLimit,
    customGrammarLimit,
    setCustomGrammarLimit,
    customIpaLimit,
    setCustomIpaLimit,
    customOwnedDecksLimit,
    setCustomOwnedDecksLimit,
    customSavedDecksLimit,
    setCustomSavedDecksLimit,
    isUnlimited,
    chatUsed,
    chatLimit,
    chatPercent,
    transUsed,
    transLimit,
    hasAnyUsage,
    handleResetQuota,
    handleSaveCustomLimits,
  }
}

// Custom React hook đồng bộ SSE phiên đăng nhập và phân loại lý do đăng xuất (bị khóa hoặc đăng nhập thiết bị khác).
import { useEffect, useState, useCallback } from 'react'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { API_CONFIG } from '@/config/api.config'
import { tUi } from '@/i18n/ui.text'

export type SessionKickoutReason = 'ACCOUNT_BLOCKED' | 'OTHER_DEVICE'

function detectBlockedReason(msg?: string, reason?: string): SessionKickoutReason {
  if (reason === 'ACCOUNT_BLOCKED') return 'ACCOUNT_BLOCKED'
  const lower = (msg || '').toLowerCase()
  if (
    lower.includes('bị tạm khóa') ||
    lower.includes('bị khóa') ||
    lower.includes('không còn hoạt động') ||
    lower.includes('account blocked')
  ) {
    return 'ACCOUNT_BLOCKED'
  }
  return 'OTHER_DEVICE'
}

export function useSessionSync() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const token = useAuthStore((state) => state.token)
  const clearLocalSession = useAuthStore((state) => state.clearLocalSession)
  const [kickoutMessage, setKickoutMessage] = useState<string | null>(null)
  const [kickoutReason, setKickoutReason] = useState<SessionKickoutReason>('OTHER_DEVICE')

  const triggerKickout = useCallback((msg?: string, reason?: string) => {
    const resolvedReason = detectBlockedReason(msg, reason)
    clearLocalSession()
    setKickoutReason(resolvedReason)
    setKickoutMessage(
      resolvedReason === 'ACCOUNT_BLOCKED'
        ? msg && msg.toLowerCase().includes('khóa')
          ? msg
          : tUi('Tài khoản của bạn đã bị tạm khóa bởi Quản trị viên. Bạn đã bị đăng xuất.')
        : msg || tUi('Tài khoản Quản trị vừa được đăng nhập trên một thiết bị khác. Bạn đã bị đăng xuất.'),
    )
  }, [clearLocalSession])

  const dismissKickout = useCallback(() => {
    setKickoutMessage(null)
    clearLocalSession()
  }, [clearLocalSession])

  useEffect(() => {
    if (!isAuthenticated || !token) return

    let eventSource: EventSource | null = null
    try {
      const sseUrl = `${API_CONFIG.BASE_URL}/auth/session-stream?token=${encodeURIComponent(token)}`
      eventSource = new EventSource(sseUrl)

      eventSource.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data) as {
            type?: string
            message?: string
            reason?: string
          }
          if (data.type === 'SESSION_TERMINATED') {
            eventSource?.close()
            triggerKickout(data.message, data.reason)
          }
        } catch {
          void 0
        }
      }
    } catch {
      void 0
    }

    const handleSessionTerminated = (e: Event) => {
      const customEvent = e as CustomEvent<{ message?: string; reason?: string }>
      triggerKickout(customEvent.detail?.message, customEvent.detail?.reason)
    }

    const handleUnauthorized = () => {
      clearLocalSession()
    }

    window.addEventListener('lingosphere:session_terminated', handleSessionTerminated)
    window.addEventListener('lingosphere:unauthorized', handleUnauthorized)

    return () => {
      eventSource?.close()
      window.removeEventListener('lingosphere:session_terminated', handleSessionTerminated)
      window.removeEventListener('lingosphere:unauthorized', handleUnauthorized)
    }
  }, [isAuthenticated, token, clearLocalSession, triggerKickout])

  return {
    kickoutMessage,
    kickoutReason,
    dismissKickout,
  }
}

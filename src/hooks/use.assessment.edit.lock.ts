// Hook quản lý khóa chỉnh sửa bài kiểm tra (đề đầu vào, đề TOEIC, bài kiểm tra khóa học) với heartbeat tự gia hạn và giải phóng khi rời trang.

import { useCallback, useEffect, useRef, useState } from 'react'
import { examAdminService } from '@/features/exams/services/exam.service'
import { courseService } from '@/features/courses/services/course.service'
import { API_CONFIG } from '@/config/api.config'
import { storage, STORAGE_KEYS } from '@/lib/storage'

export interface UseAssessmentEditLockOptions {
  kind: 'EXAM' | 'COURSE_TEST'
  examId?: string
  courseId?: string
  scope?: string
  enabled: boolean
}

export interface UseAssessmentEditLockResult {
  isChecking: boolean
  hasLock: boolean
  isLockedOut: boolean
  blockMessage: string | null
  recheck: () => Promise<void>
  releaseNow: () => Promise<void>
}

function readAdminToken(): string | null {
  return (
    storage.get<string>(STORAGE_KEYS.ACCESS_TOKEN) ||
    storage.session.get<string>(STORAGE_KEYS.ACCESS_TOKEN) ||
    storage.cookie.get(STORAGE_KEYS.ACCESS_TOKEN)
  )
}

function extractLockErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message
  if (error && typeof error === 'object' && 'message' in error) {
    const msg = (error as { message?: unknown }).message
    if (typeof msg === 'string' && msg.trim()) return msg
  }
  return 'Đang có học viên làm bài kiểm tra này nên không được chỉnh sửa. Vui lòng chờ học viên hoàn thành.'
}

export function useAssessmentEditLock({
  kind,
  examId,
  courseId,
  scope = 'all',
  enabled,
}: UseAssessmentEditLockOptions): UseAssessmentEditLockResult {
  const [isChecking, setIsChecking] = useState(Boolean(enabled))
  const [hasLock, setHasLock] = useState(false)
  const [isLockedOut, setIsLockedOut] = useState(false)
  const [blockMessage, setBlockMessage] = useState<string | null>(null)

  const hasLockRef = useRef(false)
  const releasedRef = useRef(false)
  const mountedRef = useRef(true)

  const targetReady =
    enabled &&
    (kind === 'EXAM' ? Boolean(examId && examId !== 'new') : Boolean(courseId))

  const acquire = useCallback(async () => {
    if (!targetReady) return
    try {
      if (kind === 'EXAM' && examId) {
        await examAdminService.acquireExamEditLock(examId)
      } else if (kind === 'COURSE_TEST' && courseId) {
        await courseService.acquireCourseTestEditLock(courseId, scope)
      }
      if (!mountedRef.current) return
      releasedRef.current = false
      hasLockRef.current = true
      setHasLock(true)
      setIsLockedOut(false)
      setBlockMessage(null)
    } catch (error) {
      if (!mountedRef.current) return
      hasLockRef.current = false
      setHasLock(false)
      setIsLockedOut(true)
      setBlockMessage(extractLockErrorMessage(error))
    } finally {
      if (mountedRef.current) setIsChecking(false)
    }
  }, [targetReady, kind, examId, courseId, scope])

  const releaseNow = useCallback(async () => {
    if (!targetReady || releasedRef.current || !hasLockRef.current) return
    releasedRef.current = true
    hasLockRef.current = false
    if (mountedRef.current) setHasLock(false)
    try {
      if (kind === 'EXAM' && examId) {
        await examAdminService.releaseExamEditLock(examId)
      } else if (kind === 'COURSE_TEST' && courseId) {
        await courseService.releaseCourseTestEditLock(courseId, scope)
      }
    } catch {
      // TTL 90s trên Redis sẽ tự dọn nếu mạng gián đoạn
    }
  }, [targetReady, kind, examId, courseId, scope])

  useEffect(() => {
    mountedRef.current = true
    if (!targetReady) {
      setIsChecking(false)
      setHasLock(false)
      setIsLockedOut(false)
      setBlockMessage(null)
      return () => {
        mountedRef.current = false
      }
    }

    setIsChecking(true)
    void acquire()

    const releaseKeepalive = () => {
      if (!hasLockRef.current || releasedRef.current) return
      releasedRef.current = true
      hasLockRef.current = false
      const token = readAdminToken()
      const base = API_CONFIG.BASE_URL.replace(/\/$/, '')
      const url =
        kind === 'EXAM' && examId
          ? `${base}/exams/${encodeURIComponent(examId)}/edit-lock`
          : kind === 'COURSE_TEST' && courseId
            ? `${base}/courses/${encodeURIComponent(courseId)}/test-edit-lock?scope=${encodeURIComponent(scope)}`
            : null
      if (!url) return
      try {
        void fetch(url, {
          method: 'DELETE',
          keepalive: true,
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        })
      } catch {
        // Ignore network errors during unload
      }
    }

    window.addEventListener('pagehide', releaseKeepalive)
    return () => {
      mountedRef.current = false
      window.removeEventListener('pagehide', releaseKeepalive)
      releaseKeepalive()
    }
  }, [targetReady, kind, examId, courseId, scope, acquire])

  // Heartbeat gia hạn khóa mỗi 25s khi đang giữ quyền, hoặc tự kiểm tra lại mỗi 10s khi đang bị chặn
  useEffect(() => {
    if (!targetReady) return
    const intervalMs = isLockedOut ? 10_000 : 25_000
    const timer = window.setInterval(() => {
      void acquire()
    }, intervalMs)
    return () => window.clearInterval(timer)
  }, [targetReady, isLockedOut, acquire])

  return {
    isChecking,
    hasLock,
    isLockedOut,
    blockMessage,
    recheck: acquire,
    releaseNow,
  }
}

// Tra tên giáo viên đã chấm từ reviewer_id (cho cả phiếu cũ chưa lưu tên người chấm).
import { useMemo } from 'react'
import { useQueries } from '@tanstack/react-query'
import { userService } from '@/features/users/services/user.service'
import { useAuthStore } from '@/features/auth/store/auth.store'

const PLACEHOLDER_NAMES = new Set(['giáo viên', 'teacher', 'teacher_ai'])

/** Tên hiển thị hợp lệ: không rỗng, không phải nhãn chung chung hay chính reviewer_id. */
export function meaningfulReviewerName(name: string | null | undefined, reviewerId?: string | null): string | null {
  const value = name?.trim()
  if (!value || PLACEHOLDER_NAMES.has(value.toLowerCase()) || value === reviewerId) return null
  return value
}

export function useReviewerNames(ids: Array<string | null | undefined>): Map<string, string> {
  const me = useAuthStore((s) => s.profile)
  const meId = useAuthStore((s) => s.user?.user_id || s.profile?.user_id)
  const idsKey = [...new Set(ids.filter((id): id is string => Boolean(id) && id !== 'TEACHER'))].sort().join(',')
  const uniqueIds = useMemo(() => (idsKey ? idsKey.split(',') : []), [idsKey])
  const results = useQueries({
    queries: uniqueIds.map((id) => ({
      queryKey: ['user-profile', id],
      queryFn: () => userService.getProfileById(id),
      staleTime: 300000,
      retry: false,
    })),
  })
  const names = results.map((r) => r.data?.full_name || r.data?.email || '').join('\u0000')
  return useMemo(() => {
    const map = new Map<string, string>()
    const list = names.split('\u0000')
    uniqueIds.forEach((id, i) => {
      if (list[i]) map.set(id, list[i])
    })
    if (meId && !map.has(meId) && (me?.full_name || me?.email)) map.set(meId, (me.full_name || me.email)!)
    return map
  }, [names, uniqueIds, meId, me])
}

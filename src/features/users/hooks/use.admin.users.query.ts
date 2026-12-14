// Custom hook quản lý truy vấn và cập nhật trạng thái tài khoản quản trị theo Role bằng TanStack Query.
import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query'
import { userService } from '@/features/users/services/user.service'
import { adminUserKeys } from '@/features/users/keys/admin.user.keys'
import { isStaffRole } from '@/features/rbac/utils/rbac.access'
import type { AdminUser } from '@/features/users/helpers/admin.user.helper'
import type { UserProfile } from '@/types/api.types'
import { tUi } from '@/i18n/ui.text'

export async function fetchAdminUsers(): Promise<AdminUser[]> {
  const pageSize = 100
  const firstPage = await userService.getAllUsers({ staffOnly: true, page: 1, limit: pageSize })

  const extractList = (val: unknown): UserProfile[] => {
    if (!val) return []
    if (Array.isArray(val)) return val as UserProfile[]
    const paginated = val as { result?: UserProfile[] }
    return Array.isArray(paginated.result) ? paginated.result : []
  }

  const collected: UserProfile[] = [...extractList(firstPage)]
  const totalPages = !Array.isArray(firstPage) && firstPage?.meta?.pages ? firstPage.meta.pages : 1

  if (totalPages > 1) {
    const restPages = await Promise.allSettled(
      Array.from({ length: totalPages - 1 }, (_, idx) =>
        userService.getAllUsers({ staffOnly: true, page: idx + 2, limit: pageSize }),
      ),
    )
    for (const res of restPages) {
      if (res.status === 'fulfilled' && res.value) {
        collected.push(...extractList(res.value))
      }
    }
  }

  const items: UserProfile[] = []
  const seenIds = new Set<string>()
  for (const u of collected) {
    if (isStaffRole(u.role) && u.user_id && !seenIds.has(u.user_id)) {
      seenIds.add(u.user_id)
      items.push(u)
    }
  }

  return items.map((u: UserProfile) => ({
    id: u.user_id,
    name: u.full_name,
    email: u.email,
    role: String(u.role || '').trim().toUpperCase(),
    is_active: u.status?.toUpperCase() === 'ACTIVE',
    avatar: u.avatar_url || undefined,
    created_at: u.created_at || new Date().toISOString(),
    last_active: tUi('Vừa xong'),
    phone: u.phone_number || undefined,
  }))
}

export function useAdminUsersQuery(params?: Record<string, unknown>) {
  return useQuery<AdminUser[]>({
    queryKey: adminUserKeys.list(params),
    queryFn: () => fetchAdminUsers(),
    placeholderData: keepPreviousData,
    staleTime: 0,
  })
}

export function useUpdateAdminUserStatusMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ userId, status }: { userId: string; status: 'ACTIVE' | 'BLOCKED' }) =>
      userService.updateUserStatus(userId, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminUserKeys.all })
    },
  })
}

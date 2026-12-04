// Custom hook quản lý truy vấn và cập nhật trạng thái tài khoản quản trị theo Role bằng TanStack Query.
import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query'
import { userService } from '@/features/users/services/user.service'
import { adminUserKeys } from '@/features/users/keys/admin.user.keys'
import { isStaffRole } from '@/features/rbac/utils/rbac.access'
import type { AdminUser } from '@/features/users/helpers/admin.user.helper'
import type { UserProfile } from '@/types/api.types'

export async function fetchAdminUsers(): Promise<AdminUser[]> {
  const [adminRes, teacherRes, allRes] = await Promise.allSettled([
    userService.getAllUsers({ role: 'ADMIN', limit: 100 }),
    userService.getAllUsers({ role: 'INSTRUCTOR', limit: 100 }),
    userService.getAllUsers({ limit: 100 }),
  ])

  const items: UserProfile[] = []
  const seenIds = new Set<string>()

  const extractList = (val: unknown): UserProfile[] => {
    if (!val) return []
    if (Array.isArray(val)) return val as UserProfile[]
    const paginated = val as { result?: UserProfile[] }
    return Array.isArray(paginated.result) ? paginated.result : []
  }

  for (const res of [adminRes, teacherRes, allRes]) {
    if (res.status === 'fulfilled' && res.value) {
      extractList(res.value).forEach((u) => {
        if (isStaffRole(u.role) && u.user_id && !seenIds.has(u.user_id)) {
          seenIds.add(u.user_id)
          items.push(u)
        }
      })
    }
  }

  return items.map((u: UserProfile) => ({
    id: u.user_id,
    name: u.full_name,
    email: u.email,
    role: String(u.role || 'INSTRUCTOR').trim().toUpperCase(),
    is_active: u.status?.toUpperCase() === 'ACTIVE',
    avatar: u.avatar_url || undefined,
    created_at: u.created_at || new Date().toISOString(),
    last_active: 'Vừa xong',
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

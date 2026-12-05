// Custom hook quản lý truy vấn và đột biến vai trò, quyền hạn bằng TanStack Query.
import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query'
import { roleService, type UpdatePermissionPayload } from '@/features/rbac/services/role.service'
import { userService } from '@/features/users/services/user.service'
import { rbacKeys } from '@/features/rbac/keys/rbac.keys'
import { adminUserKeys } from '@/features/users/keys/admin.user.keys'
import type { Role, Permission, UserProfile } from '@/types/api.types'

export interface PaginatedRolesResult {
  items: Role[]
  total: number
  current: number
  pageSize: number
  pages: number
}

export interface PaginatedPermissionsResult {
  items: Permission[]
  total: number
  current: number
  pageSize: number
  pages: number
}

export function useRolesQuery(params?: { current?: number; pageSize?: number; search?: string }, enabled = true) {
  const queryParams = { pageSize: 10, current: 1, ...params }

  return useQuery<PaginatedRolesResult>({
    queryKey: rbacKeys.roles(queryParams),
    queryFn: async () => {
      const res = await roleService.getAllRoles(queryParams)
      const rawItems: Role[] = Array.isArray(res) ? res : (res?.result || [])
      const meta = Array.isArray(res)
        ? { current: queryParams.current || 1, pageSize: queryParams.pageSize || 10, pages: 1, total: rawItems.length }
        : {
            current: res?.meta?.current || queryParams.current || 1,
            pageSize: res?.meta?.pageSize || queryParams.pageSize || 10,
            pages: res?.meta?.pages || 1,
            total: res?.meta?.total ?? rawItems.length,
          }
      return {
        items: rawItems,
        total: meta.total,
        current: meta.current,
        pageSize: meta.pageSize,
        pages: meta.pages,
      }
    },
    enabled,
    staleTime: 0,
  })
}

export function useAllRolesQuery(enabled = true) {
  return useQuery<Role[]>({
    queryKey: ['rbac', 'roles', 'all'] as const,
    queryFn: async () => {
      const res = await roleService.getAllRoles({ pageSize: 100 })
      return Array.isArray(res) ? res : (res?.result || [])
    },
    enabled,
    staleTime: 0,
  })
}

export function useRoleByIdQuery(roleId?: string) {
  return useQuery<Role>({
    queryKey: rbacKeys.roleDetail(roleId || ''),
    queryFn: () => roleService.getRoleById(roleId || ''),
    enabled: Boolean(roleId),
    staleTime: 0,
  })
}

export function usePermissionsQuery(
  params?: { current?: number; pageSize?: number; search?: string; module?: string; name?: string; api_path?: string },
  enabled = true,
) {
  const queryParams = { pageSize: 10, current: 1, ...params }

  return useQuery<PaginatedPermissionsResult>({
    queryKey: rbacKeys.permissions(queryParams),
    queryFn: async () => {
      const res = await roleService.getAllPermissions(queryParams)
      const rawItems: Permission[] = Array.isArray(res) ? res : (res?.result || [])
      const meta = Array.isArray(res)
        ? { current: queryParams.current || 1, pageSize: queryParams.pageSize || 10, pages: 1, total: rawItems.length }
        : {
            current: res?.meta?.current || queryParams.current || 1,
            pageSize: res?.meta?.pageSize || queryParams.pageSize || 10,
            pages: res?.meta?.pages || 1,
            total: res?.meta?.total ?? rawItems.length,
          }
      return {
        items: rawItems,
        total: meta.total,
        current: meta.current,
        pageSize: meta.pageSize,
        pages: meta.pages,
      }
    },
    enabled,
    staleTime: 0,
  })
}

export function useAllPermissionsQuery(enabled = true) {
  return useQuery<Permission[]>({
    queryKey: ['rbac', 'permissions', 'all'] as const,
    queryFn: async () => {
      const pageSize = 500
      const firstPage = await roleService.getAllPermissions({ current: 1, pageSize })
      if (Array.isArray(firstPage)) {
        return firstPage
      }
      const collected: Permission[] = [...(firstPage?.result || [])]
      const totalPages = firstPage?.meta?.pages || 1
      if (totalPages > 1) {
        const restPages = await Promise.all(
          Array.from({ length: totalPages - 1 }, (_, idx) =>
            roleService.getAllPermissions({ current: idx + 2, pageSize }),
          ),
        )
        for (const page of restPages) {
          const items = Array.isArray(page) ? page : (page?.result || [])
          collected.push(...items)
        }
      }
      const uniqueMap = new Map<string, Permission>()
      for (const perm of collected) {
        if (perm?._id) uniqueMap.set(perm._id, perm)
      }
      return Array.from(uniqueMap.values())
    },
    enabled,
    staleTime: 0,
  })
}

export function useRbacUsersQuery(enabled = true, search = '') {
  const trimmedSearch = search.trim()

  return useQuery<UserProfile[]>({
    queryKey: rbacKeys.users(trimmedSearch || undefined),
    queryFn: async () => {
      const res = await userService.getAllUsers({
        limit: 100,
        ...(trimmedSearch ? { search: trimmedSearch } : {}),
      })
      return Array.isArray(res) ? res : (res?.result || [])
    },
    enabled,
    placeholderData: keepPreviousData,
    staleTime: 0,
  })
}

export function useCreateRoleMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: { name: string; description?: string; permissions?: string[]; is_active?: boolean }) =>
      roleService.createRole(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: rbacKeys.all })
      queryClient.invalidateQueries({ queryKey: adminUserKeys.all })
    },
  })
}

export function useUpdateRoleMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: { name?: string; description?: string; permissions?: string[]; is_active?: boolean } }) =>
      roleService.updateRole(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: rbacKeys.all })
      queryClient.invalidateQueries({ queryKey: adminUserKeys.all })
    },
  })
}

export function useDeleteRoleMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => roleService.deleteRole(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: rbacKeys.all })
      queryClient.invalidateQueries({ queryKey: adminUserKeys.all })
    },
  })
}

export function useSyncPermissionsMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => roleService.syncPermissions(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: rbacKeys.all })
      queryClient.invalidateQueries({ queryKey: adminUserKeys.all })
    },
  })
}

export function useUpdatePermissionMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdatePermissionPayload }) =>
      roleService.updatePermission(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: rbacKeys.all })
      queryClient.invalidateQueries({ queryKey: adminUserKeys.all })
    },
  })
}

export function useDeletePermissionMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => roleService.deletePermission(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: rbacKeys.all })
      queryClient.invalidateQueries({ queryKey: adminUserKeys.all })
    },
  })
}

export function useAssignRoleMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ userId, role }: { userId: string; role: string }) =>
      roleService.assignUserRole(userId, role),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: rbacKeys.all })
      queryClient.invalidateQueries({ queryKey: adminUserKeys.all })
    },
  })
}


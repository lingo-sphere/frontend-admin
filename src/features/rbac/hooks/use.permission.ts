// Custom React hook kiểm tra quyền hạn RBAC tập trung theo vai trò trong ứng dụng Admin.

import { useAuthStore } from '@/features/auth/store/auth.store'

export interface PermissionCheckTarget {
  method: string
  apiPath: string
}

export function usePermission() {
  const hasPermissionStore = useAuthStore((state) => state.hasPermission)
  const hasModulePermission = useAuthStore((state) => state.hasModulePermission)
  const user = useAuthStore((state) => state.user)
  const profile = useAuthStore((state) => state.profile)
  const permissions = useAuthStore((state) => state.permissions)

  const role = (user?.role || profile?.role || '').toUpperCase()
  const isAdmin = role === 'ADMIN'

  const can = (method: string, apiPath: string): boolean => {
    if (isAdmin) return true
    return hasPermissionStore(method, apiPath)
  }

  const hasPermission = can

  const hasAnyPermission = (targets: PermissionCheckTarget[]): boolean => {
    if (isAdmin) return true
    return targets.some((target) => hasPermissionStore(target.method, target.apiPath))
  }

  const hasAllPermissions = (targets: PermissionCheckTarget[]): boolean => {
    if (isAdmin) return true
    return targets.every((target) => hasPermissionStore(target.method, target.apiPath))
  }

  const canModule = (module: string): boolean => {
    if (isAdmin) return true
    return hasModulePermission(module)
  }

  return {
    can,
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    canModule,
    isAdmin,
    permissions,
    role,
  }
}

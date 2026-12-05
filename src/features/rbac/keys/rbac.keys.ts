// Quản lý Query Key tập trung cho module phân quyền (RBAC) trong frontend-admin.

export const rbacKeys = {
  all: ['rbac'] as const,
  roles: (params?: Record<string, unknown>) =>
    params ? ([...rbacKeys.all, 'roles', params] as const) : ([...rbacKeys.all, 'roles'] as const),
  roleDetail: (id: string) => [...rbacKeys.all, 'roles', 'detail', id] as const,
  permissions: (params?: Record<string, unknown>) =>
    params
      ? ([...rbacKeys.all, 'permissions', params] as const)
      : ([...rbacKeys.all, 'permissions'] as const),
  users: (search?: string) =>
    search ? ([...rbacKeys.all, 'users', search] as const) : ([...rbacKeys.all, 'users'] as const),
}

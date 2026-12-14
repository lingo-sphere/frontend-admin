// Trang quản trị danh mục quyền hạn đồng bộ từ Backend và gán vai trò cho thành viên trong giao diện Admin.

import { useEffect, useState } from 'react'
import { KeyRound, UserCheck, AlertTriangle, X } from 'lucide-react'
import { AdminTabs } from '@/components/admin.tabs'
import { toast } from '@/store/toast.store'
import type { Permission, SyncPermissionsResult, UserProfile } from '@/types/api.types'
import type { UpdatePermissionPayload } from '@/features/rbac/services/role.service'
import { PermissionsListTab } from '@/features/rbac/components/permissions.list.tab'
import { AssignRoleTab } from '@/features/rbac/components/assign.role.tab'
import { PermissionModal } from '@/features/rbac/components/permission.modal'
import {
  useAllRolesQuery,
  useRbacUsersQuery,
  useSyncPermissionsMutation,
  useUpdatePermissionMutation,
  useDeletePermissionMutation,
  useAssignRoleMutation,
} from '@/features/rbac/hooks/use.rbac.query'
import { RBAC_MODULES } from '@/features/rbac/constants/rbac.constants'
import { tUi, useUiLanguage } from '@/i18n/ui.text'

type PermTabType = 'permissions' | 'assign'

export function PermissionsPage() {
  useUiLanguage()
  const [activeTab, setActiveTab] = useState<PermTabType>('permissions')

  const [userSearch, setUserSearch] = useState('')
  const [debouncedUserSearch, setDebouncedUserSearch] = useState('')
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null)
  const [assignRoleName, setAssignRoleName] = useState('')
  const [isAssigning, setIsAssigning] = useState(false)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedUserSearch(userSearch.trim())
    }, 250)
    return () => window.clearTimeout(timer)
  }, [userSearch])

  const { data: allRoles = [], isLoading: isRolesLoading } = useAllRolesQuery(activeTab === 'assign')
  const { data: users = [], isLoading: isUsersLoading } = useRbacUsersQuery(activeTab === 'assign', debouncedUserSearch)
  const [isPermModalOpen, setIsPermModalOpen] = useState(false)

  const syncPermissionsMutation = useSyncPermissionsMutation()
  const { mutateAsync: updatePermMutate } = useUpdatePermissionMutation()
  const { mutateAsync: deletePermMutate } = useDeletePermissionMutation()
  const { mutateAsync: assignRoleMutate } = useAssignRoleMutation()

  const [editingPerm, setEditingPerm] = useState<Permission | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [syncSummary, setSyncSummary] = useState<SyncPermissionsResult | null>(null)

  const isLoading = activeTab === 'assign' ? (isRolesLoading || isUsersLoading) : false

  const handleSyncPermissions = async () => {
    try {
      const result = await syncPermissionsMutation.mutateAsync()
      setSyncSummary(result)
      toast.success(
        result.added_count > 0
          ? tUi('Đã đồng bộ thêm {{v0}} quyền mới từ Backend (tổng {{v1}} quyền)', { v0: result.added_count, v1: result.total_permissions })
          : tUi('Danh mục quyền đã đồng bộ đủ với {{v0}} route trên API Gateway', { v0: result.discovered_routes_count }),
      )
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : tUi('Đồng bộ quyền hạn từ Backend thất bại')
      toast.error(msg)
    }
  }

  const handleOpenEditPerm = (perm: Permission) => {
    setEditingPerm(perm)
    setIsPermModalOpen(true)
  }

  const handleSavePerm = async (payload: UpdatePermissionPayload) => {
    if (!editingPerm) return
    setIsSubmitting(true)
    try {
      await updatePermMutate({ id: editingPerm._id, payload })
      toast.success(tUi('Đã cập nhật thông tin quyền "{{v0}}" thành công!', { v0: payload.name || editingPerm.name }))
      setIsPermModalOpen(false)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : tUi('Cập nhật quyền hạn thất bại')
      toast.error(msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDeletePerm = async (permId: string) => {
    try {
      await deletePermMutate(permId)
      setSyncSummary((prev) =>
        prev
          ? {
              ...prev,
              unmatched_permissions: prev.unmatched_permissions.filter((p) => p._id !== permId),
              unmatched_permissions_count: Math.max(0, prev.unmatched_permissions_count - 1),
            }
          : null,
      )
      toast.success(tUi('Đã xóa quyền hạn thành công!'))
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : tUi('Xóa quyền hạn thất bại')
      toast.error(msg)
    }
  }

  const handleAssignRole = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedUser) {
      toast.error(tUi('Vui lòng chọn thành viên để gán vai trò'))
      return
    }
    if (!assignRoleName) {
      toast.error(tUi('Vui lòng chọn vai trò cần gán'))
      return
    }
    const targetUserId = selectedUser.user_id
    if (!targetUserId) {
      toast.error(tUi('Không tìm thấy ID thành viên'))
      return
    }

    setIsAssigning(true)
    try {
      await assignRoleMutate({ userId: targetUserId, role: assignRoleName })
      toast.success(tUi('Đã gán vai trò {{v0}} cho {{v1}} thành công!', { v0: assignRoleName, v1: selectedUser.full_name }))
      setSelectedUser(null)
      setAssignRoleName('')
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : tUi('Gán quyền thất bại')
      toast.error(msg)
    } finally {
      setIsAssigning(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-600 to-blue-600 text-white shadow-md shadow-indigo-600/25 flex items-center justify-center shrink-0">
            <KeyRound className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
              {tUi('Quản Lý Quyền Hạn (Permissions)')}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {tUi('Đồng bộ danh mục endpoint API trực tiếp từ Controller Backend, chỉnh sửa thông tin hiển thị và gán vai trò kế thừa quyền')}
            </p>
          </div>
        </div>
      </div>

      <AdminTabs
        activeKey={activeTab}
        onChange={(k) => setActiveTab(k as PermTabType)}
        items={[
          {
            key: 'permissions',
            label: tUi('Danh Sách Quyền Hạn'),
            icon: KeyRound,
          },
          {
            key: 'assign',
            label: tUi('Gán Vai Trò cho Thành Viên'),
            icon: UserCheck,
          },
        ]}
      />

      {activeTab === 'permissions' && syncSummary && syncSummary.unmatched_permissions_count > 0 && (
        <div className="p-4 rounded-2xl bg-amber-50/90 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 text-amber-900 dark:text-amber-200 text-xs space-y-2">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-bold">
                  {tUi('Phát hiện')} {syncSummary.unmatched_permissions_count} {tUi('quyền hạn trong DB không còn khớp với Controller Backend')}
                </p>
                <p className="text-[11px] opacity-90">
                  {tUi('Các endpoint dưới đây không xuất hiện trên API Gateway hiện tại. Hãy kiểm tra và gỡ khỏi Role (nếu có) rồi xóa nếu đã ngưng sử dụng:')}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSyncSummary(null)}
              className="p-1 rounded-lg hover:bg-amber-200/50 dark:hover:bg-amber-500/20 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5 pl-6">
            {syncSummary.unmatched_permissions.map((item) => (
              <span
                key={item._id}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/80 dark:bg-slate-900/80 border border-amber-300/70 dark:border-amber-500/30 font-mono text-[11px]"
                title={item.name}
              >
                <span className="font-bold">{item.method}</span>
                <span>{item.api_path}</span>
              </span>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'permissions' && (
        <PermissionsListTab
          onSyncPermissions={handleSyncPermissions}
          onOpenEditPerm={handleOpenEditPerm}
          onDeletePerm={handleDeletePerm}
          isSyncing={syncPermissionsMutation.isPending}
          isLoading={isLoading}
        />
      )}

      {activeTab === 'assign' && (
        <AssignRoleTab
          users={users}
          userSearch={userSearch}
          onUserSearchChange={setUserSearch}
          selectedUser={selectedUser}
          onSelectUser={(user) => {
            setSelectedUser(user)
            setAssignRoleName('')
          }}
          onClearSelection={() => {
            setSelectedUser(null)
            setAssignRoleName('')
          }}
          roles={allRoles}
          assignRoleName={assignRoleName}
          onRoleNameChange={setAssignRoleName}
          onAssignRole={handleAssignRole}
          isAssigning={isAssigning}
          isUsersLoading={isUsersLoading}
          isRolesLoading={isRolesLoading}
        />
      )}

      <PermissionModal
        isOpen={isPermModalOpen}
        onClose={() => setIsPermModalOpen(false)}
        editingPerm={editingPerm}
        onSave={handleSavePerm}
        isSubmitting={isSubmitting}
        availableModules={RBAC_MODULES}
      />
    </div>
  )
}

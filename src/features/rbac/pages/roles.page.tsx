// Trang quản trị danh sách các vai trò RBAC trong giao diện Admin.
import { useNavigate } from 'react-router-dom'
import { Shield, Plus, RotateCcw } from 'lucide-react'
import { useReloadAnimation } from '@/hooks/use.reload.animation'
import { useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { toast } from '@/store/toast.store'
import type { Role } from '@/types/api.types'
import { RolesListTab } from '@/features/rbac/components/roles.list.tab'
import { useDeleteRoleMutation } from '@/features/rbac/hooks/use.rbac.query'
import { rbacKeys } from '@/features/rbac/keys/rbac.keys'
import { tUi, useUiLanguage } from '@/i18n/ui.text'

export function RolesPage() {
  useUiLanguage()
  const navigate = useNavigate()
  const { i18n } = useTranslation()
  const isVi = i18n.language === 'vi'

  const queryClient = useQueryClient()

  const { isReloading: isRefreshing, trigger: handleRefresh } = useReloadAnimation(
    () => queryClient.invalidateQueries({ queryKey: rbacKeys.roles() }),
  )

  const deleteRoleMutation = useDeleteRoleMutation()

  const handleOpenCreateRole = () => {
    navigate('/roles/create')
  }

  const handleOpenEditRole = (role: Role) => {
    navigate(`/roles/${role._id}/edit`)
  }

  const handleDeleteRole = async (roleId: string) => {
    try {
      await deleteRoleMutation.mutateAsync(roleId)
      toast.success(tUi('Đã xóa vai trò thành công!'))
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : tUi('Xóa vai trò thất bại')
      toast.error(msg)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-slate-100 tracking-tight flex items-center gap-2.5">
            <Shield className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            <span>{tUi('Quản Lý Vai Trò (Roles)')}</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {tUi('Thiết lập danh mục các nhóm vai trò và phân bổ quyền hạn truy cập cho từng chức danh')}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={handleOpenCreateRole}
            className="flex items-center gap-1.5 h-9 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-bold text-white shadow-sm shadow-blue-600/30 active:scale-95 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{isVi ? 'Thêm mới' : 'Add New'}</span>
          </button>

          <button
            onClick={() => handleRefresh()}
            disabled={isRefreshing}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 active:scale-95 transition-colors cursor-pointer disabled:opacity-60"
            title={isVi ? 'Làm mới' : 'Refresh'}
          >
            <RotateCcw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-blue-600' : ''}`} />
          </button>
        </div>
      </div>

      <RolesListTab
        onOpenEditRole={handleOpenEditRole}
        onDeleteRole={handleDeleteRole}
        isLoading={isRefreshing}
      />
    </div>
  )
}

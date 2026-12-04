// Nhóm danh sách quyền hạn (Permissions) theo module trong trang cấu hình vai trò kèm lọc và chọn tất cả.

import { ChevronDown, ChevronRight, Lock } from 'lucide-react'
import type { Permission } from '@/types/api.types'
import { RBAC_MODULE_LABELS } from '@/features/rbac/constants/rbac.constants'
import { isEssentialAdminPermission } from '@/features/rbac/utils/rbac.access'

export type PermissionSelectionFilter = 'ALL' | 'SELECTED' | 'UNSELECTED'

interface RoleModulePermissionGroupProps {
  moduleName: string
  modulePermissions: Permission[]
  selectedPermIds: string[]
  isExpanded: boolean
  permFilter: string
  methodFilter?: string
  selectionFilter?: PermissionSelectionFilter
  isAdminRole?: boolean
  onToggleExpand: () => void
  onToggleModuleAll: (currentChecked: boolean) => void
  onTogglePerm: (permId: string) => void
}

const getMethodBadgeClass = (method?: string) => {
  switch (method?.toUpperCase()) {
    case 'POST':
      return 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/20'
    case 'PUT':
    case 'PATCH':
      return 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/20'
    case 'DELETE':
      return 'text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-500/10 border-rose-200 dark:border-rose-500/20'
    case 'GET':
    default:
      return 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-500/10 border-blue-200 dark:border-blue-500/20'
  }
}

export function RoleModulePermissionGroup({
  moduleName,
  modulePermissions,
  selectedPermIds,
  isExpanded,
  permFilter,
  methodFilter = 'ALL',
  selectionFilter = 'ALL',
  isAdminRole = false,
  onToggleExpand,
  onToggleModuleAll,
  onTogglePerm,
}: RoleModulePermissionGroupProps) {
  const selectedSet = new Set(selectedPermIds)

  const filteredModPerms = modulePermissions.filter((p) => {
    const essentialLocked = isAdminRole && isEssentialAdminPermission(p.method, p.api_path)
    const isChecked = essentialLocked || selectedSet.has(p._id)

    if (methodFilter !== 'ALL' && (p.method || 'GET').toUpperCase() !== methodFilter) {
      return false
    }
    if (selectionFilter === 'SELECTED' && !isChecked) {
      return false
    }
    if (selectionFilter === 'UNSELECTED' && isChecked) {
      return false
    }
    if (!permFilter) return true
    const q = permFilter.toLowerCase()
    return (
      p.name.toLowerCase().includes(q) ||
      (p.api_path || '').toLowerCase().includes(q) ||
      (p.description || '').toLowerCase().includes(q) ||
      moduleName.toLowerCase().includes(q) ||
      (RBAC_MODULE_LABELS[moduleName] || '').toLowerCase().includes(q)
    )
  })

  if (filteredModPerms.length === 0) return null

  const toggleablePerms = modulePermissions.filter(
    (p) => !(isAdminRole && isEssentialAdminPermission(p.method, p.api_path)),
  )
  const toggleableIds = toggleablePerms.map((p) => p._id)
  const selectedInMod = modulePermissions.filter(
    (p) => (isAdminRole && isEssentialAdminPermission(p.method, p.api_path)) || selectedSet.has(p._id),
  ).length
  const isAllToggleableSelected =
    toggleableIds.length > 0 && toggleableIds.every((id) => selectedSet.has(id))

  return (
    <div
      id={`role-module-${moduleName}`}
      className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-2xs scroll-mt-6"
    >
      <div className="flex items-center justify-between px-4 py-3.5 bg-slate-50/90 dark:bg-slate-800/60 select-none">
        <button
          type="button"
          onClick={onToggleExpand}
          className="flex items-center gap-2.5 text-left flex-1 font-bold text-xs sm:text-sm text-slate-800 dark:text-slate-100 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors cursor-pointer"
        >
          {isExpanded ? (
            <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
          ) : (
            <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
          )}
          <span className="tracking-wide">{RBAC_MODULE_LABELS[moduleName] || moduleName}</span>
          <span
            className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
              selectedInMod === modulePermissions.length
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/20'
                : selectedInMod > 0
                  ? 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-500/10 dark:text-indigo-300 dark:border-indigo-500/20'
                  : 'bg-slate-100 text-slate-500 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700'
            }`}
          >
            {selectedInMod}/{modulePermissions.length}
          </span>
        </button>

        {toggleableIds.length > 0 && (
          <div className="flex items-center gap-2.5 pl-3">
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 hidden sm:inline">
              {isAllToggleableSelected ? 'Bỏ chọn hết' : 'Chọn tất cả'}
            </span>
            <button
              type="button"
              onClick={() => onToggleModuleAll(isAllToggleableSelected)}
              className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                isAllToggleableSelected ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-xs ring-0 transition duration-200 ease-in-out ${
                  isAllToggleableSelected ? 'translate-x-4' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        )}
      </div>

      {isExpanded && (
        <div className="p-3.5 grid grid-cols-1 xl:grid-cols-2 gap-2.5 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800/80">
          {filteredModPerms.map((perm) => {
            const essentialLocked =
              isAdminRole && isEssentialAdminPermission(perm.method, perm.api_path)
            const isChecked = essentialLocked || selectedSet.has(perm._id)

            return (
              <div
                key={perm._id}
                onClick={() => {
                  if (!essentialLocked) onTogglePerm(perm._id)
                }}
                title={
                  essentialLocked
                    ? 'Quyền quản trị thiết yếu của hệ thống — luôn được bảo vệ cho vai trò ADMIN'
                    : perm.description || undefined
                }
                className={`flex items-start gap-3 p-3 rounded-xl border transition-all select-none ${
                  essentialLocked
                    ? 'bg-indigo-50/50 dark:bg-indigo-950/20 border-indigo-200 dark:border-indigo-800/60 opacity-85 cursor-not-allowed'
                    : isChecked
                      ? 'bg-indigo-50/40 dark:bg-indigo-950/20 border-indigo-200 dark:border-indigo-800/60 shadow-2xs cursor-pointer'
                      : 'bg-slate-50/50 dark:bg-slate-950/40 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 cursor-pointer'
                }`}
              >
                <button
                  type="button"
                  disabled={essentialLocked}
                  onClick={(e) => {
                    e.stopPropagation()
                    if (!essentialLocked) onTogglePerm(perm._id)
                  }}
                  className={`relative inline-flex h-5 w-9 shrink-0 rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none mt-0.5 ${
                    essentialLocked
                      ? 'bg-indigo-600/80 cursor-not-allowed'
                      : isChecked
                        ? 'bg-indigo-600 cursor-pointer'
                        : 'bg-slate-300 dark:bg-slate-700 cursor-pointer'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-xs ring-0 transition duration-200 ease-in-out ${
                      isChecked ? 'translate-x-4' : 'translate-x-0'
                    }`}
                  />
                </button>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 leading-tight">
                      {perm.name}
                    </span>
                    {essentialLocked && (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-bold bg-indigo-100 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                        <Lock className="w-2.5 h-2.5" />
                        Thiết yếu
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 mt-1">
                    <span
                      className={`px-1.5 py-0.2 rounded text-[10px] font-mono font-black border ${getMethodBadgeClass(
                        perm.method,
                      )}`}
                    >
                      {perm.method || 'GET'}
                    </span>
                    <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {perm.api_path || '/'}
                    </span>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

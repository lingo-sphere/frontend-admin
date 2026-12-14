// Nhóm thẻ cấu hình quyền hạn theo phân hệ kèm icon, tiến độ trực quan, cấp nhanh quyền GET và chọn tất cả.

import { ChevronDown, ChevronRight, Lock, Eye } from 'lucide-react'
import type { Permission } from '@/types/api.types'
import { RBAC_MODULE_LABELS } from '@/features/rbac/constants/rbac.constants'
import { getRbacModuleMeta } from '@/features/rbac/constants/rbac.module.meta'
import { isEssentialAdminPermission } from '@/features/rbac/utils/rbac.access'
import { tUi, useUiLanguage } from '@/i18n/ui.text'

export type PermissionSelectionFilter = 'ALL' | 'SELECTED' | 'UNSELECTED'

interface RoleModulePermissionGroupProps {
  moduleName: string
  modulePermissions: Permission[]
  selectedPermIds: string[]
  isExpanded: boolean
  isFocusedMode?: boolean
  permFilter: string
  methodFilter?: string
  selectionFilter?: PermissionSelectionFilter
  isAdminRole?: boolean
  onToggleExpand: () => void
  onToggleModuleAll: (currentChecked: boolean) => void
  onToggleModuleReadOnly: () => void
  onTogglePerm: (permId: string) => void
}

const getMethodBadgeClass = (method?: string) => {
  switch (method?.toUpperCase()) {
    case 'POST':
      return 'text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/15 border-emerald-200/80 dark:border-emerald-500/30'
    case 'PUT':
    case 'PATCH':
      return 'text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/15 border-amber-200/80 dark:border-amber-500/30'
    case 'DELETE':
      return 'text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-500/15 border-rose-200/80 dark:border-rose-500/30'
    case 'GET':
    default:
      return 'text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-blue-500/15 border-blue-200/80 dark:border-blue-500/30'
  }
}

export function RoleModulePermissionGroup({
  moduleName,
  modulePermissions,
  selectedPermIds,
  isExpanded,
  isFocusedMode = false,
  permFilter,
  methodFilter = 'ALL',
  selectionFilter = 'ALL',
  isAdminRole = false,
  onToggleExpand,
  onToggleModuleAll,
  onToggleModuleReadOnly,
  onTogglePerm,
}: RoleModulePermissionGroupProps) {
  useUiLanguage()
  const selectedSet = new Set(selectedPermIds)
  const meta = getRbacModuleMeta(moduleName)
  const ModuleIcon = meta.icon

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
      meta.shortLabel.toLowerCase().includes(q) ||
      (RBAC_MODULE_LABELS[moduleName] || '').toLowerCase().includes(q)
    )
  })

  if (filteredModPerms.length === 0) return null

  const toggleablePerms = modulePermissions.filter(
    (p) => !(isAdminRole && isEssentialAdminPermission(p.method, p.api_path)),
  )
  const toggleableIds = toggleablePerms.map((p) => p._id)
  const getPermIds = toggleablePerms
    .filter((p) => (p.method || 'GET').toUpperCase() === 'GET')
    .map((p) => p._id)
  const selectedInMod = modulePermissions.filter(
    (p) =>
      (isAdminRole && isEssentialAdminPermission(p.method, p.api_path)) || selectedSet.has(p._id),
  ).length
  const isAllToggleableSelected =
    toggleableIds.length > 0 && toggleableIds.every((id) => selectedSet.has(id))
  const isAllGetSelected = getPermIds.length > 0 && getPermIds.every((id) => selectedSet.has(id))
  const completionPercent =
    modulePermissions.length > 0
      ? Math.round((selectedInMod / modulePermissions.length) * 100)
      : 0

  const effectiveExpanded = isFocusedMode || isExpanded

  return (
    <div
      id={`role-module-${moduleName}`}
      className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-xs scroll-mt-6"
    >
      <div className="px-4 sm:px-5 py-3.5 bg-gradient-to-r from-slate-50/90 via-white to-slate-50/60 dark:from-slate-800/70 dark:via-slate-900 dark:to-slate-900 select-none space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onToggleExpand}
            className="flex items-center gap-3 text-left flex-1 min-w-0 cursor-pointer group"
          >
            <div
              className={`w-9 h-9 rounded-2xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 ${meta.iconBgClass} ${meta.iconTextClass}`}
            >
              <ModuleIcon className="w-4.5 h-4.5" />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                {!isFocusedMode &&
                  (effectiveExpanded ? (
                    <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                  ) : (
                    <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                  ))}
                <span className="font-extrabold text-sm text-slate-900 dark:text-slate-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors truncate">
                  {meta.shortLabel}
                </span>
                <span className="px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[10px] font-mono font-bold text-slate-500 dark:text-slate-400 hidden sm:inline">
                  {moduleName}
                </span>
                <span
                  className={`text-[11px] font-mono font-extrabold px-2.5 py-0.5 rounded-full border ${
                    selectedInMod === modulePermissions.length
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30'
                      : selectedInMod > 0
                        ? 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30'
                        : 'bg-slate-100 text-slate-500 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700'
                  }`}
                >
                  {selectedInMod}/{modulePermissions.length}
                </span>
              </div>
            </div>
          </button>

          {toggleableIds.length > 0 && (
            <div className="flex items-center gap-2.5 shrink-0">
              {getPermIds.length > 0 && getPermIds.length < toggleableIds.length && (
                <button
                  type="button"
                  onClick={onToggleModuleReadOnly}
                  title={tUi('Bật hoặc tắt nhanh tất cả quyền GET (chỉ xem) trong phân hệ này')}
                  className={`inline-flex items-center gap-1 h-7 px-2.5 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                    isAllGetSelected
                      ? 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/30'
                      : 'bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-blue-300 hover:text-blue-600 dark:hover:text-blue-400'
                  }`}
                >
                  <Eye className="w-3 h-3" />
                  <span>{tUi('Chỉ xem (GET)')}</span>
                </button>
              )}

              <div className="flex items-center gap-2 pl-2 border-l border-slate-200 dark:border-slate-700">
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 hidden sm:inline">
                  {isAllToggleableSelected ? tUi('Bỏ hết') : tUi('Chọn hết')}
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
            </div>
          )}
        </div>

        <div className="h-1 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              selectedInMod === modulePermissions.length
                ? 'bg-emerald-500'
                : 'bg-gradient-to-r from-indigo-500 to-violet-500'
            }`}
            style={{ width: `${completionPercent}%` }}
          />
        </div>
      </div>

      {effectiveExpanded && (
        <div className="p-4 grid grid-cols-1 xl:grid-cols-2 gap-2.5 bg-slate-50/40 dark:bg-slate-950/30 border-t border-slate-100 dark:border-slate-800/80">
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
                    ? tUi('Quyền quản trị thiết yếu của hệ thống — luôn được bảo vệ cho vai trò ADMIN')
                    : perm.description || perm.api_path || undefined
                }
                className={`group relative flex items-start justify-between gap-3 p-3.5 rounded-2xl border transition-all select-none ${
                  essentialLocked
                    ? 'bg-indigo-50/60 dark:bg-indigo-950/25 border-indigo-200/90 dark:border-indigo-800/60 opacity-90 cursor-not-allowed'
                    : isChecked
                      ? 'bg-white dark:bg-slate-900 border-indigo-300/90 dark:border-indigo-500/45 shadow-xs shadow-indigo-500/5 ring-1 ring-indigo-500/10 cursor-pointer'
                      : 'bg-white dark:bg-slate-900/70 border-slate-200/80 dark:border-slate-800 hover:border-indigo-200 dark:hover:border-slate-700 hover:bg-white dark:hover:bg-slate-900 cursor-pointer'
                }`}
              >
                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span
                      className={`text-xs font-bold leading-snug ${
                        isChecked
                          ? 'text-slate-900 dark:text-white'
                          : 'text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {perm.name}
                    </span>
                    {essentialLocked && (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[9px] font-bold bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                        <Lock className="w-2.5 h-2.5" />
                        {tUi('Thiết yếu')}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`px-1.5 py-0.5 rounded-md text-[9px] font-mono font-black border shrink-0 ${getMethodBadgeClass(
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

                <button
                  type="button"
                  disabled={essentialLocked}
                  onClick={(e) => {
                    e.stopPropagation()
                    if (!essentialLocked) onTogglePerm(perm._id)
                  }}
                  aria-label={perm.name}
                  className={`relative inline-flex h-5 w-9 shrink-0 rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none mt-0.5 ${
                    essentialLocked
                      ? 'bg-indigo-600/80 cursor-not-allowed'
                      : isChecked
                        ? 'bg-indigo-600 cursor-pointer'
                        : 'bg-slate-200 dark:bg-slate-700 group-hover:bg-slate-300 dark:group-hover:bg-slate-600 cursor-pointer'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-xs ring-0 transition duration-200 ease-in-out ${
                      isChecked ? 'translate-x-4' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

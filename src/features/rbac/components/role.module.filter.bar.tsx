// Thanh công cụ tìm kiếm, lọc HTTP Method, trạng thái cấp quyền và danh sách phân hệ đầy đủ trên trang cấu hình vai trò.

import { Search, ChevronsDownUp, ChevronsUpDown, Layers, X } from 'lucide-react'
import { RBAC_MODULE_LABELS } from '@/features/rbac/constants/rbac.constants'
import type { PermissionSelectionFilter } from '@/features/rbac/components/role.module.permission.group'

export interface RoleModuleSummary {
  moduleName: string
  selectedCount: number
  totalCount: number
}

interface RoleModuleFilterBarProps {
  permFilter: string
  methodFilter: string
  selectionFilter: PermissionSelectionFilter
  activeModuleFilter: string
  allExpanded: boolean
  selectedCount: number
  totalAssignableCount: number
  moduleSummaries: RoleModuleSummary[]
  onPermFilterChange: (val: string) => void
  onMethodFilterChange: (method: string) => void
  onSelectionFilterChange: (filter: PermissionSelectionFilter) => void
  onModuleFilterChange: (mod: string) => void
  onToggleExpandAll: () => void
}

const HTTP_METHOD_FILTERS = ['ALL', 'GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const

const formatShortModuleLabel = (moduleName: string): string => {
  const full = RBAC_MODULE_LABELS[moduleName] || moduleName
  return full.replace(/\s*\([^)]+\)\s*$/, '').trim()
}

export function RoleModuleFilterBar({
  permFilter,
  methodFilter,
  selectionFilter,
  activeModuleFilter,
  allExpanded,
  selectedCount,
  totalAssignableCount,
  moduleSummaries,
  onPermFilterChange,
  onMethodFilterChange,
  onSelectionFilterChange,
  onModuleFilterChange,
  onToggleExpandAll,
}: RoleModuleFilterBarProps) {
  return (
    <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3.5">
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={permFilter}
            onChange={(e) => onPermFilterChange(e.target.value)}
            placeholder="Tìm nhanh theo tên quyền, endpoint API hoặc phân hệ..."
            className="w-full h-10 pl-10 pr-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs sm:text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all"
          />
          {permFilter && (
            <button
              type="button"
              onClick={() => onPermFilterChange('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={onToggleExpandAll}
          className="inline-flex items-center justify-center gap-1.5 h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer shrink-0"
        >
          {allExpanded ? (
            <>
              <ChevronsDownUp className="w-4 h-4" />
              <span>Thu gọn hết</span>
            </>
          ) : (
            <>
              <ChevronsUpDown className="w-4 h-4" />
              <span>Mở rộng hết</span>
            </>
          )}
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 flex-wrap">
          {HTTP_METHOD_FILTERS.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => onMethodFilterChange(m)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                methodFilter === m
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              {m === 'ALL' ? 'Tất cả Method' : m}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-950 p-1 rounded-xl border border-slate-200 dark:border-slate-800">
          {(
            [
              { key: 'ALL', label: 'Tất cả' },
              { key: 'SELECTED', label: 'Đã cấp' },
              { key: 'UNSELECTED', label: 'Chưa cấp' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => onSelectionFilterChange(opt.key)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                selectionFilter === opt.key
                  ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-2xs'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1.5 uppercase tracking-wider">
            <Layers className="w-3.5 h-3.5 text-indigo-500" />
            <span>Phân hệ ({moduleSummaries.length})</span>
          </span>
          {activeModuleFilter !== 'ALL' && (
            <button
              type="button"
              onClick={() => onModuleFilterChange('ALL')}
              className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
            >
              Xem tất cả phân hệ
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => onModuleFilterChange('ALL')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
              activeModuleFilter === 'ALL'
                ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                : 'bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
            }`}
          >
            <span>Tất cả</span>
            <span
              className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                activeModuleFilter === 'ALL'
                  ? 'bg-white/20 text-white'
                  : 'bg-slate-200/80 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {selectedCount}/{totalAssignableCount}
            </span>
          </button>

          {moduleSummaries.map((item) => {
            const isSelectedMod = activeModuleFilter === item.moduleName
            const fullLabel = RBAC_MODULE_LABELS[item.moduleName] || item.moduleName
            const shortLabel = formatShortModuleLabel(item.moduleName)
            const isFullGranted =
              item.selectedCount === item.totalCount && item.totalCount > 0

            return (
              <button
                key={item.moduleName}
                type="button"
                title={fullLabel}
                onClick={() => onModuleFilterChange(item.moduleName)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                  isSelectedMod
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                    : 'bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700'
                }`}
              >
                <span>{shortLabel}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                    isSelectedMod
                      ? 'bg-white/20 text-white'
                      : isFullGranted
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                        : item.selectedCount > 0
                          ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300'
                          : 'bg-slate-200/80 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {item.selectedCount}/{item.totalCount}
                </span>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

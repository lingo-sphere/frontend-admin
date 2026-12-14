// Thanh công cụ tìm kiếm, lọc HTTP Method và trạng thái cấp quyền tinh gọn cho ma trận quyền hạn.

import { Search, ChevronsDownUp, ChevronsUpDown, X } from 'lucide-react'
import type { PermissionSelectionFilter } from '@/features/rbac/components/role.module.permission.group'
import { tUi, useUiLanguage } from '@/i18n/ui.text'

interface RoleModuleFilterBarProps {
  permFilter: string
  methodFilter: string
  selectionFilter: PermissionSelectionFilter
  showExpandToggle: boolean
  allExpanded: boolean
  matchedCount: number
  onPermFilterChange: (val: string) => void
  onMethodFilterChange: (method: string) => void
  onSelectionFilterChange: (filter: PermissionSelectionFilter) => void
  onToggleExpandAll: () => void
}

const HTTP_METHOD_FILTERS = ['ALL', 'GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const

const getActiveMethodStyle = (method: string): string => {
  switch (method) {
    case 'GET':
      return 'bg-blue-600 text-white border-blue-600 shadow-xs shadow-blue-500/25'
    case 'POST':
      return 'bg-emerald-600 text-white border-emerald-600 shadow-xs shadow-emerald-500/25'
    case 'PUT':
    case 'PATCH':
      return 'bg-amber-500 text-white border-amber-500 shadow-xs shadow-amber-500/25'
    case 'DELETE':
      return 'bg-rose-600 text-white border-rose-600 shadow-xs shadow-rose-500/25'
    case 'ALL':
    default:
      return 'bg-indigo-600 text-white border-indigo-600 shadow-xs shadow-indigo-500/25'
  }
}

export function RoleModuleFilterBar({
  permFilter,
  methodFilter,
  selectionFilter,
  showExpandToggle,
  allExpanded,
  matchedCount,
  onPermFilterChange,
  onMethodFilterChange,
  onSelectionFilterChange,
  onToggleExpandAll,
}: RoleModuleFilterBarProps) {
  useUiLanguage()
  return (
    <div className="p-4 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={permFilter}
            onChange={(e) => onPermFilterChange(e.target.value)}
            placeholder={tUi('Tìm nhanh theo tên quyền, đường dẫn /api/... hoặc mô tả...')}
            className="w-full h-10 pl-10 pr-24 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950 focus:bg-white dark:focus:bg-slate-950 text-xs sm:text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 transition-all"
          />
          <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
            <span className="px-2 py-0.5 rounded-md bg-slate-200/70 dark:bg-slate-800 text-[10px] font-bold text-slate-600 dark:text-slate-300">
              {matchedCount} {tUi('quyền')}
            </span>
            {permFilter && (
              <button
                type="button"
                onClick={() => onPermFilterChange('')}
                className="p-0.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {showExpandToggle && (
          <button
            type="button"
            onClick={onToggleExpandAll}
            className="inline-flex items-center justify-center gap-1.5 h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer shrink-0"
          >
            {allExpanded ? (
              <>
                <ChevronsDownUp className="w-4 h-4" />
                <span>{tUi('Thu gọn hết')}</span>
              </>
            ) : (
              <>
                <ChevronsUpDown className="w-4 h-4" />
                <span>{tUi('Mở rộng hết')}</span>
              </>
            )}
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-1.5 flex-wrap">
          {HTTP_METHOD_FILTERS.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => onMethodFilterChange(m)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-extrabold border transition-all cursor-pointer ${
                methodFilter === m
                  ? getActiveMethodStyle(m)
                  : 'bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              {m === 'ALL' ? tUi('Tất cả Method') : m}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 bg-slate-100/90 dark:bg-slate-950 p-1 rounded-xl border border-slate-200/90 dark:border-slate-800">
          {(
            [
              { key: 'ALL', label: tUi('Tất cả') },
              { key: 'SELECTED', label: tUi('Đã cấp') },
              { key: 'UNSELECTED', label: tUi('Chưa cấp') },
            ] as const
          ).map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => onSelectionFilterChange(opt.key)}
              className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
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
    </div>
  )
}

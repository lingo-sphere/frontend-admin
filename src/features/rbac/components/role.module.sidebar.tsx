// Thanh điều hướng danh mục phân hệ dạng cột dọc có nhóm nghiệp vụ, icon và thanh tiến độ trực quan.

import { useMemo, useState } from 'react'
import { LayoutGrid, Search, X, CheckCircle2 } from 'lucide-react'
import { RBAC_DOMAIN_GROUPS, getRbacModuleMeta } from '@/features/rbac/constants/rbac.module.meta'
import { RBAC_MODULE_LABELS } from '@/features/rbac/constants/rbac.constants'
import { tUi, useUiLanguage } from '@/i18n/ui.text'

export interface RoleModuleSummary {
  moduleName: string
  selectedCount: number
  totalCount: number
}

interface RoleModuleSidebarProps {
  activeModuleFilter: string
  selectedCount: number
  totalAssignableCount: number
  moduleSummaries: RoleModuleSummary[]
  onModuleFilterChange: (mod: string) => void
}

export function RoleModuleSidebar({
  activeModuleFilter,
  selectedCount,
  totalAssignableCount,
  moduleSummaries,
  onModuleFilterChange,
}: RoleModuleSidebarProps) {
  useUiLanguage()
  const [moduleSearch, setModuleSearch] = useState('')

  const totalRatio =
    totalAssignableCount > 0 ? Math.round((selectedCount / totalAssignableCount) * 100) : 0

  const groupedDomains = useMemo(() => {
    const query = moduleSearch.trim().toLowerCase()
    const summaryMap = new Map<string, RoleModuleSummary>(
      moduleSummaries.map((item) => [item.moduleName.toUpperCase(), item]),
    )

    const assignedModules = new Set<string>()
    const groups: Array<{ id: string; label: string; items: RoleModuleSummary[] }> = []

    const matchesSearch = (modName: string) => {
      if (!query) return true
      const meta = getRbacModuleMeta(modName)
      const fullLabel = (RBAC_MODULE_LABELS[modName] || '').toLowerCase()
      return (
        meta.shortLabel.toLowerCase().includes(query) ||
        fullLabel.includes(query) ||
        modName.toLowerCase().includes(query)
      )
    }

    for (const domain of RBAC_DOMAIN_GROUPS) {
      const items: RoleModuleSummary[] = []
      for (const modName of domain.modules) {
        const summary = summaryMap.get(modName)
        if (!summary) continue
        assignedModules.add(modName)
        if (matchesSearch(modName)) {
          items.push(summary)
        }
      }
      if (items.length > 0) {
        groups.push({ id: domain.id, label: domain.label, items })
      }
    }

    const otherItems = moduleSummaries.filter(
      (item) => !assignedModules.has(item.moduleName.toUpperCase()) && matchesSearch(item.moduleName),
    )
    if (otherItems.length > 0) {
      groups.push({ id: 'other', label: 'Phân hệ khác', items: otherItems })
    }

    return groups
  }, [moduleSummaries, moduleSearch])

  return (
    <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden flex flex-col">
      <div className="p-4 border-b border-slate-100 dark:border-slate-800 space-y-3 bg-gradient-to-b from-slate-50/80 to-white dark:from-slate-800/40 dark:to-slate-900">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm shadow-indigo-500/30">
              <LayoutGrid className="w-3.5 h-3.5" />
            </div>
            <div>
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-800 dark:text-slate-100">
                {tUi('Phân hệ nghiệp vụ')}
              </h3>
              <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                {moduleSummaries.length} {tUi('nhóm chức năng API')}
              </p>
            </div>
          </div>

          {activeModuleFilter !== 'ALL' && (
            <button
              type="button"
              onClick={() => onModuleFilterChange('ALL')}
              className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
            >
              {tUi('Xem tất cả')}
            </button>
          )}
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={moduleSearch}
            onChange={(e) => setModuleSearch(e.target.value)}
            placeholder={tUi('Lọc nhanh phân hệ...')}
            className="w-full h-9 pl-8.5 pr-8 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 transition-all"
          />
          {moduleSearch && (
            <button
              type="button"
              onClick={() => setModuleSearch('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      <div className="p-2.5 border-b border-slate-100 dark:border-slate-800">
        <button
          type="button"
          onClick={() => onModuleFilterChange('ALL')}
          className={`w-full p-3 rounded-2xl text-left transition-all cursor-pointer group ${
            activeModuleFilter === 'ALL'
              ? 'bg-gradient-to-r from-indigo-600 via-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-600/20'
              : 'bg-slate-50/80 dark:bg-slate-950/60 hover:bg-slate-100/90 dark:hover:bg-slate-800/70 text-slate-800 dark:text-slate-100 border border-slate-200/70 dark:border-slate-800'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                  activeModuleFilter === 'ALL'
                    ? 'bg-white/20 text-white'
                    : 'bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400'
                }`}
              >
                <LayoutGrid className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-extrabold truncate">{tUi('Tất cả phân hệ')}</p>
                <p
                  className={`text-[10px] font-medium ${
                    activeModuleFilter === 'ALL'
                      ? 'text-indigo-100'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {tUi('Đang cấp')} {totalRatio}{tUi('% tổng quyền')}
                </p>
              </div>
            </div>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-extrabold shrink-0 ${
                activeModuleFilter === 'ALL'
                  ? 'bg-white/20 text-white'
                  : 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 border border-slate-200/80 dark:border-slate-700'
              }`}
            >
              {selectedCount}/{totalAssignableCount}
            </span>
          </div>

          <div
            className={`mt-2.5 h-1.5 w-full rounded-full overflow-hidden ${
              activeModuleFilter === 'ALL' ? 'bg-black/20' : 'bg-slate-200 dark:bg-slate-800'
            }`}
          >
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                activeModuleFilter === 'ALL'
                  ? 'bg-white'
                  : 'bg-gradient-to-r from-indigo-500 to-violet-500'
              }`}
              style={{ width: `${totalRatio}%` }}
            />
          </div>
        </button>
      </div>

      <div className="p-2.5 space-y-4 overflow-y-auto max-h-[calc(100vh-300px)] min-h-[260px]">
        {groupedDomains.length === 0 ? (
          <div className="py-10 px-3 text-center text-xs text-slate-400 dark:text-slate-500">
            {tUi('Không tìm thấy phân hệ phù hợp')}
          </div>
        ) : (
          groupedDomains.map((domain) => (
            <div key={domain.id} className="space-y-1">
              <p className="px-2.5 pt-1 pb-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                {domain.label}
              </p>

              {domain.items.map((item) => {
                const isSelectedMod = activeModuleFilter === item.moduleName
                const meta = getRbacModuleMeta(item.moduleName)
                const Icon = meta.icon
                const ratio =
                  item.totalCount > 0
                    ? Math.round((item.selectedCount / item.totalCount) * 100)
                    : 0
                const isFull = item.totalCount > 0 && item.selectedCount === item.totalCount
                const hasSome = item.selectedCount > 0

                return (
                  <button
                    key={item.moduleName}
                    type="button"
                    title={RBAC_MODULE_LABELS[item.moduleName] || meta.shortLabel}
                    onClick={() => onModuleFilterChange(item.moduleName)}
                    className={`w-full px-2.5 py-2 rounded-2xl text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                      isSelectedMod
                        ? 'bg-indigo-50 dark:bg-indigo-500/15 ring-1 ring-indigo-500/40 dark:ring-indigo-400/40 shadow-2xs'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-transform ${
                        isSelectedMod
                          ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-500/30 scale-105'
                          : `${meta.iconBgClass} ${meta.iconTextClass}`
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>

                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-xs font-bold truncate ${
                            isSelectedMod
                              ? 'text-indigo-700 dark:text-indigo-300'
                              : 'text-slate-700 dark:text-slate-200'
                          }`}
                        >
                          {meta.shortLabel}
                        </span>
                        <span
                          className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[10px] font-mono font-bold shrink-0 ${
                            isSelectedMod
                              ? 'bg-indigo-600 text-white'
                              : isFull
                                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                                : hasSome
                                  ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300'
                                  : 'bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500'
                          }`}
                        >
                          {isFull && !isSelectedMod && (
                            <CheckCircle2 className="w-2.5 h-2.5 shrink-0" />
                          )}
                          <span>
                            {item.selectedCount}/{item.totalCount}
                          </span>
                        </span>
                      </div>

                      <div className="h-1 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            isFull
                              ? 'bg-emerald-500'
                              : hasSome
                                ? 'bg-indigo-500'
                                : 'bg-transparent'
                          }`}
                          style={{ width: `${ratio}%` }}
                        />
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>
          ))
        )}
      </div>
    </div>
  )
}

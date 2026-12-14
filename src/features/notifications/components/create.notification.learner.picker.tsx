// Component giao diện tìm kiếm và chọn danh sách học viên cho thông báo đích danh.

import { Search, CheckSquare, Square, Loader2 } from 'lucide-react'
import type { UserProfile } from '@/features/users/schemas/user.schema'
import { resolveMediaUrl } from '@/lib/media.utils'
import { tUi, useUiLanguage } from '@/i18n/ui.text'

interface CreateNotificationLearnerPickerProps {
  filteredLearners: UserProfile[]
  selectedLearnerIds: string[]
  learnerSearchTerm: string
  isLoadingLearners: boolean
  isAllFilteredSelected: boolean
  onSearchChange: (value: string) => void
  onToggleSelectAll: () => void
  onToggleSelectLearner: (userId: string) => void
}

export function CreateNotificationLearnerPicker({
  filteredLearners,
  selectedLearnerIds,
  learnerSearchTerm,
  isLoadingLearners,
  isAllFilteredSelected,
  onSearchChange,
  onToggleSelectAll,
  onToggleSelectLearner,
}: CreateNotificationLearnerPickerProps) {
  useUiLanguage()
  return (
    <div className="pt-3 space-y-3 rounded-2xl p-4 bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleSelectAll}
            className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer transition-colors"
          >
            {isAllFilteredSelected ? (
              <CheckSquare className="w-4 h-4 text-indigo-600" />
            ) : (
              <Square className="w-4 h-4 text-slate-400" />
            )}
            <span>
              {isAllFilteredSelected ? tUi('Bỏ chọn tất cả') : tUi('Chọn tất cả ({{v0}})', { v0: filteredLearners.length })}
            </span>
          </button>
        </div>

        {selectedLearnerIds.length > 0 && (
          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20">
            {tUi('Đã chọn:')} {selectedLearnerIds.length} {tUi('học viên')}
          </span>
        )}
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input
          type="text"
          placeholder={tUi('Tìm theo tên học viên hoặc email...')}
          value={learnerSearchTerm}
          onChange={(e) => onSearchChange(e.target.value)}
          className="w-full h-9.5 pl-9 pr-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
        />
      </div>

      <div className="max-h-56 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
        {isLoadingLearners ? (
          <div className="p-4 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-indigo-500" />
            <span>{tUi('Đang tải danh sách học viên...')}</span>
          </div>
        ) : filteredLearners.length === 0 ? (
          <div className="p-4 text-center text-xs text-slate-400">
            {tUi('Không tìm thấy học viên nào phù hợp')}
          </div>
        ) : (
          filteredLearners.map((learner) => {
            const uid = learner.user_id
            const isSelected = selectedLearnerIds.includes(uid)
            const displayName = learner.full_name?.trim() || learner.email || tUi('Học viên')
            const avatarSrc = resolveMediaUrl(learner.avatar_url)
            return (
              <button
                key={uid}
                type="button"
                onClick={() => onToggleSelectLearner(uid)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-left transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-indigo-50/70 dark:bg-indigo-950/40'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                }`}
              >
                {isSelected ? (
                  <CheckSquare className="w-4 h-4 text-indigo-600 shrink-0" />
                ) : (
                  <Square className="w-4 h-4 text-slate-400 shrink-0" />
                )}
                <div className="relative w-7 h-7 rounded-full bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 flex items-center justify-center text-[11px] font-bold shrink-0 overflow-hidden">
                  <span>{displayName.slice(0, 2).toUpperCase()}</span>
                  {avatarSrc ? (
                    <img
                      src={avatarSrc}
                      alt={displayName}
                      className="absolute inset-0 w-full h-full object-cover"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none'
                      }}
                    />
                  ) : null}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
                    {displayName}
                  </p>
                  {learner.email && (
                    <p className="text-[11px] text-slate-400 dark:text-slate-500 truncate">
                      {learner.email}
                    </p>
                  )}
                </div>
              </button>
            )
          })
        )}
      </div>
    </div>
  )
}

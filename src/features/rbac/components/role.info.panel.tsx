// Bảng thông tin cấu hình vai trò, tiến độ phân quyền và cảnh báo phạm vi ảnh hưởng tài khoản.

import { ShieldCheck, AlertTriangle, Users, X, RotateCcw } from 'lucide-react'

interface RoleInfoPanelProps {
  name: string
  description: string
  isActive: boolean
  isEditing: boolean
  isSystemRole: boolean
  isAdminRole: boolean
  affectedUserCount: number
  selectedCount: number
  totalAssignableCount: number
  addedCount: number
  removedCount: number
  hasUnsavedChanges: boolean
  onNameChange: (val: string) => void
  onDescriptionChange: (val: string) => void
  onToggleActive: () => void
  onResetChanges: () => void
}

export function RoleInfoPanel({
  name,
  description,
  isActive,
  isEditing,
  isSystemRole,
  isAdminRole,
  affectedUserCount,
  selectedCount,
  totalAssignableCount,
  addedCount,
  removedCount,
  hasUnsavedChanges,
  onNameChange,
  onDescriptionChange,
  onToggleActive,
  onResetChanges,
}: RoleInfoPanelProps) {
  const progressPercent =
    totalAssignableCount > 0 ? Math.round((selectedCount / totalAssignableCount) * 100) : 0

  return (
    <div className="space-y-4">
      <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-3.5 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Thông Tin Vai Trò
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Định danh vai trò và trạng thái hiệu lực
              </p>
            </div>
          </div>
          {isSystemRole && (
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-500/20">
              Hệ thống
            </span>
          )}
        </div>

        <div className="space-y-3.5">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
              <span className="text-rose-500">*</span> Tên Role (Mã định danh)
            </label>
            <div className="relative">
              <input
                type="text"
                value={name}
                readOnly={isSystemRole}
                onChange={(e) => onNameChange(e.target.value)}
                placeholder="VD: CONTENT_EDITOR, TEACHING_ASSISTANT"
                required
                className={`w-full h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold uppercase focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all placeholder:text-slate-400 placeholder:normal-case ${
                  isSystemRole
                    ? 'bg-slate-100 dark:bg-slate-800/70 text-slate-500 dark:text-slate-400 cursor-not-allowed'
                    : 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100'
                }`}
              />
              {name && !isSystemRole && (
                <button
                  type="button"
                  onClick={() => onNameChange('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
              <span className="text-rose-500">*</span> Miêu tả phạm vi vai trò
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => onDescriptionChange(e.target.value)}
              placeholder="VD: Quản lý khóa học, bài tập luyện tập và chấm điểm bài nộp của học viên"
              required
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs sm:text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all resize-none placeholder:text-slate-400"
            />
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
            <div>
              <p className="text-xs font-bold text-slate-700 dark:text-slate-300">Trạng thái hoạt động</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {isAdminRole
                  ? 'Vai trò ADMIN luôn hoạt động'
                  : 'Tắt vai trò sẽ tạm dừng toàn bộ quyền kế thừa'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onToggleActive}
                disabled={isAdminRole}
                className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                  isAdminRole ? 'cursor-not-allowed opacity-70' : 'cursor-pointer'
                } ${isActive ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-slate-700'}`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                    isActive ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  isActive
                    ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/20'
                    : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400 border border-slate-200 dark:border-slate-700'
                }`}
              >
                {isActive ? 'ACTIVE' : 'INACTIVE'}
              </span>
            </div>
          </div>
        </div>

        <div className="pt-3.5 border-t border-slate-100 dark:border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-600 dark:text-slate-300">Tỷ lệ quyền đã cấp</span>
            <span className="font-bold text-indigo-600 dark:text-indigo-400">
              {selectedCount} / {totalAssignableCount} ({progressPercent}%)
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-blue-500 transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          {hasUnsavedChanges && (
            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-amber-50 text-amber-800 dark:bg-amber-500/10 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30">
                <span>Chưa lưu</span>
                {(addedCount > 0 || removedCount > 0) && (
                  <span>
                    ({addedCount > 0 ? `+${addedCount}` : ''}
                    {addedCount > 0 && removedCount > 0 ? ' / ' : ''}
                    {removedCount > 0 ? `-${removedCount}` : ''})
                  </span>
                )}
              </span>
              {isEditing && (
                <button
                  type="button"
                  onClick={onResetChanges}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Hoàn tác</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {isEditing && (
        <div className="flex items-start gap-3 p-4 rounded-2xl bg-amber-50/90 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 text-amber-900 dark:text-amber-200 text-xs">
          <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-bold flex items-center gap-2 flex-wrap">
              <span>Ảnh hưởng phạm vi toàn Role</span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-200/70 dark:bg-amber-500/20 text-[10px] font-bold">
                <Users className="w-3 h-3" />
                {affectedUserCount} tài khoản
              </span>
            </p>
            <p className="text-[11px] opacity-90 leading-relaxed">
              Mọi thay đổi quyền của vai trò <strong>{name || 'này'}</strong> sẽ áp dụng ngay cho toàn bộ {affectedUserCount} tài khoản thuộc vai trò ở cả Backend và giao diện sau khi lưu.
            </p>
          </div>
        </div>
      )}
    </div>
  )
}

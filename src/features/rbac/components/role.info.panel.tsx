// Banner cấu hình định danh vai trò, thống kê độ phủ quyền theo HTTP Method và cảnh báo phạm vi ảnh hưởng.

import { ShieldCheck, AlertTriangle, Users, X, RotateCcw, Lock } from 'lucide-react'
import { tUi, useUiLanguage } from '@/i18n/ui.text'

export interface RoleMethodBreakdown {
  GET: number
  POST: number
  PUT_PATCH: number
  DELETE: number
}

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
  grantedModuleCount: number
  totalModuleCount: number
  methodBreakdown: RoleMethodBreakdown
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
  grantedModuleCount,
  totalModuleCount,
  methodBreakdown,
  addedCount,
  removedCount,
  hasUnsavedChanges,
  onNameChange,
  onDescriptionChange,
  onToggleActive,
  onResetChanges,
}: RoleInfoPanelProps) {
  useUiLanguage()
  const progressPercent =
    totalAssignableCount > 0 ? Math.round((selectedCount / totalAssignableCount) * 100) : 0

  const ringRadius = 26
  const ringCircumference = 2 * Math.PI * ringRadius
  const ringOffset = ringCircumference - (progressPercent / 100) * ringCircumference

  return (
    <div className="relative rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
      <div className="h-1 w-full bg-gradient-to-r from-indigo-600 via-violet-500 to-sky-500" />

      <div className="relative p-5 sm:p-6">
        <div className="pointer-events-none absolute -top-20 -right-20 w-64 h-64 rounded-full bg-indigo-500/6 dark:bg-indigo-500/10 blur-3xl" />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <div className="lg:col-span-7 xl:col-span-8 flex flex-col justify-between gap-4">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-start">
              <div className="md:col-span-7 space-y-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1">
                    <span className="text-rose-500">*</span> {tUi('Mã định danh Vai trò')}
                  </span>
                  {isSystemRole && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold normal-case tracking-normal bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-500/25">
                      <Lock className="w-2.5 h-2.5" />
                      {tUi('Hệ thống')}
                    </span>
                  )}
                </label>
                <div className="relative">
                  <ShieldCheck className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-indigo-500" />
                  <input
                    type="text"
                    value={name}
                    readOnly={isSystemRole}
                    onChange={(e) => onNameChange(e.target.value)}
                    placeholder="VD: CONTENT_EDITOR, TEACHING_ASSISTANT"
                    required
                    className={`w-full h-11 pl-10 pr-9 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-extrabold font-mono uppercase tracking-wide focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all placeholder:text-slate-400 placeholder:normal-case placeholder:font-sans placeholder:font-normal ${
                      isSystemRole
                        ? 'bg-slate-100/90 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 cursor-not-allowed'
                        : 'bg-slate-50/50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:bg-white dark:focus:bg-slate-950'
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

              <div className="md:col-span-5 space-y-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 block">
                  {tUi('Trạng thái hiệu lực')}
                </span>
                <div className="h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-950/60 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        isActive ? 'bg-emerald-500 shadow-xs shadow-emerald-500/60' : 'bg-slate-400'
                      }`}
                    />
                    <span
                      className={`text-xs font-extrabold truncate ${
                        isActive
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {isActive ? tUi('Đang hoạt động') : tUi('Tạm vô hiệu hóa')}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={onToggleActive}
                    disabled={isAdminRole}
                    aria-label={tUi('Chuyển trạng thái hoạt động vai trò')}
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
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 flex items-center gap-1">
                <span className="text-rose-500">*</span> {tUi('Miêu tả phạm vi công việc của vai trò')}
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => onDescriptionChange(e.target.value)}
                placeholder={tUi('VD: Biên tập khóa học, ngân hàng đề thi TOEIC, chấm điểm và hỗ trợ học viên')}
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-950 focus:bg-white dark:focus:bg-slate-950 text-xs sm:text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all resize-none placeholder:text-slate-400"
              />
            </div>

            {isEditing && (
              <div className="flex flex-wrap items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-2xl bg-amber-50/85 dark:bg-amber-500/10 border border-amber-200/90 dark:border-amber-500/25 text-amber-900 dark:text-amber-200 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                  <p className="text-[11px] leading-snug">
                    {tUi('Mọi thay đổi của vai trò')} <strong>{name || tUi('này')}</strong> {tUi('sẽ áp dụng tức thì cho cả Backend & giao diện sau khi lưu.')}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-200/75 dark:bg-amber-500/20 text-[10px] font-extrabold shrink-0">
                  <Users className="w-3 h-3" />
                  {affectedUserCount} {tUi('tài khoản ảnh hưởng')}
                </span>
              </div>
            )}
          </div>

          <div className="lg:col-span-5 xl:col-span-4 rounded-2xl bg-gradient-to-br from-slate-50 via-indigo-50/40 to-violet-50/40 dark:from-slate-950 dark:via-indigo-950/25 dark:to-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 flex flex-col justify-between gap-3.5">
            <div className="flex items-center gap-4">
              <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
                <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64">
                  <defs>
                    <linearGradient id="roleCoverageRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#4f46e5" />
                      <stop offset="100%" stopColor="#7c3aed" />
                    </linearGradient>
                  </defs>
                  <circle
                    cx="32"
                    cy="32"
                    r={ringRadius}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="6"
                    className="text-slate-200/90 dark:text-slate-800"
                  />
                  <circle
                    cx="32"
                    cy="32"
                    r={ringRadius}
                    fill="none"
                    stroke="url(#roleCoverageRingGrad)"
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                    className="transition-all duration-300"
                  />
                </svg>
                <span className="absolute text-xs font-black text-indigo-700 dark:text-indigo-300">
                  {progressPercent}%
                </span>
              </div>

              <div className="flex-1 min-w-0 space-y-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {tUi('Độ phủ quyền hạn')}
                </p>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                    {selectedCount}
                  </span>
                  <span className="text-xs font-bold text-slate-400 dark:text-slate-500">
                    / {totalAssignableCount} {tUi('quyền')}
                  </span>
                </div>
                <p className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                  {tUi('Đang mở')} {grantedModuleCount} / {totalModuleCount} {tUi('phân hệ')}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-1.5 pt-2.5 border-t border-slate-200/70 dark:border-slate-800">
              <div className="px-2 py-1.5 rounded-xl bg-white/90 dark:bg-slate-900/90 border border-blue-200/70 dark:border-blue-500/20 text-center">
                <p className="text-[9px] font-mono font-black text-blue-600 dark:text-blue-400">GET</p>
                <p className="text-xs font-black text-slate-800 dark:text-slate-100">{methodBreakdown.GET}</p>
              </div>
              <div className="px-2 py-1.5 rounded-xl bg-white/90 dark:bg-slate-900/90 border border-emerald-200/70 dark:border-emerald-500/20 text-center">
                <p className="text-[9px] font-mono font-black text-emerald-600 dark:text-emerald-400">POST</p>
                <p className="text-xs font-black text-slate-800 dark:text-slate-100">{methodBreakdown.POST}</p>
              </div>
              <div className="px-2 py-1.5 rounded-xl bg-white/90 dark:bg-slate-900/90 border border-amber-200/70 dark:border-amber-500/20 text-center">
                <p className="text-[9px] font-mono font-black text-amber-600 dark:text-amber-400">PUT/PAT</p>
                <p className="text-xs font-black text-slate-800 dark:text-slate-100">{methodBreakdown.PUT_PATCH}</p>
              </div>
              <div className="px-2 py-1.5 rounded-xl bg-white/90 dark:bg-slate-900/90 border border-rose-200/70 dark:border-rose-500/20 text-center">
                <p className="text-[9px] font-mono font-black text-rose-600 dark:text-rose-400">DEL</p>
                <p className="text-xs font-black text-slate-800 dark:text-slate-100">{methodBreakdown.DELETE}</p>
              </div>
            </div>

            {hasUnsavedChanges && (
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-800">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-amber-100/90 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300 border border-amber-300/70 dark:border-amber-500/30">
                  <span>{tUi('Thay đổi')}</span>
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
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold text-slate-600 hover:text-indigo-600 hover:bg-white dark:text-slate-300 dark:hover:text-indigo-400 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>{tUi('Hoàn tác')}</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

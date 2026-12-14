// Component bảng gán vai trò mới trực quan dạng thẻ kèm xem trước chuyển đổi vai trò.

import { useState } from 'react'
import {
  ArrowRight,
  Check,
  GraduationCap,
  KeyRound,
  Loader2,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  User,
  UserCheck,
  X,
} from 'lucide-react'
import type { Role, UserProfile } from '@/types/api.types'
import { SYSTEM_ROLE_NAMES } from '@/features/rbac/utils/rbac.access'
import { getMemberInitials, getRoleVisualStyle } from '@/features/rbac/utils/rbac.role.style'
import { tUi, useUiLanguage } from '@/i18n/ui.text'

interface AssignRolePanelProps {
  selectedUser: UserProfile | null
  onClearSelection: () => void
  roles: Role[]
  assignRoleName: string
  onRoleNameChange: (role: string) => void
  onAssignRole: (e: React.FormEvent) => void
  isAssigning: boolean
  isRolesLoading?: boolean
}

function RoleTypeIcon({ role, className = 'w-4 h-4' }: { role?: string | null; className?: string }) {
  const normalized = (role ?? '').trim().toUpperCase()
  if (normalized === 'ADMIN') return <ShieldAlert className={className} />
  if (normalized === 'INSTRUCTOR') return <GraduationCap className={className} />
  if (normalized === 'STUDENT') return <User className={className} />
  return <Sparkles className={className} />
}

function SelectedMemberAvatar({ user }: { user: UserProfile }) {
  const [imgFailed, setImgFailed] = useState(false)
  const roleStyle = getRoleVisualStyle(user.role)
  const showImage = Boolean(user.avatar_url && !imgFailed)

  if (showImage) {
    return (
      <img
        src={user.avatar_url ?? undefined}
        alt={user.full_name || user.email}
        onError={() => setImgFailed(true)}
        className={`w-12 h-12 rounded-2xl object-cover ring-2 ${roleStyle.avatarRing} shadow-sm shrink-0`}
      />
    )
  }

  return (
    <div
      className={`w-12 h-12 rounded-2xl ${roleStyle.avatarBg} ring-2 ${roleStyle.avatarRing} flex items-center justify-center font-extrabold text-sm shadow-sm shrink-0`}
    >
      {getMemberInitials(user.full_name, user.email)}
    </div>
  )
}

export function AssignRolePanel({
  selectedUser,
  onClearSelection,
  roles,
  assignRoleName,
  onRoleNameChange,
  onAssignRole,
  isAssigning,
  isRolesLoading = false,
}: AssignRolePanelProps) {
  useUiLanguage()
  const activeRoles = roles.filter((r) => r.is_active !== false)
  const currentRoleUpper = (selectedUser?.role ?? '').trim().toUpperCase()
  const nextRoleUpper = assignRoleName.trim().toUpperCase()
  const isSameAsCurrent = Boolean(nextRoleUpper && nextRoleUpper === currentRoleUpper)
  const currentRoleStyle = getRoleVisualStyle(selectedUser?.role)
  const nextRoleStyle = getRoleVisualStyle(assignRoleName)

  return (
    <div className="rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-sm overflow-hidden lg:sticky lg:top-6">
      <div className="h-1.5 w-full bg-gradient-to-r from-indigo-600 via-blue-500 to-violet-500" />

      <div className="p-6 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-50 dark:bg-indigo-500/15 border border-indigo-200/70 dark:border-indigo-500/30 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-100 leading-tight">
                {tUi('Gán vai trò mới')}
              </h3>
              <p className="text-[11.5px] text-slate-500 dark:text-slate-400 mt-0.5">
                {tUi('Thay đổi nhóm quyền kế thừa cho thành viên')}
              </p>
            </div>
          </div>

          {selectedUser && (
            <button
              type="button"
              onClick={onClearSelection}
              disabled={isAssigning}
              className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-50"
              title={tUi('Bỏ chọn thành viên')}
              aria-label={tUi('Bỏ chọn thành viên')}
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {selectedUser ? (
          <form onSubmit={onAssignRole} className="space-y-5">
            <div className="p-4 rounded-2xl bg-gradient-to-br from-slate-50 via-indigo-50/40 to-blue-50/30 dark:from-slate-950 dark:via-indigo-950/25 dark:to-slate-950 border border-indigo-200/60 dark:border-indigo-500/20 space-y-3.5">
              <div className="flex items-center gap-3.5 min-w-0">
                <SelectedMemberAvatar key={selectedUser.avatar_url ?? selectedUser.user_id} user={selectedUser} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-extrabold text-slate-900 dark:text-slate-100 truncate">
                    {selectedUser.full_name || selectedUser.email}
                  </p>
                  <p className="text-[11.5px] text-slate-500 dark:text-slate-400 font-mono truncate mt-0.5">
                    {selectedUser.email}
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200/70 dark:border-slate-800/80 flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  {tUi('Vai trò:')}
                </span>
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold border ${currentRoleStyle.badge}`}
                >
                  <RoleTypeIcon role={selectedUser.role} className="w-3 h-3" />
                  {selectedUser.role || '-'}
                </span>

                {nextRoleUpper && !isSameAsCurrent && (
                  <>
                    <ArrowRight className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold border shadow-2xs ${nextRoleStyle.badge}`}
                    >
                      <RoleTypeIcon role={assignRoleName} className="w-3 h-3" />
                      {assignRoleName}
                    </span>
                  </>
                )}
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  {tUi('Chọn vai trò cần cấp')}
                </label>
                <span className="text-[11px] font-semibold text-slate-400 dark:text-slate-500">
                  {activeRoles.length} {tUi('vai trò khả dụng')}
                </span>
              </div>

              {isRolesLoading && activeRoles.length === 0 ? (
                <div className="space-y-2.5">
                  {[1, 2, 3].map((idx) => (
                    <div
                      key={idx}
                      className="h-16 rounded-2xl bg-slate-100 dark:bg-slate-800/60 animate-pulse"
                    />
                  ))}
                </div>
              ) : (
                <div
                  role="radiogroup"
                  aria-label={tUi('Danh sách vai trò khả dụng')}
                  className="space-y-2 max-h-[290px] overflow-y-auto pr-1"
                >
                  {activeRoles.map((r) => {
                    const permCount = Array.isArray(r.permissions) ? r.permissions.length : 0
                    const isPicked = assignRoleName === r.name
                    const isCurrentUserRole = r.name.trim().toUpperCase() === currentRoleUpper
                    const isSystemRole = SYSTEM_ROLE_NAMES.has(r.name)
                    const style = getRoleVisualStyle(r.name)

                    return (
                      <button
                        key={r._id}
                        type="button"
                        role="radio"
                        aria-checked={isPicked}
                        onClick={() => onRoleNameChange(r.name)}
                        className={`w-full text-left p-3.5 rounded-2xl border transition-all duration-150 cursor-pointer flex items-start gap-3 ${
                          isPicked
                            ? `${style.selectedBorder} ring-2 shadow-xs`
                            : 'border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/70 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50/70 dark:hover:bg-slate-800/40'
                        }`}
                      >
                        <div
                          className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 mt-0.5 ${style.iconBox}`}
                        >
                          <RoleTypeIcon role={r.name} className="w-4 h-4" />
                        </div>

                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                              <span className="text-xs font-extrabold text-slate-900 dark:text-slate-100 truncate">
                                {r.name}
                              </span>
                              {isSystemRole && (
                                <span className="px-1.5 py-0.5 rounded-md text-[9.5px] font-bold bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-500/30">
                                  {tUi('Hệ thống')}
                                </span>
                              )}
                              {isCurrentUserRole && (
                                <span className="px-1.5 py-0.5 rounded-md text-[9.5px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                                  {tUi('Hiện tại')}
                                </span>
                              )}
                            </div>

                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 shrink-0">
                              <KeyRound className="w-2.5 h-2.5" />
                              {permCount} {tUi('quyền')}
                            </span>
                          </div>

                          <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                            {r.description || style.label}
                          </p>
                        </div>

                        <div
                          className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 mt-1 transition-all ${
                            isPicked
                              ? 'border-indigo-600 bg-indigo-600 text-white'
                              : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900'
                          }`}
                        >
                          {isPicked && <Check className="w-3 h-3 stroke-[3]" />}
                        </div>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>

            <div className="p-3 rounded-2xl bg-indigo-50/70 dark:bg-indigo-500/10 border border-indigo-200/60 dark:border-indigo-500/20 flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
              <p className="text-[11px] text-indigo-900/85 dark:text-indigo-200/90 leading-relaxed">
                {tUi('Tài khoản sẽ tự động kế thừa toàn bộ quyền hạn của vai trò được chọn và áp dụng ngay trong phiên làm việc.')}
              </p>
            </div>

            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="submit"
                disabled={isAssigning || !assignRoleName || isSameAsCurrent}
                className="flex-1 h-11 px-4 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white text-xs font-bold shadow-md shadow-indigo-600/20 active:scale-[0.99] transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:shadow-none disabled:cursor-not-allowed cursor-pointer"
              >
                {isAssigning ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{tUi('Đang cập nhật...')}</span>
                  </>
                ) : isSameAsCurrent ? (
                  <span>{tUi('Tài khoản đang giữ vai trò này')}</span>
                ) : (
                  <>
                    <UserCheck className="w-4 h-4" />
                    <span>{tUi('Xác nhận gán vai trò')}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onClearSelection}
                disabled={isAssigning}
                className="h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 hover:bg-slate-100 dark:bg-slate-800/70 dark:hover:bg-slate-800 text-xs font-bold text-slate-600 dark:text-slate-300 transition-colors cursor-pointer disabled:opacity-50"
              >
                {tUi('Hủy')}
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-5">
            <div className="py-7 px-4 rounded-2xl bg-slate-50/90 dark:bg-slate-950/60 border border-dashed border-slate-200 dark:border-slate-800 text-center space-y-3">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-indigo-500/15 to-blue-500/15 dark:from-indigo-500/20 dark:to-blue-500/20 border border-indigo-200/70 dark:border-indigo-500/30 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                <UserCheck className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
                  {tUi('Chưa chọn tài khoản thành viên')}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed max-w-xs mx-auto">
                  {tUi('Nhấp vào một thành viên ở danh sách bên trái để xem vai trò hiện tại và phân quyền mới.')}
                </p>
              </div>
            </div>

            {activeRoles.length > 0 && (
              <div className="space-y-2.5 pt-1">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5 text-indigo-500" />
                    {tUi('Vai trò đang hoạt động')}
                  </span>
                  <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500">
                    {activeRoles.length} {tUi('vai trò')}
                  </span>
                </div>

                <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
                  {activeRoles.map((r) => {
                    const permCount = Array.isArray(r.permissions) ? r.permissions.length : 0
                    const style = getRoleVisualStyle(r.name)
                    return (
                      <div
                        key={r._id}
                        className="p-3 rounded-2xl border border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-950/40 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 ${style.iconBox}`}
                          >
                            <RoleTypeIcon role={r.name} className="w-3.5 h-3.5" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                              {r.name}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                              {r.description || style.label}
                            </p>
                          </div>
                        </div>

                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 shrink-0">
                          <KeyRound className="w-2.5 h-2.5 text-indigo-500" />
                          {permCount} {tUi('quyền')}
                        </span>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

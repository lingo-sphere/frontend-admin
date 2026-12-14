// Bộ chọn vai trò động từ RBAC và trạng thái cho người dùng quản trị.

import { Shield, GraduationCap, CheckCircle2, UserCheck, KeyRound } from 'lucide-react'
import type { Role } from '@/types/api.types'
import { tUi, useUiLanguage } from '@/i18n/ui.text'

interface AdminUserRoleSelectorProps {
  selectedRole: string
  selectedStatus: 'ACTIVE' | 'BLOCKED'
  availableRoles: Role[]
  onRoleChange: (role: string) => void
  onStatusChange: (status: 'ACTIVE' | 'BLOCKED') => void
}

const getRoleTitle = (roleName: string): string => {
  if (roleName === 'ADMIN') return tUi('Quản Trị Viên (ADMIN)')
  if (roleName === 'INSTRUCTOR') return tUi('Giảng Viên (INSTRUCTOR)')
  return roleName
}

export function AdminUserRoleSelector({
  selectedRole,
  selectedStatus,
  availableRoles,
  onRoleChange,
  onStatusChange,
}: AdminUserRoleSelectorProps) {
  useUiLanguage()
  const normalizedSelected = selectedRole.trim().toUpperCase()

  return (
    <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-5 shadow-xs">
      <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-purple-50 dark:bg-purple-950/50 text-purple-600 dark:text-purple-400 flex items-center justify-center">
            <Shield className="w-4.5 h-4.5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {tUi('Vai Trò Kế Thừa Quyền & Trạng Thái')}
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {tUi('Tài khoản tự động kế thừa toàn bộ Permission được cấu hình trong Vai trò (Role) được chọn')}
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <div>
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-2.5">
            {tUi('Chọn vai trò (Role)')}
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {availableRoles.map((role) => {
              const roleName = role.name.toUpperCase()
              const isSelected = normalizedSelected === roleName
              const isAdmin = roleName === 'ADMIN'
              const isInstructor = roleName === 'INSTRUCTOR'
              const permCount = Array.isArray(role.permissions) ? role.permissions.length : 0

              const selectedClass = isAdmin
                ? 'bg-indigo-50/50 dark:bg-indigo-500/10 border-indigo-500 ring-2 ring-indigo-500/20 shadow-xs'
                : isInstructor
                  ? 'bg-teal-50/50 dark:bg-teal-500/10 border-teal-500 ring-2 ring-teal-500/20 shadow-xs'
                  : 'bg-blue-50/50 dark:bg-blue-500/10 border-blue-500 ring-2 ring-blue-500/20 shadow-xs'

              const iconBoxClass = isAdmin
                ? 'bg-indigo-100 dark:bg-indigo-950/80 text-indigo-600 dark:text-indigo-400'
                : isInstructor
                  ? 'bg-teal-100 dark:bg-teal-950/80 text-teal-600 dark:text-teal-400'
                  : 'bg-blue-100 dark:bg-blue-950/80 text-blue-600 dark:text-blue-400'

              return (
                <div
                  key={role._id}
                  onClick={() => onRoleChange(roleName)}
                  className={`relative p-4 rounded-2xl border cursor-pointer transition-all ${
                    isSelected
                      ? selectedClass
                      : 'bg-white dark:bg-slate-950/40 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  {isSelected && (
                    <div
                      className={`absolute top-3 right-3 ${
                        isAdmin
                          ? 'text-indigo-600 dark:text-indigo-400'
                          : isInstructor
                            ? 'text-teal-600 dark:text-teal-400'
                            : 'text-blue-600 dark:text-blue-400'
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                    </div>
                  )}
                  <div className="flex items-center gap-2.5 mb-1.5 pr-6">
                    <div
                      className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${iconBoxClass}`}
                    >
                      {isAdmin ? (
                        <Shield className="w-3.5 h-3.5" />
                      ) : isInstructor ? (
                        <GraduationCap className="w-3.5 h-3.5" />
                      ) : (
                        <UserCheck className="w-3.5 h-3.5" />
                      )}
                    </div>
                    <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                      {getRoleTitle(roleName)}
                    </h4>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed line-clamp-2">
                    {role.description || tUi('Vai trò {{v0}}', { v0: roleName })}
                  </p>
                  <div className="mt-2.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                    <KeyRound className="w-3 h-3" />
                    <span>{permCount} {tUi('quyền kế thừa')}</span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-2.5">
            {tUi('Trạng thái tài khoản')}
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => onStatusChange('ACTIVE')}
              className={`flex items-center gap-3 p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                selectedStatus === 'ACTIVE'
                  ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-500 ring-2 ring-emerald-500/20 shadow-2xs'
                  : 'bg-white dark:bg-slate-950/40 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <span
                className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                  selectedStatus === 'ACTIVE'
                    ? 'border-emerald-600 bg-emerald-600 dark:border-emerald-500 dark:bg-emerald-500'
                    : 'border-slate-300 dark:border-slate-600'
                }`}
              >
                {selectedStatus === 'ACTIVE' && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
              </span>
              <div>
                <p className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                  {tUi('Hoạt động (Active)')}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {tUi('Được phép đăng nhập và thao tác bình thường')}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onStatusChange('BLOCKED')}
              className={`flex items-center gap-3 p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                selectedStatus === 'BLOCKED'
                  ? 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-500 ring-2 ring-rose-500/20 shadow-2xs'
                  : 'bg-white dark:bg-slate-950/40 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <span
                className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                  selectedStatus === 'BLOCKED'
                    ? 'border-rose-600 bg-rose-600 dark:border-rose-500 dark:bg-rose-500'
                    : 'border-slate-300 dark:border-slate-600'
                }`}
              >
                {selectedStatus === 'BLOCKED' && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
              </span>
              <div>
                <p className="text-xs font-bold text-rose-700 dark:text-rose-400">
                  {tUi('Tạm khóa (Blocked)')}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {tUi('Chặn đăng nhập và vô hiệu hóa mọi phiên truy cập')}
                </p>
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// Component danh sách thành viên tích hợp tìm kiếm, lọc nhanh theo vai trò và hiển thị avatar thật.

import { useMemo, useState } from 'react'
import {
  CheckCircle2,
  ChevronRight,
  Crown,
  GraduationCap,
  Loader2,
  Mail,
  Search,
  ShieldAlert,
  Sparkles,
  User,
  Users,
  X,
} from 'lucide-react'
import type { Role, UserProfile } from '@/types/api.types'
import { getMemberInitials, getRoleVisualStyle } from '@/features/rbac/utils/rbac.role.style'
import { tUi, useUiLanguage } from '@/i18n/ui.text'

interface AssignRoleMemberListProps {
  users: UserProfile[]
  roles: Role[]
  userSearch: string
  onUserSearchChange: (val: string) => void
  selectedUser: UserProfile | null
  onSelectUser: (user: UserProfile) => void
  isLoading?: boolean
}

function RoleIcon({ role, className = 'w-3 h-3' }: { role?: string | null; className?: string }) {
  const normalized = (role ?? '').trim().toUpperCase()
  if (normalized === 'ADMIN') return <ShieldAlert className={className} />
  if (normalized === 'INSTRUCTOR') return <GraduationCap className={className} />
  if (normalized === 'STUDENT') return <User className={className} />
  return <Sparkles className={className} />
}

function MemberAvatar({ user }: { user: UserProfile }) {
  useUiLanguage()
  const [imgFailed, setImgFailed] = useState(false)
  const roleStyle = getRoleVisualStyle(user.role)
  const showImage = Boolean(user.avatar_url && !imgFailed)
  const isActive = (user.status ?? 'ACTIVE').toUpperCase() === 'ACTIVE'

  return (
    <div className="relative shrink-0">
      {showImage ? (
        <img
          src={user.avatar_url ?? undefined}
          alt={user.full_name || user.email}
          onError={() => setImgFailed(true)}
          className={`w-11 h-11 rounded-2xl object-cover ring-2 ${roleStyle.avatarRing} shadow-xs`}
        />
      ) : (
        <div
          className={`w-11 h-11 rounded-2xl ${roleStyle.avatarBg} ring-2 ${roleStyle.avatarRing} flex items-center justify-center font-extrabold text-xs tracking-wide shadow-xs`}
        >
          {getMemberInitials(user.full_name, user.email)}
        </div>
      )}
      <span
        title={isActive ? tUi('Đang hoạt động') : tUi('Trạng thái: {{v0}}', { v0: user.status })}
        className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-white dark:border-slate-900 ${
          isActive ? 'bg-emerald-500' : 'bg-rose-500'
        }`}
      />
    </div>
  )
}

export function AssignRoleMemberList({
  users,
  roles,
  userSearch,
  onUserSearchChange,
  selectedUser,
  onSelectUser,
  isLoading = false,
}: AssignRoleMemberListProps) {
  useUiLanguage()
  const [roleFilter, setRoleFilter] = useState<string>('ALL')

  const roleFilterOptions = useMemo(() => {
    const counts = new Map<string, number>()
    for (const u of users) {
      const normalized = (u.role ?? '').trim().toUpperCase()
      if (normalized) {
        counts.set(normalized, (counts.get(normalized) ?? 0) + 1)
      }
    }

    const orderedNames: string[] = []
    const addUnique = (name: string) => {
      const upper = name.trim().toUpperCase()
      if (upper && !orderedNames.includes(upper)) {
        orderedNames.push(upper)
      }
    }

    addUnique('ADMIN')
    addUnique('INSTRUCTOR')
    for (const r of roles) {
      if (r.is_active !== false) addUnique(r.name)
    }
    for (const roleName of counts.keys()) {
      addUnique(roleName)
    }
    addUnique('STUDENT')

    return orderedNames
      .filter((name) => (counts.get(name) ?? 0) > 0)
      .map((name) => ({ name, count: counts.get(name) ?? 0 }))
  }, [users, roles])

  const filteredUsers = useMemo(() => {
    const keyword = userSearch.trim().toLowerCase()
    return users.filter((u) => {
      const matchesKeyword =
        !keyword ||
        u.email.toLowerCase().includes(keyword) ||
        (u.full_name ?? '').toLowerCase().includes(keyword)
      const normalizedRole = (u.role ?? '').trim().toUpperCase()
      const matchesRole = roleFilter === 'ALL' || normalizedRole === roleFilter
      return matchesKeyword && matchesRole
    })
  }, [users, userSearch, roleFilter])

  const hasActiveFilters = Boolean(userSearch.trim()) || roleFilter !== 'ALL'

  return (
    <div className="rounded-3xl bg-white dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden flex flex-col">
      <div className="p-5 border-b border-slate-100 dark:border-slate-800/80 space-y-4 bg-gradient-to-b from-slate-50/70 to-white dark:from-slate-900 dark:to-slate-900/90">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-indigo-50 dark:bg-indigo-500/15 border border-indigo-200/70 dark:border-indigo-500/30 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
              <Users className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 leading-tight">
                {tUi('Danh sách thành viên')}
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {tUi('Chọn một tài khoản để xem và thay đổi vai trò kế thừa')}
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700">
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
            {filteredUsers.length}
            {filteredUsers.length !== users.length ? ` / ${users.length}` : ''} {tUi('tài khoản')}
          </span>
        </div>

        <div className="relative flex items-center gap-2.5 h-11 px-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950/80 border border-slate-200/90 dark:border-slate-800 focus-within:border-indigo-500 focus-within:bg-white dark:focus-within:bg-slate-950 focus-within:ring-4 focus-within:ring-indigo-500/10 transition-all">
          <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0" />
          <input
            type="text"
            value={userSearch}
            onChange={(e) => onUserSearchChange(e.target.value)}
            placeholder={tUi('Tìm kiếm theo họ tên hoặc địa chỉ email...')}
            className="w-full bg-transparent border-0 outline-none placeholder:text-slate-400 dark:placeholder:text-slate-500 p-0 text-xs font-medium text-slate-900 dark:text-slate-100 focus:ring-0"
          />
          {isLoading && (
            <Loader2 className="w-4 h-4 text-indigo-500 animate-spin shrink-0" />
          )}
          {userSearch && (
            <button
              type="button"
              onClick={() => onUserSearchChange('')}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label={tUi('Xóa từ khóa tìm kiếm')}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {roleFilterOptions.length > 0 && (
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => setRoleFilter('ALL')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all cursor-pointer border ${
                roleFilter === 'ALL'
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs shadow-indigo-600/20'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <span>{tUi('Tất cả')}</span>
              <span
                className={`px-1.5 py-0.5 rounded-md text-[10px] leading-none ${
                  roleFilter === 'ALL'
                    ? 'bg-white/20 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                }`}
              >
                {users.length}
              </span>
            </button>

            {roleFilterOptions.map((opt) => {
              const isActiveFilter = roleFilter === opt.name
              const style = getRoleVisualStyle(opt.name)
              return (
                <button
                  key={opt.name}
                  type="button"
                  onClick={() => setRoleFilter(isActiveFilter ? 'ALL' : opt.name)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all cursor-pointer border ${
                    isActiveFilter
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs shadow-indigo-600/20'
                      : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isActiveFilter ? 'bg-white' : style.accentDot
                    }`}
                  />
                  <span>{opt.name}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[10px] leading-none ${
                      isActiveFilter
                        ? 'bg-white/20 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {opt.count}
                  </span>
                </button>
              )
            })}
          </div>
        )}
      </div>

      <div className="divide-y divide-slate-100 dark:divide-slate-800/70 max-h-[560px] overflow-y-auto">
        {isLoading && users.length === 0 ? (
          <div className="p-4 space-y-3">
            {[1, 2, 3, 4, 5].map((item) => (
              <div
                key={item}
                className="flex items-center justify-between gap-4 p-3 rounded-2xl border border-slate-100 dark:border-slate-800/60 animate-pulse"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="w-11 h-11 rounded-2xl bg-slate-200/80 dark:bg-slate-800 shrink-0" />
                  <div className="space-y-2 flex-1 max-w-xs">
                    <div className="h-3.5 w-36 rounded-md bg-slate-200/80 dark:bg-slate-800" />
                    <div className="h-3 w-48 rounded-md bg-slate-100 dark:bg-slate-800/70" />
                  </div>
                </div>
                <div className="h-6 w-20 rounded-full bg-slate-100 dark:bg-slate-800 shrink-0" />
              </div>
            ))}
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="py-16 px-6 text-center space-y-3">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 dark:text-slate-500">
              <Search className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
                {tUi('Không tìm thấy tài khoản phù hợp')}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto">
                {tUi('Thử đổi từ khóa tìm kiếm hoặc chuyển sang bộ lọc vai trò khác.')}
              </p>
            </div>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  onUserSearchChange('')
                  setRoleFilter('ALL')
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200/80 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>{tUi('Đặt lại bộ lọc')}</span>
              </button>
            )}
          </div>
        ) : (
          filteredUsers.map((u) => {
            const isSelected = selectedUser?.user_id === u.user_id
            const roleStyle = getRoleVisualStyle(u.role)
            const isBlocked = (u.status ?? 'ACTIVE').toUpperCase() !== 'ACTIVE'

            return (
              <button
                key={u.user_id}
                type="button"
                onClick={() => onSelectUser(u)}
                className={`w-full text-left px-5 py-3.5 flex items-center justify-between gap-4 cursor-pointer transition-all duration-150 relative group ${
                  isSelected
                    ? 'bg-indigo-50/90 dark:bg-indigo-500/12'
                    : 'hover:bg-slate-50/90 dark:hover:bg-slate-800/40'
                }`}
              >
                {isSelected && (
                  <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-indigo-600 dark:bg-indigo-400" />
                )}

                <div className="flex items-center gap-3.5 min-w-0 flex-1">
                  <MemberAvatar key={u.avatar_url ?? u.user_id} user={u} />

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 min-w-0">
                      <p
                        className={`font-bold text-[13px] truncate transition-colors ${
                          isSelected
                            ? 'text-indigo-950 dark:text-white'
                            : 'text-slate-900 dark:text-slate-100 group-hover:text-indigo-700 dark:group-hover:text-indigo-300'
                        }`}
                      >
                        {u.full_name || u.email}
                      </p>

                      {u.is_premium && (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[9.5px] font-extrabold bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-500/30 shrink-0">
                          <Crown className="w-2.5 h-2.5" />
                          VIP
                        </span>
                      )}

                      {isBlocked && (
                        <span className="px-1.5 py-0.5 rounded-md text-[9.5px] font-bold bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-200/80 dark:border-rose-500/30 shrink-0">
                          {u.status}
                        </span>
                      )}
                    </div>

                    <p className="mt-0.5 flex items-center gap-1.5 text-[11.5px] text-slate-500 dark:text-slate-400 truncate">
                      <Mail className="w-3 h-3 text-slate-400 dark:text-slate-500 shrink-0" />
                      <span className="truncate">{u.email}</span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10.5px] font-extrabold tracking-wide border ${roleStyle.badge}`}
                  >
                    <RoleIcon role={u.role} className="w-3 h-3 shrink-0" />
                    <span>{u.role || '-'}</span>
                  </span>

                  <div className="w-5 flex items-center justify-center">
                    {isSelected ? (
                      <CheckCircle2 className="w-4.5 h-4.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-slate-300 dark:text-slate-600 group-hover:text-indigo-500 group-hover:translate-x-0.5 transition-all shrink-0" />
                    )}
                  </div>
                </div>
              </button>
            )
          })
        )}
      </div>
    </div>
  )
}

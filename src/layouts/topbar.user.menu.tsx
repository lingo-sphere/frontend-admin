// Menu hồ sơ người dùng quản trị viên trên thanh điều hướng topbar.

import type { RefObject } from 'react'
import { useTranslation } from 'react-i18next'
import { ChevronDown, User as UserIcon, Shield, LogOut } from 'lucide-react'
import type { UserProfile, AuthUser } from '@/types/api.types'
import { usePreventScrollChain } from '@/hooks/use.prevent.scroll.chain'
import { resolveMediaUrl } from '@/lib/media.utils'

interface TopbarUserMenuProps {
  userDropdownRef: RefObject<HTMLDivElement | null>
  userDropdownOpen: boolean
  onToggleOpen: () => void
  profile: UserProfile | null
  user: AuthUser | null
  avatarError: boolean
  onAvatarError: () => void
  canAccessSettings?: boolean
  onNavigateProfile: () => void
  onNavigateSettings: () => void
  onTriggerLogout: () => void
  isVietnamese: boolean
}

export function TopbarUserMenu({
  userDropdownRef,
  userDropdownOpen,
  onToggleOpen,
  profile,
  user,
  avatarError,
  onAvatarError,
  canAccessSettings = false,
  onNavigateProfile,
  onNavigateSettings,
  onTriggerLogout,
}: TopbarUserMenuProps) {
  const { t } = useTranslation()
  const avatarUrl = profile?.avatar_url ? resolveMediaUrl(profile.avatar_url) : ''
  const fullName = profile?.full_name || user?.full_name || profile?.email || user?.email || ''
  const email = profile?.email || user?.email || ''
  const role = (profile?.role || user?.role || '').toUpperCase()

  const initials = fullName
    ? fullName
        .split(' ')
        .filter(Boolean)
        .map((n) => n[0])
        .slice(-2)
        .join('')
        .toUpperCase()
    : 'U'

  usePreventScrollChain(userDropdownRef, userDropdownOpen)

  return (
    <div className="relative" ref={userDropdownRef}>
      <button
        onClick={onToggleOpen}
        className="flex items-center gap-2.5 pl-2 pr-2 py-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800/50 transition-colors border border-transparent hover:border-slate-200 dark:hover:border-slate-700/60 cursor-pointer"
        type="button"
      >
        <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-teal-500 to-indigo-600 flex items-center justify-center text-white text-xs font-extrabold shadow-sm ring-1 ring-white/20 overflow-hidden shrink-0">
          {avatarUrl && !avatarError ? (
            <img
              src={avatarUrl}
              alt={fullName}
              className="w-full h-full object-cover"
              onError={onAvatarError}
            />
          ) : (
            <span>{initials}</span>
          )}
        </div>
        <div className="hidden md:flex flex-col text-left">
          <span className="text-xs font-bold text-slate-900 dark:text-slate-200 leading-tight">
            {fullName}
          </span>
          <span className="text-[11px] font-semibold text-teal-600 dark:text-teal-400">
            {role === 'ADMIN' ? t('header.adminRole') : role}
          </span>
        </div>
        <ChevronDown className="w-4 h-4 text-slate-400" />
      </button>

      {userDropdownOpen && (
        <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-1.5 z-50 overscroll-contain animate-in fade-in slide-in-from-top-1 duration-150">
          <div className="px-3.5 py-2.5 border-b border-slate-100 dark:border-slate-800/80 mb-1 flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-teal-500 to-indigo-600 flex items-center justify-center text-white text-xs font-extrabold overflow-hidden shrink-0">
              {avatarUrl && !avatarError ? (
                <img
                  src={avatarUrl}
                  alt={fullName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span>{initials}</span>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-slate-900 dark:text-slate-200 truncate">
                {fullName}
              </p>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">{email}</p>
            </div>
          </div>

          <button
            onClick={onNavigateProfile}
            className="w-full px-3 py-2 text-left text-xs text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60 rounded-xl flex items-center gap-2.5 transition-colors cursor-pointer"
            type="button"
          >
            <UserIcon className="w-3.5 h-3.5 text-indigo-500 dark:text-indigo-400" />
            <span>{t('header.myProfile')}</span>
          </button>

          {canAccessSettings && (
            <button
              onClick={onNavigateSettings}
              className="w-full px-3 py-2 text-left text-xs text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60 rounded-xl flex items-center gap-2.5 transition-colors cursor-pointer"
              type="button"
            >
              <Shield className="w-3.5 h-3.5 text-teal-500 dark:text-teal-400" />
              <span>{t('header.systemSettings')}</span>
            </button>
          )}

          <div className="border-t border-slate-100 dark:border-slate-800 my-1" />

          <button
            onClick={onTriggerLogout}
            className="w-full px-3 py-2 text-left text-xs text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 rounded-xl flex items-center gap-2.5 transition-colors cursor-pointer"
            type="button"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{t('auth.logout')}</span>
          </button>
        </div>
      )}
    </div>
  )
}

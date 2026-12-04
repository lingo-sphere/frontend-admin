// Thanh điều hướng trên cùng của giao diện Quản trị Admin.

import { useState, useRef, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, Moon, Sun, Menu, Users } from 'lucide-react'
import { useAdminLayout } from '@/contexts/admin.layout.context'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { useTranslation } from 'react-i18next'
import {
  useNotificationsAdminQuery,
  useNotificationAdminMutations,
} from '@/features/notifications/hooks/use.notifications.admin.query'
import { userService } from '@/features/users/services/user.service'
import { ConfirmModal } from '@/components/confirm.modal'
import { GlobalSearchModal } from '@/layouts/global.search.modal'
import { toast } from '@/store/toast.store'
import type { AppNotification } from '@/types/api.types'
import { TopbarNotificationsDropdown } from '@/layouts/topbar.notifications.dropdown'
import { TopbarUserMenu } from '@/layouts/topbar.user.menu'
import { usePermission } from '@/features/rbac/hooks/use.permission'
import { canAccessNavItem } from '@/features/rbac/utils/rbac.access'

export function Topbar() {
  const navigate = useNavigate()
  const { t, i18n } = useTranslation()
  const isVietnamese = i18n.language === 'vi'
  const { toggleTheme, theme, setMobileSidebarOpen } = useAdminLayout()

  const user = useAuthStore((state) => state.user)
  const profile = useAuthStore((state) => state.profile)
  const logout = useAuthStore((state) => state.logout)
  const { isAdmin, can } = usePermission()
  const canViewUserAnalytics = can('GET', '/users/admin/analytics/overview')
  const canViewNotifications = canAccessNavItem('notifications', { isAdmin, can })

  const [notificationOpen, setNotificationOpen] = useState(false)
  const [userDropdownOpen, setUserDropdownOpen] = useState(false)
  const [searchModalOpen, setSearchModalOpen] = useState(false)
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false)
  const [totalLearnersCount, setTotalLearnersCount] = useState<number | null>(null)
  const [avatarError, setAvatarError] = useState(false)

  const notificationRef = useRef<HTMLDivElement>(null)
  const userDropdownRef = useRef<HTMLDivElement>(null)

  const { data: rawNotifications = [] } = useNotificationsAdminQuery(canViewNotifications)
  const { markAsRead: markAsReadMutation, markAllAsRead: markAllAsReadMutation } =
    useNotificationAdminMutations()

  const notifications: AppNotification[] = useMemo(() => {
    return rawNotifications.map((n) => ({
      _id: n.id,
      title: n.title,
      title_vi: n.title_vi,
      content: n.content,
      content_vi: n.content_vi,
      category: n.notification_category,
      notification_category: n.notification_category,
      priority: n.priority,
      is_read: n.is_read,
      is_pinned: n.is_pinned,
      recipient_id: n.recipient_id,
      recipient_type: n.recipient_type,
      notification_type: n.notification_type,
      action_url: n.action_url,
      created_at: n.created_at,
    }))
  }, [rawNotifications])

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.is_read).length,
    [notifications],
  )

  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      const activeEl = document.activeElement as HTMLElement | null
      const isInputFocused =
        activeEl &&
        (activeEl.tagName === 'INPUT' ||
          activeEl.tagName === 'TEXTAREA' ||
          activeEl.tagName === 'SELECT' ||
          activeEl.isContentEditable ||
          Boolean(activeEl.closest('input, textarea, select, [contenteditable="true"]')))

      const isModifierPressed = e.metaKey || e.ctrlKey
      const isKPressed = e.key?.toLowerCase() === 'k' || e.code === 'KeyK'
      const isSlashPressed = e.key === '/' || e.code === 'Slash'

      if (isModifierPressed && isKPressed) {
        e.preventDefault()
        e.stopPropagation()
        setSearchModalOpen((prev) => !prev)
        return
      }

      if (!isInputFocused && !isModifierPressed && !e.altKey && (isKPressed || isSlashPressed)) {
        e.preventDefault()
        e.stopPropagation()
        setSearchModalOpen(true)
      }
    }

    window.addEventListener('keydown', handleGlobalKeyDown, true)
    return () => window.removeEventListener('keydown', handleGlobalKeyDown, true)
  }, [])

  useEffect(() => {
    if (!canViewUserAnalytics) {
      setTotalLearnersCount(null)
      return
    }
    const loadUserStats = async () => {
      try {
        const analytics = await userService.getSystemAnalytics()
        if (analytics?.overview?.total_users !== undefined) {
          setTotalLearnersCount(analytics.overview.total_users)
        }
      } catch {
        setTotalLearnersCount(null)
      }
    }

    loadUserStats()
  }, [canViewUserAnalytics])

  const toggleLanguage = () => {
    i18n.changeLanguage(isVietnamese ? 'en' : 'vi')
  }

  const markAsRead = (id: string) => {
    markAsReadMutation.mutate({ id, isRead: true })
  }

  const markAllAsRead = () => {
    markAllAsReadMutation.mutate(undefined, {
      onSuccess: () => toast.success(t('header.markAllSuccess')),
    })
  }

  const goToNotifications = () => {
    navigate('/notifications')
    setNotificationOpen(false)
  }

  const handleLogout = async () => {
    setShowLogoutConfirm(false)
    await logout()
    toast.info(t('header.logoutSuccess'))
  }

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (notificationRef.current && !notificationRef.current.contains(event.target as Node)) {
        setNotificationOpen(false)
      }
      if (userDropdownRef.current && !userDropdownRef.current.contains(event.target as Node)) {
        setUserDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  return (
    <>
      <header className="sticky top-0 z-40 shrink-0 w-full h-17 bg-white/95 dark:bg-slate-900/80 backdrop-blur-xl border-b border-slate-200 dark:border-slate-800 px-4 sm:px-7 flex items-center justify-between gap-4 transition-colors shadow-xs">
        <div className="flex items-center gap-3.5 flex-1 max-w-lg">
          <button
            className="md:hidden p-2 rounded-xl text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            onClick={() => setMobileSidebarOpen(true)}
            type="button"
            aria-label={t('header.openMenu')}
          >
            <Menu className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => setSearchModalOpen(true)}
            className="hidden sm:flex items-center gap-3 w-full h-10 px-3.5 rounded-xl bg-slate-100 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 text-sm text-slate-500 dark:text-slate-400 hover:border-indigo-500/50 hover:bg-slate-50 dark:hover:bg-slate-900 transition-all cursor-pointer text-left"
          >
            <Search className="w-4.5 h-4.5 text-slate-400 dark:text-slate-500 shrink-0" />
            <span className="w-full text-slate-400 dark:text-slate-500 text-xs truncate">
              {t('header.search')}
            </span>
            <span className="px-2 py-0.5 rounded-md bg-slate-200 dark:bg-slate-800 text-xs text-slate-500 dark:text-slate-400 font-mono shrink-0">
              ⌘K
            </span>
          </button>
        </div>

        <div className="flex items-center gap-2.5 sm:gap-3.5 shrink-0">
          {canViewUserAnalytics && (
            <div className="hidden lg:flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold bg-indigo-500/10 border border-indigo-500/20 text-indigo-600 dark:text-indigo-300">
              <Users className="w-4 h-4" />
              <span>
                {totalLearnersCount !== null ? `${totalLearnersCount} ` : '— '}
                {t('header.learnersCount')}
              </span>
            </div>
          )}

          <button
            className="h-10 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800/60 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/60 text-xs font-extrabold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
            onClick={toggleLanguage}
            type="button"
            title={t('header.switchLanguage')}
          >
            {isVietnamese ? 'VI' : 'EN'}
          </button>

          <button
            className="w-10 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800/60 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/60 flex items-center justify-center text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
            onClick={toggleTheme}
            type="button"
            title={theme === 'dark' ? t('header.lightMode') : t('header.darkMode')}
          >
            {theme === 'dark' ? <Sun className="w-4.5 h-4.5 text-amber-400" /> : <Moon className="w-4.5 h-4.5 text-indigo-600" />}
          </button>

          {canViewNotifications && (
            <TopbarNotificationsDropdown
              notificationRef={notificationRef}
              notificationOpen={notificationOpen}
              onToggleOpen={() => setNotificationOpen(!notificationOpen)}
              notifications={notifications}
              unreadCount={unreadCount}
              onMarkAsRead={markAsRead}
              onMarkAllAsRead={markAllAsRead}
              onGoToNotifications={goToNotifications}
              isVietnamese={isVietnamese}
            />
          )}

          <TopbarUserMenu
            userDropdownRef={userDropdownRef}
            userDropdownOpen={userDropdownOpen}
            onToggleOpen={() => setUserDropdownOpen(!userDropdownOpen)}
            profile={profile}
            user={user}
            avatarError={avatarError}
            onAvatarError={() => setAvatarError(true)}
            canAccessSettings={isAdmin}
            onNavigateProfile={() => {
              if (user?.user_id) {
                navigate(`/profile/${user.user_id}`)
              }
              setUserDropdownOpen(false)
            }}
            onNavigateSettings={() => {
              navigate('/settings/plans')
              setUserDropdownOpen(false)
            }}
            onTriggerLogout={() => {
              setUserDropdownOpen(false)
              setShowLogoutConfirm(true)
            }}
            isVietnamese={isVietnamese}
          />
        </div>
      </header>

      <ConfirmModal
        isOpen={showLogoutConfirm}
        onClose={() => setShowLogoutConfirm(false)}
        onConfirm={handleLogout}
        title={t('header.confirmLogoutTitle')}
        description={t('header.confirmLogoutDesc')}
        confirmText={t('auth.logout')}
        cancelText={t('common.cancel')}
        variant="danger"
      />

      <GlobalSearchModal
        isOpen={searchModalOpen}
        onClose={() => setSearchModalOpen(false)}
      />
    </>
  )
}

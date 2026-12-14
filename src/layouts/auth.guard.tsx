// Bảo vệ khu vực quản trị và đồng bộ quyền của phiên đang mở theo định kỳ.
import { useEffect, useState, type ReactNode } from 'react'
import { useLocation, Navigate } from 'react-router-dom'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { isStaffRole } from '@/features/rbac/utils/rbac.access'
import { LoginPage } from '@/features/auth/pages/login.page'
import { tUi, useUiLanguage } from '@/i18n/ui.text'

export function AuthGuard({ children }: { children: ReactNode }) {
  useUiLanguage()
  const location = useLocation()
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const user = useAuthStore((state) => state.user)
  const initAuth = useAuthStore((state) => state.initAuth)
  const refreshPermissions = useAuthStore((state) => state.refreshPermissions)
  const [isChecking, setIsChecking] = useState(true)

  useEffect(() => {
    initAuth().finally(() => {
      setIsChecking(false)
    })
  }, [initAuth])

  useEffect(() => {
    if (!isAuthenticated) return
    const handleFocus = () => {
      void refreshPermissions(false)
    }
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void refreshPermissions(false)
      }
    }

    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void refreshPermissions(false)
    }, 30000)
    window.addEventListener('focus', handleFocus)
    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', handleFocus)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [isAuthenticated, user?.role, refreshPermissions])

  if (isChecking) {
    return (
      <div className="min-h-screen w-full flex flex-col items-center justify-center bg-slate-950 text-slate-200">
        <div className="w-10 h-10 border-3 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin mb-4" />
        <p className="text-xs text-slate-400 font-medium tracking-wide animate-pulse">
          {tUi('Đang khởi tạo hệ thống quản trị...')}
        </p>
      </div>
    )
  }

  const isLoginPage = location.pathname === '/login'

  if (isLoginPage) {
    if (isAuthenticated) {
      const searchParams = new URLSearchParams(location.search)
      const rawReturnUrl = searchParams.get('returnUrl')
      const targetUrl =
        rawReturnUrl &&
        rawReturnUrl.startsWith('/') &&
        !rawReturnUrl.startsWith('//') &&
        rawReturnUrl !== '/login'
          ? rawReturnUrl
          : '/dashboard'
      return <Navigate replace to={targetUrl} />
    }
    return <LoginPage />
  }

  if (!isAuthenticated) {
    const destination = location.pathname + location.search
    return (
      <Navigate
        replace
        to={`/login?returnUrl=${encodeURIComponent(destination)}`}
      />
    )
  }

  const role = (user?.role || '').toUpperCase()
  if (!isStaffRole(role)) {
    return (
      <LoginPage initialError={tUi('Tài khoản học viên (STUDENT) không có quyền truy cập trang quản trị Admin.')} />
    )
  }

  return <>{children}</>
}

import { useDashboardLocale } from '@/features/dashboard/hooks/use.dashboard.locale'
// Component thẻ phân loại cơ cấu tài khoản và kênh người dùng theo phong cách Vuexy Admin.
import { useState } from 'react'
import { MoreVertical, GraduationCap, Users, ShieldCheck, Crown, UserCheck, Compass } from 'lucide-react'

interface VuexySourceVisitsCardProps {
  totalUsers: number
  studentsCount: number
  instructorsCount: number
  adminsCount: number
  vipCount: number
  standardCount: number
  activeTodayCount?: number
  title?: string
}

export function VuexySourceVisitsCard({
  totalUsers,
  studentsCount,
  instructorsCount,
  adminsCount,
  vipCount,
  standardCount,
  activeTodayCount = 0,
  title,
}: VuexySourceVisitsCardProps) {
  const { t, locale } = useDashboardLocale()
  title ??= t('audienceTitle')

  const [showMenu, setShowMenu] = useState(false)

  const items = [
    {
      id: 'students',
      title: t('students'),
      subtitle: t('studentsDescription'),
      count: `${studentsCount}`,
      trend: `${totalUsers > 0 ? Math.round((studentsCount / totalUsers) * 100) : 0}%`,
      icon: GraduationCap,
      colorClass: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400',
      barClass: 'bg-indigo-500',
    },
    {
      id: 'vip',
      title: t('vipPremium'),
      subtitle: t('vipDescription'),
      count: `${vipCount}`,
      trend: `${totalUsers > 0 ? Math.round((vipCount / totalUsers) * 100) : 0}%`,
      icon: Crown,
      colorClass: 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400',
      barClass: 'bg-amber-500',
    },
    {
      id: 'standard',
      title: t('standardAccount'),
      subtitle: t('standardDescription'),
      count: `${standardCount}`,
      trend: `${totalUsers > 0 ? Math.round((standardCount / totalUsers) * 100) : 0}%`,
      icon: UserCheck,
      colorClass: 'bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-400',
      barClass: 'bg-sky-500',
    },
    {
      id: 'instructors',
      title: t('instructors'),
      subtitle: t('instructorsDescription'),
      count: `${instructorsCount}`,
      trend: `${totalUsers > 0 ? Math.round((instructorsCount / totalUsers) * 100) : 0}%`,
      icon: Users,
      colorClass: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400',
      barClass: 'bg-emerald-500',
    },
    {
      id: 'admins',
      title: t('admins'),
      subtitle: t('adminsDescription'),
      count: `${adminsCount}`,
      trend: `${totalUsers > 0 ? Math.round((adminsCount / totalUsers) * 100) : 0}%`,
      icon: ShieldCheck,
      colorClass: 'bg-purple-50 text-purple-600 dark:bg-purple-500/15 dark:text-purple-400',
      barClass: 'bg-purple-500',
    },
    {
      id: 'active',
      title: t('dailyActive'),
      subtitle: t('dailyActiveDescription'),
      count: `${activeTodayCount}`,
      trend: `${totalUsers > 0 ? Math.round((activeTodayCount / totalUsers) * 100) : 0}%`,
      icon: Compass,
      colorClass: 'bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400',
      barClass: 'bg-rose-500',
    },
  ]

  const percentOf = (value: number) => (totalUsers > 0 ? Math.min(100, (value / totalUsers) * 100) : 0)
  // Thanh tỷ lệ vai trò: học viên / giảng viên / quản trị viên (cộng lại = tổng tài khoản)
  const roleSegments = [
    { id: 'students', label: t('students'), value: studentsCount, barClass: 'bg-indigo-500' },
    { id: 'instructors', label: t('instructors'), value: instructorsCount, barClass: 'bg-emerald-500' },
    { id: 'admins', label: t('admins'), value: adminsCount, barClass: 'bg-purple-500' },
  ].filter((segment) => segment.value > 0)

  return (
    <div className="h-full rounded-2xl bg-white dark:bg-[#2f3349] border border-slate-200/80 dark:border-slate-700/60 p-5 shadow-xs flex flex-col relative">
      <div className="flex items-start justify-between mb-3">
        <div>
          <h5 className="text-base font-semibold text-slate-800 dark:text-slate-100 mb-0.5">{title}</h5>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {totalUsers.toLocaleString(locale)} {t('platformAccounts')}
          </p>
        </div>
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowMenu(!showMenu)}
            aria-label={t('options')}
            aria-expanded={showMenu}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <MoreVertical className="w-4 h-4" />
          </button>
          {showMenu && (
            <div className="absolute right-0 top-8 z-20 w-36 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-lg text-xs">
              <button
                type="button"
                onClick={() => setShowMenu(false)}
                className="w-full text-left px-3 py-1.5 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
              >
                {t('refresh')}
              </button>
            </div>
          )}
        </div>
      </div>

      {totalUsers > 0 && roleSegments.length > 0 && (
        <div className="mb-4 rounded-xl border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-700/60 dark:bg-slate-800/40">
          <div className="flex h-2.5 w-full gap-0.5 overflow-hidden rounded-full">
            {roleSegments.map((segment) => (
              <span
                key={segment.id}
                className={`h-full ${segment.barClass}`}
                style={{ width: `${percentOf(segment.value)}%` }}
                title={`${segment.label}: ${segment.value}`}
              />
            ))}
          </div>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
            {roleSegments.map((segment) => (
              <span key={segment.id} className="inline-flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                <span className={`h-2 w-2 rounded-full ${segment.barClass}`} />
                {segment.label}
                <b className="font-semibold text-slate-700 dark:text-slate-200">{Math.round(percentOf(segment.value))}%</b>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Các dòng giãn đều để lấp hết chiều cao thẻ khi đứng cạnh bảng khóa học */}
      <div className="flex flex-1 flex-col justify-between gap-3">
        {items.map((item) => {
          const IconComp = item.icon
          return (
            <div key={item.id} className="space-y-1.5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${item.colorClass}`}>
                  <IconComp className="w-4 h-4" />
                </span>
                <div>
                  <h6 className="text-xs font-semibold text-slate-800 dark:text-slate-100">{item.title}</h6>
                  <p className="text-[11px] text-slate-400 dark:text-slate-500">{item.subtitle}</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-100">{item.count}</span>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 min-w-[42px] text-center">
                  {item.trend}
                </span>
              </div>
            </div>
            <div className="ml-11 h-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className={`h-full rounded-full ${item.barClass} transition-[width] duration-500`}
                style={{ width: `${percentOf(Number(item.count))}%` }}
              />
            </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

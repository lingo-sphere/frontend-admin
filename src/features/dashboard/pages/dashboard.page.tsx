// Trang quản trị DashboardPage với giao diện Vuexy Analytics Admin Template và dữ liệu thực tế.
import { useState, useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { CalendarDays, ChevronDown, Check, RefreshCw } from 'lucide-react'
import {
  useSystemAnalyticsQuery,
  useDashboardCoursesQuery,
  useDashboardExamsQuery,
  useDashboardToeicAttemptsQuery,
  useDashboardPlacementAttemptsQuery,
  useDashboardPlatformStatsQuery,
  useDashboardUsersQuery,
} from '@/features/dashboard/hooks/use.dashboard.admin.query'
import { useNotificationsAdminQuery } from '@/features/notifications/hooks/use.notifications.admin.query'
import { VuexyAnalyticsSliderCard } from '@/features/dashboard/components/vuexy.analytics.slider.card'
import { VuexyDailySalesCard } from '@/features/dashboard/components/vuexy.daily.sales.card'
import { VuexySalesOverviewCard } from '@/features/dashboard/components/vuexy.sales.overview.card'
import { VuexyEarningReportsCard } from '@/features/dashboard/components/vuexy.earning.reports.card'
import { VuexySupportTrackerCard } from '@/features/dashboard/components/vuexy.support.tracker.card'
import { VuexySalesByCountriesCard } from '@/features/dashboard/components/vuexy.sales.by.countries.card'
import { VuexyTotalEarningCard } from '@/features/dashboard/components/vuexy.total.earning.card'
import { VuexyMonthlyCampaignCard } from '@/features/dashboard/components/vuexy.monthly.campaign.card'
import { VuexySourceVisitsCard } from '@/features/dashboard/components/vuexy.source.visits.card'
import { VuexyProjectsTableCard } from '@/features/dashboard/components/vuexy.projects.table.card'
import { DashboardRecentActivity } from '@/features/dashboard/components/dashboard.recent.activity'
import { usePermission } from '@/features/rbac/hooks/use.permission'
import { canAccessNavItem, isStaffRole } from '@/features/rbac/utils/rbac.access'

interface DateRange {
  id: string
  label: string
  labelVi: string
  days: number
}

const dateRanges: DateRange[] = [
  { id: '7d', label: 'Last 7 days', labelVi: '7 ngày qua', days: 7 },
  { id: '14d', label: 'Last 14 days', labelVi: '14 ngày qua', days: 14 },
  { id: '30d', label: 'Last 30 days', labelVi: '30 ngày qua', days: 30 },
  { id: 'custom', label: 'Custom', labelVi: 'Tùy chỉnh', days: 0 },
]

export function DashboardPage() {
  const { i18n } = useTranslation()
  const isVietnamese = (i18n.resolvedLanguage || i18n.language).startsWith('vi')
  const navigate = useNavigate()
  const { isAdmin, can } = usePermission()
  const canViewUserAnalytics = can('GET', '/users/admin/analytics/overview')
  const canViewUsers = can('GET', '/users/admin/users')
  const canViewCourses = canAccessNavItem('courses-list', { isAdmin, can })
  const canViewExams = canAccessNavItem('toeic-tests', { isAdmin, can })
  const canViewToeicAttempts = can('GET', '/exams/admin/toeic-attempts')
  const canViewPlacementAttempts = can('GET', '/exams/admin/placement-attempts')
  const canViewPlatformStats =
    canAccessNavItem('vocabulary', { isAdmin, can }) ||
    canAccessNavItem('practice-grammar', { isAdmin, can }) ||
    canAccessNavItem('practice-listening', { isAdmin, can }) ||
    canAccessNavItem('practice-speaking', { isAdmin, can }) ||
    canAccessNavItem('practice-writing', { isAdmin, can })
  const canViewNotifications = canAccessNavItem('notifications', { isAdmin, can })

  const [selectedRange, setSelectedRange] = useState<DateRange>(dateRanges[1])
  const [showDatePicker, setShowDatePicker] = useState(false)
  const pickerRef = useRef<HTMLDivElement>(null)

  const {
    data: analytics = null,
    isLoading: isLoadingAnalytics,
    refetch: refetchAnalytics,
  } = useSystemAnalyticsQuery(canViewUserAnalytics)

  const {
    data: coursesData = [],
    isLoading: isLoadingCourses,
    refetch: refetchCourses,
  } = useDashboardCoursesQuery(canViewCourses)

  const {
    data: examsData = [],
    isSuccess: examsLoaded,
    refetch: refetchExams,
  } = useDashboardExamsQuery(canViewExams)

  const {
    data: toeicAttemptsData,
    refetch: refetchToeicAttempts,
  } = useDashboardToeicAttemptsQuery(canViewToeicAttempts)

  const {
    data: placementAttemptsTotal,
    refetch: refetchPlacementAttempts,
  } = useDashboardPlacementAttemptsQuery(canViewPlacementAttempts)

  const {
    data: platformStats,
    refetch: refetchPlatformStats,
  } = useDashboardPlatformStatsQuery(canViewPlatformStats)

  const {
    data: usersData = [],
    refetch: refetchUsers,
  } = useDashboardUsersQuery(canViewUsers)

  const {
    data: notificationsData = [],
    refetch: refetchNotifications,
  } = useNotificationsAdminQuery(canViewNotifications)

  const totalUsersCount = analytics?.overview.total_users ?? usersData.length
  const activeTodayCount = analytics?.overview.active_users_today ?? 0
  const vipUsersCount = analytics?.overview.total_vip_users ?? usersData.filter((u) => u.is_premium).length
  const standardUsersCount = Math.max(0, totalUsersCount - vipUsersCount)
  const maxUserStreak = analytics?.overview.max_user_streak ?? 0

  const studentsCount = usersData.filter((u) => !u.role || u.role.toUpperCase() === 'STUDENT').length
  const instructorsCount = usersData.filter(
    (u) => isStaffRole(u.role) && u.role?.toUpperCase() !== 'ADMIN',
  ).length
  const adminsCount = usersData.filter((u) => u.role?.toUpperCase() === 'ADMIN').length

  const totalCoursesCount = coursesData.length
  const totalCoursePrice = coursesData.reduce((sum, c) => sum + (c.price || 0), 0)
  const examsCount = examsData.length
  const toeicAttemptsCount = toeicAttemptsData?.meta?.total ?? 0

  // Số liệu cho thẻ trượt: null = chưa tải xong / không có quyền xem => hiển thị "—" thay vì số 0 giả
  const sliderCoursesLoaded = canViewCourses && !isLoadingCourses
  const publishedCourses = coursesData.filter((c) => c.is_published === true)
  const sliderStats = {
    totalUsers: analytics ? analytics.overview.total_users : canViewUsers && usersData.length ? usersData.length : null,
    activeToday: analytics ? analytics.overview.active_users_today : null,
    vipUsers: analytics ? analytics.overview.total_vip_users : null,
    totalCourses: sliderCoursesLoaded ? coursesData.length : null,
    publishedCourses: sliderCoursesLoaded ? publishedCourses.length : null,
    publishedCoursePrice: sliderCoursesLoaded
      ? publishedCourses.reduce((sum, c) => sum + (c.price || 0), 0)
      : null,
    examsCount: examsLoaded ? examsData.length : null,
    mockAttempts: toeicAttemptsData?.meta?.total ?? null,
    placementAttempts: placementAttemptsTotal ?? null,
    totalWords: platformStats ? platformStats.totalWords : null,
    publicDecksCount: platformStats ? platformStats.publicDecksCount : null,
    grammarPointsCount: platformStats ? platformStats.grammarPointsCount : null,
  }

  const totalWords = platformStats?.totalWords ?? 0
  const publicDecksCount = platformStats?.publicDecksCount ?? 0
  const grammarPointsCount = platformStats?.grammarPointsCount ?? null
  const listeningCount = platformStats?.listeningCount ?? null
  const speakingCount = platformStats?.speakingCount ?? 0
  const writingCount = platformStats?.writingCount ?? 0

  const notificationsCount = notificationsData.length
  const unreadNotifs = notificationsData.filter((n) => !n.is_read).length
  const pinnedNotifs = notificationsData.filter((n) => n.is_pinned).length
  const urgentNotifs = notificationsData.filter((n) => n.priority === 'URGENT').length
  const broadcastNotifs = notificationsData.filter((n) => n.recipient_id === 'ALL_USERS').length
  const normalNotifs = notificationsData.filter((n) => n.priority === 'NORMAL').length

  const isLoadingStats = (isLoadingAnalytics && !analytics) || (isLoadingCourses && coursesData.length === 0)

  const fetchDashboardData = () => {
    if (canViewUserAnalytics) refetchAnalytics()
    if (canViewCourses) refetchCourses()
    if (canViewExams) refetchExams()
    if (canViewToeicAttempts) refetchToeicAttempts()
    if (canViewPlacementAttempts) refetchPlacementAttempts()
    if (canViewPlatformStats) refetchPlatformStats()
    if (canViewUsers) refetchUsers()
    if (canViewNotifications) refetchNotifications()
  }

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (pickerRef.current && !pickerRef.current.contains(event.target as Node)) {
        setShowDatePicker(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
            {isVietnamese ? 'Bảng Điều Khiển & Phân Tích' : 'Analytics Dashboard'}
          </h1>
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mt-1">
            {isVietnamese
              ? 'Tổng hợp dữ liệu học tập, tiến độ luyện thi TOEIC và doanh thu hệ sinh thái'
              : 'Overview of learning analytics, TOEIC exam progress, and ecosystem revenue'}
          </p>
        </div>

        <div className="relative flex items-center gap-2.5" ref={pickerRef}>
          <button
            type="button"
            onClick={() => setShowDatePicker(!showDatePicker)}
            className="flex items-center gap-2.5 h-10 px-3.5 rounded-xl bg-white dark:bg-[#2f3349] border border-slate-200/80 dark:border-slate-700/60 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shadow-xs cursor-pointer"
          >
            <CalendarDays className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <span>{isVietnamese ? selectedRange.labelVi : selectedRange.label}</span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          </button>

          <button
            type="button"
            onClick={fetchDashboardData}
            title={isVietnamese ? 'Làm mới dữ liệu' : 'Refresh data'}
            className="w-10 h-10 rounded-xl bg-white dark:bg-[#2f3349] border border-slate-200/80 dark:border-slate-700/60 flex items-center justify-center hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shadow-xs cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${isLoadingStats ? 'animate-spin text-indigo-500' : 'text-slate-400'}`} />
          </button>

          {showDatePicker && (
            <div className="absolute right-0 top-12 w-56 rounded-xl bg-white dark:bg-[#2f3349] border border-slate-200 dark:border-slate-700 shadow-xl p-1.5 z-50">
              <div className="space-y-1">
                {dateRanges.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => {
                      setSelectedRange(r)
                      setShowDatePicker(false)
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold transition-colors text-left cursor-pointer ${
                      selectedRange.id === r.id
                        ? 'bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span>{isVietnamese ? r.labelVi : r.label}</span>
                    {selectedRange.id === r.id && <Check className="w-3.5 h-3.5" />}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-12 gap-6">
        <div className="col-span-12 xl:col-span-6">
          <VuexyAnalyticsSliderCard stats={sliderStats} isVietnamese={isVietnamese} />
        </div>

        <div className="col-span-12 sm:col-span-6 xl:col-span-3">
          <VuexyDailySalesCard
            totalCount={activeTodayCount}
            totalUsers={totalUsersCount}
            subtitle={isVietnamese ? 'Học viên trực tuyến hôm nay' : 'Active learners today'}
            title={isVietnamese ? 'Lượt Học Hoạt Động' : 'Average Daily Activity'}
          />
        </div>

        <div className="col-span-12 sm:col-span-6 xl:col-span-3">
          <VuexySalesOverviewCard
            totalUsers={totalUsersCount}
            vipUsers={vipUsersCount}
            title={isVietnamese ? 'Phân Bổ Gói Học Viên' : 'Account Tier Breakdown'}
          />
        </div>
      </div>

      <div className="grid grid-cols-12 gap-6">
        <div className="col-span-12 lg:col-span-6">
          <VuexyEarningReportsCard
            maxStreak={maxUserStreak}
            coursesCount={totalCoursesCount}
            examsCount={examsCount}
            publicDecksCount={publicDecksCount}
            grammarPointsCount={grammarPointsCount}
            activities={analytics?.recent_activities}
          />
        </div>

        <div className="col-span-12 lg:col-span-6">
          <VuexySupportTrackerCard
            toeicAttemptsCount={toeicAttemptsCount}
            examsCount={examsCount}
            coursesCount={totalCoursesCount}
          />
        </div>
      </div>

      <div className="grid grid-cols-12 gap-6">
        <div className="col-span-12 md:col-span-6 xl:col-span-4">
          <VuexySalesByCountriesCard
            totalWords={totalWords}
            publicDecksCount={publicDecksCount}
            writingCount={writingCount}
            speakingCount={speakingCount}
            listeningCount={listeningCount}
            grammarPointsCount={grammarPointsCount}
            title={isVietnamese ? 'Phân Bổ Kỹ Năng & Luyện Đề' : 'Skills & Content Distribution'}
            subtitle={isVietnamese ? 'Tổng hợp số lượng học liệu theo 4 kỹ năng' : 'Content Bank Distribution'}
          />
        </div>

        <div className="col-span-12 md:col-span-6 xl:col-span-4">
          <VuexyTotalEarningCard
            totalCoursePrice={totalCoursePrice}
            vipUsers={vipUsersCount}
            totalUsers={totalUsersCount}
            activeSubscriptions={analytics?.overview.active_subscriptions ?? 0}
          />
        </div>

        <div className="col-span-12 md:col-span-6 xl:col-span-4">
          <VuexyMonthlyCampaignCard
            totalCount={notificationsCount}
            unreadCount={unreadNotifs}
            pinnedCount={pinnedNotifs}
            urgentCount={urgentNotifs}
            broadcastCount={broadcastNotifs}
            normalCount={normalNotifs}
          />
        </div>
      </div>

      <div className="grid grid-cols-12 gap-6">
        <div className="col-span-12 xl:col-span-4">
          <VuexySourceVisitsCard
            totalUsers={totalUsersCount}
            studentsCount={studentsCount}
            instructorsCount={instructorsCount}
            adminsCount={adminsCount}
            vipCount={vipUsersCount}
            standardCount={standardUsersCount}
            activeTodayCount={activeTodayCount}
            title={isVietnamese ? 'Cơ Cấu Tài Khoản & Kênh Học' : 'Account Roles & Channels'}
          />
        </div>

        <div className="col-span-12 xl:col-span-8">
          <VuexyProjectsTableCard
            courses={coursesData}
            isLoading={isLoadingCourses}
          />
        </div>
      </div>

      {canViewUserAnalytics && (
        <DashboardRecentActivity
          activities={analytics?.recent_activities}
          onViewAll={() => {
            if (canViewUsers) navigate('/users')
          }}
          onSelectUser={(userId) => {
            if (canViewUsers || can('GET', '/users/profile/:userId')) navigate(`/users/${userId}`)
          }}
          isVietnamese={isVietnamese}
        />
      )}
    </div>
  )
}

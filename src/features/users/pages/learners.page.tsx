// Trang quản trị danh sách học viên trong giao diện Admin.
import { useState, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { RotateCcw, BellRing } from 'lucide-react'
import { useReloadAnimation } from '@/hooks/use.reload.animation'
import { DataTable } from '@/components/data.table'
import { useNavigate } from 'react-router-dom'
import { toast } from '@/store/toast.store'
import type { User } from '@/features/users/types/learner.types'
import { useQueryClient } from '@tanstack/react-query'
import {
  useLearnersQuery,
  useUpdateLearnerStatusMutation,
  useResetLearnerDataMutation,
  useUpdateLearnerSubscriptionMutation,
  prefetchLearners,
  type LearnerPlanSlug,
} from '@/features/users/hooks/use.learners.query'

import { LearnerStatsOverview } from '@/features/users/components/learner.stats.overview'
import { LearnerFilterBar } from '@/features/users/components/learner.filter.bar'
import { getLearnerColumns, LEARNER_PLAN_OPTIONS } from '@/features/users/components/learner.table.columns'
import { LearnerAiQuotaModal } from '@/features/users/components/learner.ai.quota.modal'
import { LearnerReminderModal } from '@/features/users/components/learner.reminder.modal'
import { ConfirmModal } from '@/components/confirm.modal'
import { useDebounce } from '@/hooks/use.debounce'
import { usePermission } from '@/features/rbac/hooks/use.permission'
import { tUi, useUiLanguage } from '@/i18n/ui.text'

export function LearnersPage() {
  useUiLanguage()
  const { i18n } = useTranslation()
  const isVi = i18n.language === 'vi'
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { can, isAdmin } = usePermission()
  const canUpdateStatus = can('PATCH', '/users/admin/:userId/status')
  const canSendNotification = can('POST', '/notifications')

  const [searchTerm, setSearchTerm] = useState<string>('')
  const debouncedSearch = useDebounce(searchTerm, 300)
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>([])
  const [selectedPlans, setSelectedPlans] = useState<string[]>([])
  const [currentPage, setCurrentPage] = useState<number>(1)
  const [pageSize, setPageSize] = useState<number>(10)
  const [sortKey, setSortKey] = useState<string | null>(null)
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc' | null>(null)

  const queryParams = useMemo(() => {
    const mappedStatuses = selectedStatuses.map((s) => (s === 'BANNED' ? 'BLOCKED' : s))
    return {
      role: 'STUDENT',
      page: currentPage,
      limit: pageSize,
      search: debouncedSearch.trim() || undefined,
      status: mappedStatuses.length > 0 ? mappedStatuses.join(',') : undefined,
      plan: selectedPlans.length > 0 ? selectedPlans.join(',') : undefined,
      sortBy:
        sortKey === 'user'
          ? 'full_name'
          : sortKey === 'target'
          ? 'target_toeic_score'
          : sortKey === 'plan'
          ? 'is_premium'
          : sortKey || undefined,
      sortOrder: sortOrder || undefined,
    }
  }, [currentPage, pageSize, debouncedSearch, selectedStatuses, selectedPlans, sortKey, sortOrder])

  const { data, isLoading, refetch } = useLearnersQuery(queryParams)
  const { isReloading: isRefreshing, trigger: handleRefresh } = useReloadAnimation(refetch)
  const { mutateAsync: updateLearnerStatus } = useUpdateLearnerStatusMutation()
  const { mutateAsync: resetLearnerData } = useResetLearnerDataMutation()
  const { mutateAsync: updateLearnerSubscription, isPending: isUpdatingPlan } = useUpdateLearnerSubscriptionMutation()

  const stats = useMemo(() => {
    const list = data?.items || []
    return {
      total: data?.total || 0,
      active: list.filter((u) => u.status === 'ACTIVE').length,
      premium: list.filter((u) => u.is_premium).length,
      banned: list.filter((u) => u.status === 'BANNED').length,
    }
  }, [data])

  const sortedLearners = useMemo(() => {
    const list = data?.items || []
    if (!sortKey || !sortOrder) return list
    if (sortKey === 'gamification') {
      return [...list].sort((a, b) => {
        const streakA = a.current_streak ?? 0
        const streakB = b.current_streak ?? 0
        return sortOrder === 'asc' ? streakA - streakB : streakB - streakA
      })
    }
    return list
  }, [data?.items, sortKey, sortOrder])

  const handleResetFilters = async () => {
    setSearchTerm('')
    setSelectedStatuses([])
    setSelectedPlans([])
    setSortKey(null)
    setSortOrder(null)
    setCurrentPage(1)
    await refetch()
    toast.success(isVi ? 'Đã đặt lại bộ lọc học viên' : 'Learner filters reset')
  }

  const handleStatusChange = async (user: User, action: 'ban' | 'unban') => {
    try {
      const newStatus = action === 'ban' ? 'BLOCKED' : 'ACTIVE'
      await updateLearnerStatus({ userId: user.user_id, status: newStatus })
      toast.success(
        action === 'ban'
          ? tUi('Đã khóa tài khoản học viên thành công!')
          : user.status === 'DELETED'
            ? tUi('Đã khôi phục tài khoản học viên thành công!')
            : tUi('Đã mở khóa tài khoản học viên thành công!')
      )
    } catch {
      toast.error(tUi('Cập nhật trạng thái học viên thất bại'))
    }
  }

  const handleResetData = async (user: User) => {
    try {
      await resetLearnerData(user.user_id)
      toast.success(
        isVi
          ? `Đã khởi tạo lại toàn bộ dữ liệu học tập của học viên ${user.full_name || user.email} thành công!`
          : `Reset learning data for learner ${user.full_name || user.email} successfully!`
      )
      await Promise.all([
        refetch(),
        queryClient.invalidateQueries({ queryKey: ['admin-learners'] }),
        queryClient.invalidateQueries({ queryKey: ['admin-learner-stats'] }),
        queryClient.invalidateQueries({ queryKey: ['learner-profile', user.user_id] }),
      ])
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } }; message?: string }
      const msg = axiosErr?.response?.data?.message || axiosErr?.message || (isVi ? 'Khởi tạo lại dữ liệu học viên thất bại' : 'Failed to reset learner data')
      toast.error(msg)
    }
  }

  const [aiQuotaModalUser, setAiQuotaModalUser] = useState<User | null>(null)
  const [reminderModalUser, setReminderModalUser] = useState<User | null>(null)
  const [isRemindAllOpen, setIsRemindAllOpen] = useState(false)
  const [pendingPlanChange, setPendingPlanChange] = useState<{ user: User; planSlug: LearnerPlanSlug } | null>(null)

  const handleConfirmPlanChange = async () => {
    if (!pendingPlanChange) return
    const { user, planSlug } = pendingPlanChange
    const planLabel = LEARNER_PLAN_OPTIONS.find((opt) => opt.value === planSlug)
    const displayPlan = planLabel ? (isVi ? planLabel.labelVi : planLabel.labelEn) : planSlug
    const displayName = user.full_name || user.email
    try {
      await updateLearnerSubscription({ userId: user.user_id, planSlug })
      toast.success(
        planSlug === 'free'
          ? (isVi ? `Đã chuyển học viên ${displayName} về gói Miễn phí!` : `Downgraded ${displayName} to Free!`)
          : (isVi ? `Đã nâng học viên ${displayName} lên gói ${displayPlan} thành công!` : `Upgraded ${displayName} to ${displayPlan}!`),
      )
      setPendingPlanChange(null)
      await refetch()
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } }; message?: string }
      const msg = axiosErr?.response?.data?.message || axiosErr?.message || (isVi ? 'Cập nhật gói học thất bại' : 'Failed to update subscription plan')
      toast.error(msg)
    }
  }

  const columns = useMemo(() => {
    return getLearnerColumns({
      isVi,
      onViewProfile: (userId) => navigate(`/users/${userId}`),
      onOpenStatusModal: canUpdateStatus ? handleStatusChange : undefined,
      onOpenAiQuotaModal: isAdmin ? (u) => setAiQuotaModalUser(u) : undefined,
      onResetData: isAdmin ? handleResetData : undefined,
      onRemindLearner: canSendNotification ? (u) => setReminderModalUser(u) : undefined,
      onSelectPlan: isAdmin ? (user, planSlug) => setPendingPlanChange({ user, planSlug }) : undefined,
    })
  }, [isVi, navigate, resetLearnerData, canUpdateStatus, isAdmin, canSendNotification])

  return (
    <div className="space-y-6">
      <LearnerStatsOverview stats={stats} />

      <DataTable<User>
        title={isVi ? 'Quản Lý Học Viên' : 'Learner Management'}
        subtitle={
          isVi
            ? 'Theo dõi mục tiêu TOEIC, tiến trình học tập, chuỗi chuyên cần và trạng thái tài khoản học viên'
            : 'Track TOEIC targets, learning progress, study streak, and learner account statuses'
        }
        isLoading={isLoading}
        columns={columns}
        data={sortedLearners}
        rowKey={(u) => u.user_id}
        sortKey={sortKey}
        sortOrder={sortOrder}
        onSortChange={(k, o) => {
          setSortKey(k)
          setSortOrder(o)
          setCurrentPage(1)
        }}
        onResetFilters={handleResetFilters}
        extraActions={
          <div className="flex items-center gap-2">
            {canSendNotification && (
              <button
                onClick={() => setIsRemindAllOpen(true)}
                className="flex items-center gap-2 h-10 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-xs font-semibold text-white transition-colors cursor-pointer shadow-xs shadow-indigo-500/20"
              >
                <BellRing className="w-3.5 h-3.5" />
                <span>{isVi ? 'Nhắc nhở tất cả' : 'Remind All'}</span>
              </button>
            )}
            <button
              onClick={() => handleRefresh()}
              disabled={isRefreshing}
              className="flex items-center gap-2 h-10 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer shadow-2xs disabled:opacity-60"
            >
              <RotateCcw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-indigo-500' : ''}`} />
              <span>{isVi ? 'Làm mới' : 'Refresh'}</span>
            </button>
          </div>
        }
        filterSlot={
          <LearnerFilterBar
            searchTerm={searchTerm}
            onSearchChange={(term) => {
              setSearchTerm(term)
              setCurrentPage(1)
            }}
            selectedStatuses={selectedStatuses}
            onStatusesChange={(statuses) => {
              setSelectedStatuses(statuses)
              setCurrentPage(1)
            }}
            selectedPlans={selectedPlans}
            onPlansChange={(plans) => {
              setSelectedPlans(plans)
              setCurrentPage(1)
            }}
          />
        }
        pagination={{
          currentPage,
          pageSize,
          totalItems: data?.total || 0,
          onPageChange: setCurrentPage,
          onPageSizeChange: (limit) => {
            setPageSize(limit)
            setCurrentPage(1)
          },
          onPrefetchPage: (nextPage) => {
            prefetchLearners(queryClient, { ...queryParams, page: nextPage })
          },
        }}
      />

      {isAdmin && (
        <LearnerAiQuotaModal
          user={aiQuotaModalUser}
          isOpen={Boolean(aiQuotaModalUser)}
          onClose={() => setAiQuotaModalUser(null)}
          onSuccess={() => refetch()}
        />
      )}

      {canSendNotification && (
        <LearnerReminderModal
          isOpen={isRemindAllOpen || Boolean(reminderModalUser)}
          user={reminderModalUser}
          onClose={() => {
            setIsRemindAllOpen(false)
            setReminderModalUser(null)
          }}
          onSuccess={() => refetch()}
        />
      )}

      {isAdmin && pendingPlanChange && (() => {
        const planMeta = LEARNER_PLAN_OPTIONS.find((opt) => opt.value === pendingPlanChange.planSlug)
        const planName = planMeta ? (isVi ? planMeta.labelVi : planMeta.labelEn) : pendingPlanChange.planSlug
        const learnerName = pendingPlanChange.user.full_name || pendingPlanChange.user.email
        const isDowngrade = pendingPlanChange.planSlug === 'free'
        return (
          <ConfirmModal
            isOpen={Boolean(pendingPlanChange)}
            onClose={() => !isUpdatingPlan && setPendingPlanChange(null)}
            onConfirm={handleConfirmPlanChange}
            isLoading={isUpdatingPlan}
            variant={isDowngrade ? 'warning' : 'info'}
            icon={isDowngrade ? 'warning' : 'vip'}
            title={
              isDowngrade
                ? (isVi ? 'Chuyển về gói Miễn phí' : 'Downgrade to Free')
                : (isVi ? `Nâng cấp gói ${planName}` : `Upgrade to ${planName}`)
            }
            message={
              isDowngrade
                ? (isVi
                    ? `Bạn có muốn chuyển học viên "${learnerName}" về gói Miễn phí không? Các đặc quyền VIP và hạn mức AI không giới hạn sẽ được thu hồi ngay.`
                    : `Downgrade learner "${learnerName}" back to Free? VIP privileges will be revoked immediately.`)
                : (isVi
                    ? `Bạn có muốn nâng học viên "${learnerName}" lên gói ${planName} không? Học viên sẽ được mở khóa toàn bộ khóa học và hạn mức AI không giới hạn ngay lập tức.`
                    : `Upgrade learner "${learnerName}" to ${planName}? All courses and unlimited AI quotas will be unlocked immediately.`)
            }
            confirmText={isDowngrade ? (isVi ? 'Xác nhận hạ gói' : 'Confirm Downgrade') : (isVi ? 'Xác nhận nâng VIP' : 'Confirm Upgrade')}
            cancelText={isVi ? 'Hủy' : 'Cancel'}
          />
        )
      })()}
    </div>
  )
}

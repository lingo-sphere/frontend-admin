// Định nghĩa các cột hiển thị bảng danh sách học viên trong trang quản trị
import { Target, Sparkles, Flame, Crown, Ban, CheckCircle, RotateCcw, Trophy, Bell, ArchiveRestore } from 'lucide-react'
import { Button, Tooltip } from 'antd'
import { CustomSelect } from '@/components/custom.select'
import type { User } from '@/features/users/types/learner.types'
import type { LearnerPlanSlug } from '@/features/users/hooks/use.learners.query'
import type { DataTableColumn } from '@/components/data.table'
import { TableRowActions, ActionPopconfirmButton } from '@/components/table.row.actions'
import { resolveMediaUrl } from '@/lib/media.utils'

export const LEARNER_PLAN_OPTIONS: Array<{ value: LearnerPlanSlug; labelVi: string; labelEn: string }> = [
  { value: 'free', labelVi: 'Miễn phí', labelEn: 'Free' },
  { value: 'vip-1-month', labelVi: 'VIP 1 tháng', labelEn: 'VIP 1 Month' },
  { value: 'vip-3-month', labelVi: 'VIP 3 tháng', labelEn: 'VIP 3 Months' },
  { value: 'vip-1-year', labelVi: 'VIP 1 năm', labelEn: 'VIP 1 Year' },
  { value: 'vip-lifetime', labelVi: 'VIP Trọn đời', labelEn: 'VIP Lifetime' },
]

function normalizeUserPlanSlug(u: User): LearnerPlanSlug {
  if (!u.is_premium) return 'free'
  const slug = (u.current_plan_slug || '').toLowerCase()
  if (slug === 'vip-1-month' || slug === 'vip-3-month' || slug === 'vip-1-year' || slug === 'vip-lifetime') {
    return slug
  }
  return 'vip-1-month'
}

interface GetLearnerColumnsOptions {
  isVi?: boolean
  onViewDetails?: (userId: string) => void
  onViewProfile?: (userId: string) => void
  onOpenStatusModal?: (user: User, action: 'ban' | 'unban') => Promise<void> | void
  onOpenAiQuotaModal?: (user: User) => void
  onResetData?: (user: User) => Promise<void> | void
  onRemindLearner?: (user: User) => void
  onSelectPlan?: (user: User, planSlug: LearnerPlanSlug) => void
}

export function getLearnerColumns({
  isVi = true,
  onViewDetails,
  onViewProfile,
  onOpenStatusModal,
  onOpenAiQuotaModal,
  onResetData,
  onRemindLearner,
  onSelectPlan,
}: GetLearnerColumnsOptions): DataTableColumn<User>[] {
  const handleView = onViewProfile || onViewDetails || (() => {})
  return [
    {
      key: 'user',
      title: isVi ? 'Học viên' : 'Learner',
      sortable: true,
      render: (u) => {
        const name = u.full_name || u.email.split('@')[0]
        return (
          <div
            className="flex items-center gap-3 cursor-pointer"
            onClick={() => handleView(u.user_id)}
          >
            <div className="relative w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-500 to-violet-600 border border-slate-200 dark:border-slate-700 flex items-center justify-center font-bold text-white text-xs shrink-0 overflow-hidden">
              <span>{name.slice(0, 2).toUpperCase()}</span>
              {u.avatar_url ? (
                <img
                  src={resolveMediaUrl(u.avatar_url)}
                  alt={name}
                  className="absolute inset-0 w-full h-full rounded-xl object-cover"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none'
                  }}
                />
              ) : null}
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-slate-900 dark:text-slate-100 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors truncate" title={name}>
                {name}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate" title={u.email}>{u.email}</p>
            </div>
          </div>
        )
      },
    },
    {
      key: 'target',
      sortable: true,
      title: isVi ? 'Mục tiêu & Trình độ' : 'Target & Level',
      width: 245,
      minWidth: 235,
      align: 'left',
      render: (u) => {
        const storedIs4Skills = String(u.placement_skills_type || '').toUpperCase() === '4SKILLS'

        const p4Listening = Math.max(
          0,
          Number(
            u.placement_4skills_listening_score ??
              (storedIs4Skills ? u.placement_listening_score : 0) ??
              0,
          ),
        )
        const p4Reading = Math.max(
          0,
          Number(
            u.placement_4skills_reading_score ??
              (storedIs4Skills ? u.placement_reading_score : 0) ??
              0,
          ),
        )
        const p4Speaking = Math.max(
          0,
          Number(
            u.placement_4skills_speaking_score ??
              (storedIs4Skills ? u.placement_speaking_score : 0) ??
              0,
          ),
        )
        const p4Writing = Math.max(
          0,
          Number(
            u.placement_4skills_writing_score ??
              (storedIs4Skills ? u.placement_writing_score : 0) ??
              0,
          ),
        )
        const p4ExplicitLr = Math.max(
          0,
          Number(
            u.placement_4skills_test_score ??
              (storedIs4Skills ? u.placement_test_score : 0) ??
              0,
          ),
        )
        const p4Lr = p4Listening + p4Reading > 0 ? Math.min(990, p4Listening + p4Reading) : Math.min(990, p4ExplicitLr)
        const p4Sw = Math.min(400, p4Speaking + p4Writing)
        const p4Total = p4Lr + p4Sw
        const has4Placement = p4Total > 0

        const p2Listening = Math.max(
          0,
          Number(
            u.placement_2skills_listening_score ??
              (!storedIs4Skills && !has4Placement ? u.placement_listening_score : 0) ??
              0,
          ),
        )
        const p2Reading = Math.max(
          0,
          Number(
            u.placement_2skills_reading_score ??
              (!storedIs4Skills && !has4Placement ? u.placement_reading_score : 0) ??
              0,
          ),
        )
        const p2ExplicitLr = Math.max(
          0,
          Number(
            u.placement_2skills_test_score ??
              (!storedIs4Skills && !has4Placement ? u.placement_test_score : 0) ??
              0,
          ),
        )
        const p2Lr = p2Listening + p2Reading > 0 ? Math.min(990, p2Listening + p2Reading) : Math.min(990, p2ExplicitLr)
        const has2Placement = p2Lr > 0

        const target2 = Math.max(0, Number(u.target_toeic_2skills_score ?? 0))
        const target4Lr = Math.max(0, Number(u.target_toeic_4skills_score ?? 0))
        const target4Sw = Math.max(0, Number(u.target_toeic_4skills_sw_score ?? 0))
        const fallbackTarget = Math.max(0, Number(u.target_toeic_score ?? 0))

        const targetLabel =
          target2 > 0 || target4Lr > 0
            ? [
                target2 > 0 ? `2KN ${target2}+` : null,
                target4Lr > 0
                  ? `4KN ${target4Lr}+${target4Sw > 0 ? ` · S&W ${target4Sw}+` : ''}`
                  : null,
              ]
                .filter(Boolean)
                .join(' | ')
            : fallbackTarget > 0
              ? `Target ${fallbackTarget}+`
              : isVi
                ? 'Chưa đặt mục tiêu'
                : 'No target set'

        return (
          <div className="space-y-1.5">
            <div className="flex items-center gap-1 text-[11px] font-bold text-teal-600 dark:text-teal-400 tabular-nums">
              <Target className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate" title={targetLabel}>
                {targetLabel}
              </span>
            </div>

            <div className="space-y-1 text-[11px] tabular-nums">
              <div className="flex items-center gap-1.5">
                <Trophy className="w-3 h-3 shrink-0 text-blue-500" />
                <span className="font-bold text-slate-600 dark:text-slate-300 shrink-0">
                  {isVi ? '2KN:' : '2S:'}
                </span>
                {has2Placement ? (
                  <span className="font-semibold text-blue-600 dark:text-blue-400">
                    {p2Lr}
                    <span className="text-[10px] font-normal text-slate-400">/990</span>
                  </span>
                ) : (
                  <span className="text-slate-400 dark:text-slate-500 italic">
                    {isVi ? 'Chưa test' : 'Not tested'}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <Trophy className="w-3 h-3 shrink-0 text-violet-500" />
                <span className="font-bold text-slate-600 dark:text-slate-300 shrink-0">
                  {isVi ? '4KN:' : '4S:'}
                </span>
                {has4Placement ? (
                  <span
                    className="font-semibold text-violet-600 dark:text-violet-400 truncate"
                    title={`L&R ${p4Lr}/990 · S&W ${p4Sw}/400 (L ${p4Listening}, R ${p4Reading}, S ${p4Speaking}, W ${p4Writing})`}
                  >
                    {p4Total}
                    <span className="text-[10px] font-normal text-slate-400">/1390</span>
                    <span className="ml-1 text-[10px] font-medium text-slate-500 dark:text-slate-400">
                      ({p4Lr} + {p4Sw})
                    </span>
                  </span>
                ) : (
                  <span className="text-slate-400 dark:text-slate-500 italic">
                    {isVi ? 'Chưa test' : 'Not tested'}
                  </span>
                )}
              </div>
            </div>
          </div>
        )
      },
    },
    {
      key: 'gamification',
      sortable: true,
      title: isVi ? 'Chuỗi chuyên cần' : 'Streak',
      width: 150,
      align: 'center',
      render: (u) => (
        <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-rose-500">
          <Flame className="w-3.5 h-3.5 fill-rose-500" />
          <span>{u.current_streak ?? 0} {isVi ? 'ngày' : 'days'}</span>
        </div>
      ),
    },
    {
      key: 'plan',
      sortable: true,
      title: isVi ? 'Gói học' : 'Plan',
      width: 220,
      minWidth: 220,
      align: 'center',
      render: (u) => {
        const currentSlug = normalizeUserPlanSlug(u)
        if (!onSelectPlan) {
          const matched = LEARNER_PLAN_OPTIONS.find((opt) => opt.value === currentSlug)
          return (
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                u.is_premium
                  ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'
                  : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 border-slate-200 dark:border-slate-700'
              }`}
            >
              {u.is_premium && <Crown className="w-3 h-3 text-amber-500" />}
              <span>{matched ? (isVi ? matched.labelVi : matched.labelEn) : (u.is_premium ? 'VIP Premium' : (isVi ? 'Miễn phí' : 'Free'))}</span>
            </span>
          )
        }

        return (
          <div onClick={(e) => e.stopPropagation()} className="flex justify-center">
            <CustomSelect<LearnerPlanSlug>
              size="sm"
              value={currentSlug}
              onChange={(nextSlug) => {
                if (nextSlug !== currentSlug) {
                  onSelectPlan(u, nextSlug)
                }
              }}
              className="w-[196px]"
              options={LEARNER_PLAN_OPTIONS.map((opt) => ({
                value: opt.value,
                label: isVi ? opt.labelVi : opt.labelEn,
                icon: opt.value !== 'free' ? <Crown className="w-3.5 h-3.5 text-amber-500 shrink-0" /> : undefined,
              }))}
            />
          </div>
        )
      },
    },
    {
      key: 'status',
      sortable: true,
      title: isVi ? 'Trạng thái' : 'Status',
      width: 120,
      align: 'center',
      render: (u) => (
        <span
          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
            u.status === 'ACTIVE'
              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
              : u.status === 'DELETED'
                ? 'bg-slate-500/10 text-slate-600 dark:text-slate-300 border-slate-500/20'
                : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20'
          }`}
        >
          {u.status === 'ACTIVE'
            ? (isVi ? 'Hoạt động' : 'Active')
            : u.status === 'DELETED'
              ? (isVi ? 'Đã xóa' : 'Deleted')
              : (isVi ? 'Tạm khóa' : 'Blocked')}
        </span>
      ),
    },
    {
      key: 'actions',
      title: isVi ? 'Thao tác' : 'Actions',
      width: 190,
      align: 'center',
      fixed: false,
      render: (u) => {
        const isActive = u.status === 'ACTIVE'
        // Tài khoản học viên tự xóa: chỉ cho phép khôi phục
        const isDeleted = u.status === 'DELETED'
        return (
          <TableRowActions
            isVi={isVi}
            onView={() => handleView(u.user_id)}
            extraActions={
              <>
                {onRemindLearner && (
                  <Tooltip title={isVi ? 'Nhắc nhở học tập' : 'Send study reminder'}>
                    <Button
                      size="small"
                      icon={<Bell size={14} />}
                      onClick={() => onRemindLearner(u)}
                      className="!text-blue-600 !border-blue-200/80 !bg-blue-50/80 hover:!bg-blue-100 hover:!border-blue-300 dark:!bg-blue-950/60 dark:!border-blue-800 dark:!text-blue-400 dark:hover:!bg-blue-900/60 shadow-2xs"
                    />
                  </Tooltip>
                )}
                {onOpenAiQuotaModal && (
                  <Tooltip title={isVi ? 'Hạn mức & Reset AI' : 'AI Quota & Reset'}>
                    <Button
                      size="small"
                      icon={<Sparkles size={14} />}
                      onClick={() => onOpenAiQuotaModal(u)}
                      className="!text-purple-600 !border-purple-200/80 !bg-purple-50/80 hover:!bg-purple-100 hover:!border-purple-300 dark:!bg-purple-950/60 dark:!border-purple-800 dark:!text-purple-400 dark:hover:!bg-purple-900/60 shadow-2xs"
                    />
                  </Tooltip>
                )}
                {onOpenStatusModal && (
                  <ActionPopconfirmButton
                    title={
                      isDeleted
                        ? (isVi ? 'Khôi phục tài khoản học viên đã xóa?' : 'Restore this deleted learner account?')
                        : isActive
                          ? (isVi ? 'Khóa tài khoản học viên này?' : 'Block this learner account?')
                          : (isVi ? 'Mở khóa tài khoản học viên?' : 'Unblock this learner account?')
                    }
                    description={
                      isDeleted
                        ? (isVi
                            ? 'Học viên đã tự xóa tài khoản. Khôi phục sẽ cho phép đăng nhập lại với toàn bộ dữ liệu học tập cũ.'
                            : 'The learner deleted this account. Restoring lets them sign in again with all previous study data.')
                        : isActive
                          ? (isVi ? 'Học viên này sẽ bị tạm dừng truy cập vào hệ thống.' : 'This learner will be suspended from accessing the system.')
                          : (isVi ? 'Học viên này sẽ có thể đăng nhập lại vào hệ thống.' : 'This learner will be able to log into the platform again.')
                    }
                    okText={isDeleted ? (isVi ? 'Khôi phục' : 'Restore') : isActive ? (isVi ? 'Khóa tài khoản' : 'Block') : (isVi ? 'Mở khóa' : 'Unblock')}
                    cancelText={isVi ? 'Hủy' : 'Cancel'}
                    okType={isActive ? 'danger' : 'primary'}
                    tooltipTitle={isDeleted ? (isVi ? 'Khôi phục tài khoản' : 'Restore account') : isActive ? (isVi ? 'Khóa tài khoản' : 'Block') : (isVi ? 'Mở khóa' : 'Unblock')}
                    danger={isActive}
                    icon={isDeleted ? <ArchiveRestore size={14} /> : isActive ? <Ban size={14} /> : <CheckCircle size={14} />}
                    className={
                      isActive
                        ? '!text-rose-600 !border-rose-200/80 !bg-rose-50/80 hover:!bg-rose-100 hover:!border-rose-300 dark:!bg-rose-950/60 dark:!border-rose-800 dark:!text-rose-400 dark:hover:!bg-rose-900/60 shadow-2xs'
                        : '!text-emerald-600 !border-emerald-200/80 !bg-emerald-50/80 hover:!bg-emerald-100 hover:!border-emerald-300 dark:!bg-emerald-950/60 dark:!border-emerald-800 dark:!text-emerald-400 dark:hover:!bg-emerald-900/60 shadow-2xs'
                    }
                    onConfirm={() => onOpenStatusModal(u, isActive ? 'ban' : 'unban')}
                  />
                )}
                {onResetData && (
                  <ActionPopconfirmButton
                    title={isVi ? 'Khởi tạo lại toàn bộ dữ liệu học tập?' : 'Reset all learner study data?'}
                    description={
                      isVi
                        ? 'Hủy toàn bộ khóa học đã đăng ký, xóa tiến độ bài học, bài nộp 4 kỹ năng, từ vựng, lượt thi TOEIC, đơn hàng thanh toán và đưa tài khoản về trạng thái ban đầu. Chỉ giữ lại tài khoản đăng nhập.'
                        : 'Clear all course enrollments, lesson progress, 4-skill submissions, vocabulary, TOEIC attempts, and payment orders. Only login account is retained.'
                    }
                    okText={isVi ? 'Khởi tạo lại' : 'Reset'}
                    cancelText={isVi ? 'Hủy' : 'Cancel'}
                    okType="danger"
                    tooltipTitle={isVi ? 'Khởi tạo lại toàn bộ dữ liệu học tập' : 'Reset learner data'}
                    icon={<RotateCcw size={14} />}
                    className="!text-amber-600 !border-amber-200/80 !bg-amber-50/80 hover:!bg-amber-100 hover:!border-amber-300 dark:!bg-amber-950/60 dark:!border-amber-800 dark:!text-amber-400 dark:hover:!bg-amber-900/60 shadow-2xs"
                    onConfirm={() => onResetData(u)}
                  />
                )}
              </>
            }
          />
        )
      },
    },
  ]
}

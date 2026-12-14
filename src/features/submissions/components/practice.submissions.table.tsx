// Bảng hiển thị danh sách bài nộp và yêu cầu phúc khảo phần luyện tập Speaking và Writing.

import { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Button, DatePicker } from 'antd'
import dayjs, { type Dayjs } from 'dayjs'
import { FileCheck2, Clock, CheckCircle2 } from 'lucide-react'
import { DataTable, type DataTableColumn } from '@/components/data.table'
import { TableTextCell } from '@/components/table.text.cell'
import { CustomSelect } from '@/components/custom.select'
import { StatCard } from '@/components/stat.card'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { usePermission } from '@/features/rbac/hooks/use.permission'
import { GradingClaimBadge } from '@/features/submissions/components/grading.claim.badge'
import {
  SubmissionActionButton,
  SubmissionAiScoreCell,
  SubmissionDateCell,
  SubmissionPageHeader,
  SubmissionStatusBadge,
  SubmissionStudentCell,
  SubmissionTeacherAssessmentCell,
  SubmissionTypeBadge,
} from '@/features/submissions/components/submission.table.cells'
import {
  SUBMISSION_COLUMN_TITLES,
  SUBMISSION_COLUMN_WIDTHS,
} from '@/features/submissions/helpers/submission.table.config'
import { toast } from '@/store/toast.store'
import { practiceReviewService, type PracticeSkill, type PracticeSubmission } from '@/features/submissions/services/practice.review.service'
import { practiceExerciseLabels } from '@/features/submissions/helpers/practice.submission.display'
import { practiceTeacherAssessment } from '@/features/submissions/helpers/practice.teacher.assessment'
import { evaluateDiscrepancy } from '@/features/submissions/helpers/grading.comparison'
import { userService } from '@/features/users/services/user.service'
import { meaningfulReviewerName, useReviewerNames } from '@/features/submissions/hooks/use.reviewer.names'
import { tUi, useUiLanguage, uiLocale } from '@/i18n/ui.text'

const { RangePicker } = DatePicker

export function PracticeSubmissionsTable({ skill, onOpenReview }: {
  skill: PracticeSkill
  onOpenReview?: (id: string) => void
}) {
  useUiLanguage()
  const navigate = useNavigate()
  const [statuses, setStatuses] = useState<string[]>([])
  const [standards, setStandards] = useState<string[]>([])
  const [search, setSearch] = useState('')
  const [dateRange, setDateRange] = useState<[Dayjs | null, Dayjs | null] | null>(null)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const user = useAuthStore((state) => state.user)
  const { isAdmin, can } = usePermission()
  const canViewUserProfile = can('GET', '/users/admin/users') || can('GET', '/users/profile/:userId')
  const canGrade =
    can('POST', '/practice/admin/submissions/:skill/:id/independent/:action') ||
    can('POST', '/practice/admin/submissions/:skill/:id/review')
  const canOpenDetail =
    can('GET', '/practice/admin/submissions/:skill/:id') ||
    can('POST', '/practice/admin/submissions/:skill/:id/independent/:action')
  const client = useQueryClient()

  const fromDate = dateRange?.[0] ? dateRange[0].startOf('day').toISOString() : undefined
  const toDate = dateRange?.[1] ? dateRange[1].endOf('day').toISOString() : undefined

  const statusQuery = statuses.length > 0 ? statuses.join(',') : 'ALL'
  const standardQuery = standards.length > 0 ? standards.join(',') : ''

  const query = useQuery({
    queryKey: ['practice-submissions', user?.user_id, skill, statusQuery, standardQuery, search, fromDate, toDate, page, pageSize],
    placeholderData: keepPreviousData,
    queryFn: () => practiceReviewService.list(skill, {
      status: statusQuery,
      search,
      page,
      limit: pageSize,
      ...(standardQuery ? { standard: standardQuery } : {}),
      ...(fromDate ? { from_date: fromDate } : {}),
      ...(toDate ? { to_date: toDate } : {}),
    }),
  })

  const items = useMemo(() => query.data?.items || [], [query.data?.items])

  const displayItems = useMemo(() => {
    if (!dateRange || !dateRange[0] || !dateRange[1]) return items
    const start = dateRange[0].startOf('day')
    const end = dateRange[1].endOf('day')
    return items.filter((item) => {
      const dateVal = item.submitted_at || item.created_at
      if (!dateVal) return true
      const d = dayjs(dateVal)
      return (d.isAfter(start) || d.isSame(start)) && (d.isBefore(end) || d.isSame(end))
    })
  }, [items, dateRange])

  const userIds = useMemo(() => [...new Set(items.map((it) => it.user_id).filter(Boolean))], [items])

  const profilesQuery = useQuery({
    queryKey: ['practice-submissions-user-profiles', userIds],
    enabled: userIds.length > 0 && canViewUserProfile,
    queryFn: async () => {
      const map = new Map<string, { full_name?: string | null; email?: string | null; avatar_url?: string | null }>()
      await Promise.all(
        userIds.map(async (id) => {
          try {
            const p = await userService.getProfileById(id)
            if (p) map.set(id, p)
          } catch {
            return
          }
        })
      )
      return map
    },
    staleTime: 60000,
  })
  const profilesMap = profilesQuery.data
  const reviewerNames = useReviewerNames(
    items.flatMap((it) => [practiceTeacherAssessment(it)?.reviewer_id, it.review?.claimed_by]),
  )

  const retry = useMutation({
    mutationFn: (id: string) => practiceReviewService.retry(skill, id),
    onSuccess: () => {
      toast.success(tUi('Đã chấm lại bài luyện tập'))
      void client.invalidateQueries({ queryKey: ['practice-submissions'] })
    },
    onError: (error: Error) => toast.error(error.message || tUi('Chưa chấm được, bài vẫn được giữ để thử lại')),
  })

  const columns: DataTableColumn<PracticeSubmission>[] = [
    {
      key: 'student',
      dataIndex: 'user_full_name',
      title: SUBMISSION_COLUMN_TITLES.student,
      sortable: true,
      width: SUBMISSION_COLUMN_WIDTHS.student,
      render: (item) => {
        const profile = profilesMap?.get(item.user_id)
        const displayName =
          item.user_full_name || profile?.full_name || item.user_email || profile?.email || tUi('Học viên')
        const email = item.user_email || profile?.email || ''
        const avatarSrc = item.user_avatar || profile?.avatar_url || undefined
        return (
          <SubmissionStudentCell
            displayName={displayName}
            email={email}
            userId={item.user_id}
            avatarSrc={avatarSrc}
          />
        )
      },
    },
    {
      key: 'title',
      dataIndex: 'title',
      title: SUBMISSION_COLUMN_TITLES.title,
      sortable: true,
      width: SUBMISSION_COLUMN_WIDTHS.title,
      minWidth: 150,
      render: (item) => <TableTextCell text={item.title || tUi('Bài luyện tập')} />,
    },
    {
      key: 'type',
      dataIndex: 'exercise_type',
      title: SUBMISSION_COLUMN_TITLES.type,
      sortable: true,
      width: SUBMISSION_COLUMN_WIDTHS.type,
      align: 'center',
      render: (item) => {
        const label = practiceExerciseLabels[item.exercise_type || ''] || item.exercise_type || '—'
        return <SubmissionTypeBadge label={label} />
      },
    },
    {
      key: 'ai_score',
      dataIndex: 'ai_score',
      title: SUBMISSION_COLUMN_TITLES.aiScore,
      sortable: true,
      width: SUBMISSION_COLUMN_WIDTHS.aiScore,
      align: 'center',
      render: (item) => {
        const toeic = item.grading_standard === 'TOEIC'
        const value = toeic ? item.original_ai_raw_score : item.ai_score
        const scoreLabel = typeof value === 'number' ? `${value}/${toeic ? item.max_score ?? '—' : 100}` : null
        return <SubmissionAiScoreCell blindRequired={item.blind_required} scoreLabel={scoreLabel} />
      },
    },
    {
      key: 'teacher_assessment',
      title: SUBMISSION_COLUMN_TITLES.teacherAssessment,
      width: SUBMISSION_COLUMN_WIDTHS.teacherAssessment,
      align: 'center',
      render: (item) => {
        const assessment = practiceTeacherAssessment(item)
        const comparison = (
          item as unknown as {
            grading_comparison?: {
              is_large_discrepancy?: boolean
              rechecked_by_teacher?: boolean
              recheck_note?: string | null
            } | null
          }
        ).grading_comparison
        const evalDisc = assessment
          ? evaluateDiscrepancy({
              aiScore: item.ai_score,
              teacherScore: assessment.score,
              aiRawScore: item.original_ai_raw_score,
              teacherRawScore: item.review?.teacher_grading?.raw_score ?? item.review?.raw_score ?? null,
              maxScore: item.max_score ?? 100,
              gradingStandard: item.grading_standard || 'PRACTICAL',
            })
          : null
        const isLarge = Boolean(comparison?.is_large_discrepancy ?? evalDisc?.is_large)
        const discLabel =
          evalDisc?.unit === 'TOEIC_RAW' && evalDisc.raw_delta != null
            ? tUi('Lệch {{v0}}{{v1}} bậc', { v0: evalDisc.raw_delta > 0 ? '+' : '', v1: evalDisc.raw_delta })
            : evalDisc?.delta_points != null
              ? tUi('Lệch {{v0}}{{v1}}đ', { v0: evalDisc.delta_points > 0 ? '+' : '', v1: Math.round(evalDisc.delta_points) })
              : tUi('Lệch lớn')
        return (
          <SubmissionTeacherAssessmentCell
            blindRequired={item.blind_required}
            assessment={
              assessment
                ? {
                    score: assessment.score,
                    reviewer:
                      (assessment.reviewer === 'Giáo viên' && assessment.reviewer_id
                        ? reviewerNames.get(assessment.reviewer_id)
                        : undefined) || assessment.reviewer,
                    feedback: assessment.feedback,
                    reviewedAt: assessment.reviewed_at,
                    discrepancy: isLarge
                      ? {
                          isLarge: true,
                          label: discLabel,
                          rechecked: Boolean(comparison?.rechecked_by_teacher),
                          tooltip: comparison?.recheck_note
                            ? tUi('Đã rà soát xác nhận: {{v0}}', { v0: comparison.recheck_note })
                            : undefined,
                        }
                      : null,
                  }
                : null
            }
          />
        )
      },
    },
    {
      key: 'status',
      dataIndex: 'status',
      title: SUBMISSION_COLUMN_TITLES.status,
      sortable: true,
      width: SUBMISSION_COLUMN_WIDTHS.status,
      align: 'center',
      render: (item) => {
        if (item.grading_claims?.some((c) => Date.parse(c.lease_until) > Date.now())) {
          return <GradingClaimBadge claims={item.grading_claims} />
        }
        if (item.record_type === 'GRADING_REQUEST') {
          const isFailed = item.status === 'FAILED'
          return (
            <SubmissionStatusBadge
              label={isFailed ? tUi('Chấm lỗi') : tUi('Đang chấm')}
              tone={isFailed ? 'rose' : 'blue'}
              icon={isFailed ? 'alert' : 'clock'}
              tooltip={item.error}
            />
          )
        }
        if (item.review?.status === 'CLAIMED') {
          const claimedLabel =
            meaningfulReviewerName(item.review.claimed_name, item.review.claimed_by) ||
            (item.review.claimed_by ? reviewerNames.get(item.review.claimed_by) : undefined) ||
            tUi('Giáo viên')
          return (
            <SubmissionStatusBadge
              label={tUi('Đang chấm')}
              tone="indigo"
              icon="clock"
              tooltip={tUi('Đang chấm: {{v0}}', { v0: claimedLabel })}
            />
          )
        }
        if (item.review?.status === 'REQUESTED') {
          return <SubmissionStatusBadge label={tUi('Yêu cầu phúc khảo')} tone="amber" icon="clock" />
        }
        if (item.review?.status === 'RESOLVED') {
          return <SubmissionStatusBadge label={tUi('Đã kiểm tra')} tone="emerald" icon="check" />
        }
        return <SubmissionStatusBadge label={tUi('AI đã chấm')} tone="slate" icon="sparkles" />
      },
    },
    {
      key: 'submitted_at',
      dataIndex: 'created_at',
      title: SUBMISSION_COLUMN_TITLES.submittedAt,
      sortable: true,
      width: SUBMISSION_COLUMN_WIDTHS.submittedAt,
      align: 'center',
      render: (item) => <SubmissionDateCell date={item.submitted_at || item.created_at} />,
    },
    {
      key: 'reviewed_at',
      dataIndex: 'reviewed_at',
      title: SUBMISSION_COLUMN_TITLES.reviewedAt,
      sortable: true,
      width: SUBMISSION_COLUMN_WIDTHS.reviewedAt,
      align: 'center',
      initiallyHidden: true,
      render: (item) => <SubmissionDateCell date={item.review?.reviewed_at} />,
    },
    {
      key: 'actions',
      title: SUBMISSION_COLUMN_TITLES.actions,
      width: SUBMISSION_COLUMN_WIDTHS.actions,
      align: 'center',
      fixed: 'right',
      render: (item) => {
        const isAlreadyGraded =
          item.review?.status === 'RESOLVED' ||
          item.grading_status === 'FINALIZED' ||
          ['TEACHER_INDEPENDENT', 'TEACHER_CONSENSUS'].includes(item.score_source || '') ||
          Boolean(practiceTeacherAssessment(item))
        const isReadOnly = Boolean(item.read_only) || !canGrade || isAlreadyGraded
        const openDetail = () => {
          if (onOpenReview) onOpenReview(item.id)
          else navigate(`/submissions/practice/${skill.toLowerCase()}/${item.id}${isReadOnly ? '?viewOnly=1' : ''}`)
        }

        if (item.record_type === 'GRADING_REQUEST') {
          return (
            <div className="flex flex-col items-center gap-1.5">
              {canOpenDetail && (
                <SubmissionActionButton
                  label={isReadOnly ? tUi('Xem bài') : tUi('Chấm bài')}
                  onClick={openDetail}
                />
              )}
              {isAdmin && (
                <Button
                  size="small"
                  loading={retry.isPending && retry.variables === item.id}
                  disabled={retry.isPending || item.read_only}
                  onClick={() => retry.mutate(item.id)}
                  className="rounded-xl text-[11px] font-semibold whitespace-nowrap"
                >
                  {tUi('Thử lại')}
                </Button>
              )}
            </div>
          )
        }
        if (!canOpenDetail) return <span className="text-xs text-slate-400">—</span>
        return (
          <SubmissionActionButton
            label={isReadOnly ? tUi('Xem bài') : tUi('Xem & chấm')}
            onClick={openDetail}
          />
        )
      },
    },
  ]

  const reset = () => {
    setStatuses([])
    setStandards([])
    setSearch('')
    setDateRange(null)
    setPage(1)
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <SubmissionPageHeader
        title={tUi('Chấm điểm & Phúc khảo — Luyện tập {{v0}}', { v0: skill === 'SPEAKING' ? 'Speaking' : 'Writing' })}
        subtitle={tUi('Xem bài làm, đối chiếu điểm AI và xử lý yêu cầu phúc khảo. Yêu cầu chưa giải quyết được ưu tiên theo thời gian gửi.')}
        isRefreshing={query.isFetching}
        onRefresh={() => {
          void query.refetch()
        }}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard
          title={tUi('Bài Phù Hợp Bộ Lọc')}
          value={query.data?.total != null ? query.data.total.toLocaleString(uiLocale()) : '—'}
          subtitle={tUi('Tổng số bài làm theo tiêu chí đang lọc')}
          icon={FileCheck2}
          color="indigo"
          trend={query.data?.total != null && query.data.total > 0 ? `${query.data.total}` : undefined}
          trendType="neutral"
          loading={query.isFetching && !query.data}
        />
        <StatCard
          title={tUi('Yêu Cầu Phúc Khảo')}
          value={query.data?.pending != null ? query.data.pending.toLocaleString(uiLocale()) : '—'}
          subtitle={tUi('Học viên gửi yêu cầu giáo viên chấm lại')}
          icon={Clock}
          color="amber"
          trend={query.data?.pending != null && query.data.pending > 0 ? `${query.data.pending}` : undefined}
          trendType={query.data?.pending ? 'down' : 'neutral'}
          loading={query.isFetching && !query.data}
        />
        <StatCard
          title={tUi('Đã Kiểm Tra')}
          value={query.data?.reviewed != null ? query.data.reviewed.toLocaleString(uiLocale()) : '—'}
          subtitle={tUi('Bài làm đã hoàn tất đánh giá và cập nhật điểm')}
          icon={CheckCircle2}
          color="emerald"
          trend={
            query.data?.total && query.data.total > 0
              ? `${Math.round(((query.data.reviewed || 0) / query.data.total) * 100)}%`
              : undefined
          }
          trendType="up"
          loading={query.isFetching && !query.data}
        />
      </div>

      <DataTable<PracticeSubmission>
        data={displayItems}
        columns={columns}
        rowKey={(item) => item.id}
        isLoading={query.isLoading}
        error={query.error}
        retry={() => query.refetch()}
        emptyText={tUi('Không có bài luyện tập phù hợp bộ lọc.')}
        search={search}
        onSearchChange={(value) => {
          setSearch(value)
          setPage(1)
        }}
        searchPlaceholder={tUi('Tìm theo tên học viên, email hoặc tên bài...')}
        filterSlot={
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="w-52">
              <CustomSelect<string[]>
                mode="multiple"
                allowClear
                value={statuses}
                onChange={(values) => {
                  setStatuses(values)
                  setPage(1)
                }}
                placeholder={tUi('Trạng thái bài nộp')}
                options={[
                  { value: 'REQUESTED', label: tUi('Yêu cầu phúc khảo') },
                  { value: 'RESOLVED', label: tUi('Đã kiểm tra') },
                  { value: 'NONE', label: tUi('Chưa kiểm tra') },
                  ...(isAdmin ? [{ value: 'FAILED', label: tUi('Bài chưa chấm xong / lỗi') }] : []),
                ]}
              />
            </div>
            <div className="w-44">
              <CustomSelect<string[]>
                mode="multiple"
                allowClear
                value={standards}
                onChange={(values) => {
                  setStandards(values)
                  setPage(1)
                }}
                placeholder={tUi('Thang điểm')}
                options={[
                  { value: 'PRACTICAL', label: tUi('Thực hành /100') },
                  { value: 'TOEIC', label: 'TOEIC' },
                ]}
              />
            </div>
            <div className="w-60 sm:w-64">
              <RangePicker
                value={dateRange}
                onChange={(dates) => {
                  setDateRange(dates)
                  setPage(1)
                }}
                format="DD/MM/YYYY"
                placeholder={[tUi('Từ ngày'), tUi('Đến ngày')]}
                allowClear
                className="w-full rounded-xl border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs h-10 shadow-2xs"
              />
            </div>
          </div>
        }
        onResetFilters={reset}
        pagination={{
          currentPage: page,
          pageSize,
          totalItems: query.data?.total || 0,
          onPageChange: setPage,
          onPageSizeChange: (value) => {
            setPageSize(value)
            setPage(1)
          },
        }}
      />
    </div>
  )
}

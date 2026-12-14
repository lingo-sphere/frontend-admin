// Component hiển thị danh sách phiên kiểm tra khóa học với cấu trúc cột và thiết kế đồng nhất mục Chấm điểm & Phúc khảo.

import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import dayjs, { type Dayjs } from 'dayjs'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { DatePicker } from 'antd'
import { Layers, CheckCircle2, AlertTriangle } from 'lucide-react'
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
  type SubmissionTeacherAssessmentData,
} from '@/features/submissions/components/submission.table.cells'
import {
  SUBMISSION_COLUMN_TITLES,
  SUBMISSION_COLUMN_WIDTHS,
} from '@/features/submissions/helpers/submission.table.config'
import { type CourseSimple } from '@/features/courses/hooks/use.course.learners.data'
import { progressService, type CourseTestSession } from '@/features/progress/services/progress.service'
import { evaluateDiscrepancy } from '@/features/submissions/helpers/grading.comparison'
import { userService } from '@/features/users/services/user.service'
import { meaningfulReviewerName, useReviewerNames } from '@/features/submissions/hooks/use.reviewer.names'
import { tUi, uiLocale, useUiLanguage } from '@/i18n/ui.text'

const { RangePicker } = DatePicker

type SessionRow = CourseTestSession & {
  course_title: string
  user_email: string
  user_full_name?: string
  user_avatar?: string
}

const testTypes: Record<string, string> = {
  challenge: 'Challenge',
  'post-mini': 'Kiểm tra chương',
  'final-test': 'Kiểm tra cuối khóa',
}

const statuses: Record<string, string> = {
  IN_PROGRESS: 'Đang làm',
  SUBMITTED: 'Đã nộp',
  EXPIRED: 'Hết hạn',
  AWAITING_GRADING: 'Chờ chấm',
  FINALIZING: 'Đang xử lý',
}

function sessionReviewerId(row: SessionRow): string | null {
  return row.teacher_consensus_summary?.ratings?.[0]?.reviewer_id || row.teacher_id || null
}

function getSessionTeacherAssessment(row: SessionRow, reviewerNames?: Map<string, string>): SubmissionTeacherAssessmentData | null {
  if (row.blind_required) return null
  const reviewerId = sessionReviewerId(row)
  const firstRatingName = row.teacher_consensus_summary?.ratings?.[0] as { reviewer_name?: string | null; label?: string } | undefined
  // Tên giáo viên đã chấm: tên lưu kèm phiếu → teacher_name → tra theo reviewer_id
  const reviewerName =
    meaningfulReviewerName(firstRatingName?.reviewer_name, reviewerId) ||
    meaningfulReviewerName(firstRatingName?.label, reviewerId) ||
    meaningfulReviewerName(row.teacher_name, reviewerId) ||
    (reviewerId ? reviewerNames?.get(reviewerId) : undefined) ||
    'Giáo viên'
  const autoScore =
    typeof row.original_auto_result?.score === 'number' && Number.isFinite(row.original_auto_result.score)
      ? row.original_auto_result.score
      : null
  const buildDiscrepancy = (teacherScore: number) => {
    if (autoScore == null) return null
    const disc = evaluateDiscrepancy({ aiScore: autoScore, teacherScore, gradingStandard: 'PRACTICAL' })
    if (!disc.is_large || disc.delta_points == null) return null
    return {
      isLarge: true,
      label: `Lệch ${disc.delta_points > 0 ? '+' : ''}${Math.round(disc.delta_points)}đ`,
      rechecked: true,
    }
  }
  const consensus = row.teacher_consensus_summary
  if (consensus && typeof consensus.score === 'number' && Number.isFinite(consensus.score)) {
    return {
      score: consensus.score,
      reviewer: reviewerName,
      feedback: consensus.feedback?.trim() || row.teacher_feedback?.trim() || null,
      reviewedAt: consensus.finalized_at || row.reviewed_at || null,
      discrepancy: buildDiscrepancy(consensus.score),
    }
  }
  if (typeof row.teacher_score === 'number' && Number.isFinite(row.teacher_score)) {
    return {
      score: row.teacher_score,
      reviewer: reviewerName,
      feedback: row.teacher_feedback?.trim() || null,
      reviewedAt: row.reviewed_at || null,
      discrepancy: buildDiscrepancy(row.teacher_score),
    }
  }
  return null
}

function getSessionAiScoreLabel(row: SessionRow): string | null {
  if (row.blind_required) return null
  const autoScore = row.original_auto_result?.score
  if (typeof autoScore === 'number' && Number.isFinite(autoScore)) {
    return `${autoScore}/100`
  }
  if (row.teacher_score == null && typeof row.score === 'number' && Number.isFinite(row.score)) {
    return `${row.score}/100`
  }
  return null
}

export function CourseTestSessionsTab({
  title,
  subtitle,
  courses,
  selectedCourseId,
  onSelectCourseId,
  isLoadingCourses,
  coursesError,
}: {
  title: string
  subtitle: string
  courses: CourseSimple[]
  selectedCourseId: string
  onSelectCourseId: (id: string) => void
  isLoadingCourses: boolean
  coursesError: Error | null
}) {
  useUiLanguage()
  const navigate = useNavigate()
  const client = useQueryClient()
  const reviewer = useAuthStore((s) => s.user?.user_id || s.profile?.user_id)
  const { can } = usePermission()
  const canViewUserProfile = can('GET', '/users/admin/users') || can('GET', '/users/profile/:userId')
  const canViewSessionDetail =
    can('GET', '/progress/teacher/courses/:courseId/test-sessions/:sessionId') ||
    can('POST', '/progress/teacher/independent/courses/:courseId/sessions/:id/:action')
  const canGradeSession =
    can('POST', '/progress/teacher/independent/courses/:courseId/sessions/:id/:action') ||
    can('POST', '/progress/teacher/courses/:courseId/test-sessions/:sessionId/review')
  const [types, setTypes] = useState<string[]>([])
  const [statusFilters, setStatusFilters] = useState<string[]>([])
  const [search, setSearch] = useState('')
  const [dateRange, setDateRange] = useState<[Dayjs | null, Dayjs | null] | null>(null)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  const selectedCourseIds = useMemo(
    () =>
      selectedCourseId && selectedCourseId !== 'ALL'
        ? selectedCourseId.split(',').map((id) => id.trim()).filter(Boolean)
        : [],
    [selectedCourseId]
  )

  const targetCourses = useMemo(
    () => courses.filter((c) => selectedCourseIds.length === 0 || selectedCourseIds.includes(c.id)),
    [courses, selectedCourseIds]
  )

  const { data: rows = [], isLoading, isFetching, error, refetch } = useQuery({
    queryKey: ['course-test-sessions', reviewer, targetCourses.map((c) => c.id).sort().join(',')],
    enabled: targetCourses.length > 0,
    queryFn: async (): Promise<SessionRow[]> => {
      const results = await Promise.all(
        targetCourses.map(async (course) => {
          const sessions = await progressService.getCourseTestSessions(course.id)
          return sessions.map((session) => ({ ...session, course_title: course.title }))
        })
      )
      const sessions = results.flat()
      const userIds = canViewUserProfile ? [...new Set(sessions.map((s) => s.user_id))] : []
      const profiles = new Map(
        await Promise.all(
          userIds.map(async (id) => {
            return [
              id,
              await client
                .fetchQuery({
                  queryKey: ['user-profile', id],
                  staleTime: 300000,
                  queryFn: () => userService.getProfileById(id),
                })
                .catch(() => null),
            ] as const
          })
        )
      )
      return sessions
        .map((s) => {
          const prof = profiles.get(s.user_id)
          return {
            ...s,
            user_full_name: prof?.full_name || '',
            user_email: prof?.email || '',
            user_avatar: prof?.avatar_url || '',
          }
        })
        .sort((a, b) => Date.parse(b.started_at) - Date.parse(a.started_at))
    },
  })

  const reviewerNames = useReviewerNames(rows.map((row) => sessionReviewerId(row)))

  const filtered = useMemo(() => {
    return rows.filter((row) => {
      const matchesType = types.length === 0 || types.includes(row.test_type)
      const matchesStatus = statusFilters.length === 0 || statusFilters.includes(row.status)
      const q = search.trim().toLowerCase()
      const matchesSearch =
        !q || `${row.user_id} ${row.user_full_name || ''} ${row.user_email} ${row.course_title}`.toLowerCase().includes(q)

      const matchesDate =
        !dateRange ||
        !dateRange[0] ||
        !dateRange[1] ||
        (() => {
          const dateStr = row.submitted_at || row.started_at
          if (!dateStr) return false
          const d = dayjs(dateStr)
          const start = dateRange[0].startOf('day')
          const end = dateRange[1].endOf('day')
          return (d.isAfter(start) || d.isSame(start)) && (d.isBefore(end) || d.isSame(end))
        })()

      return matchesType && matchesStatus && matchesSearch && matchesDate
    })
  }, [rows, types, statusFilters, search, dateRange])

  const columns: DataTableColumn<SessionRow>[] = [
    {
      key: 'student',
      dataIndex: 'user_full_name',
      title: SUBMISSION_COLUMN_TITLES.student,
      sortable: true,
      width: SUBMISSION_COLUMN_WIDTHS.student,
      render: (row) => (
        <SubmissionStudentCell
          displayName={row.user_full_name || row.user_email || tUi('Học viên')}
          email={row.user_email}
          userId={row.user_id}
          avatarSrc={row.user_avatar}
        />
      ),
    },
    {
      key: 'title',
      dataIndex: 'course_title',
      title: SUBMISSION_COLUMN_TITLES.title,
      sortable: true,
      width: SUBMISSION_COLUMN_WIDTHS.title,
      minWidth: 150,
      render: (row) => <TableTextCell text={row.course_title} />,
    },
    {
      key: 'type',
      dataIndex: 'test_type',
      title: SUBMISSION_COLUMN_TITLES.type,
      sortable: true,
      width: SUBMISSION_COLUMN_WIDTHS.type,
      align: 'center',
      render: (row) => (
        <SubmissionTypeBadge
          label={testTypes[row.test_type] || row.test_type}
          sublabel={row.test_type !== 'final-test' && row.order_index ? `Chương ${row.order_index}` : null}
        />
      ),
    },
    {
      key: 'ai_score',
      dataIndex: 'score',
      title: SUBMISSION_COLUMN_TITLES.aiScore,
      sortable: true,
      width: SUBMISSION_COLUMN_WIDTHS.aiScore,
      align: 'center',
      render: (row) => (
        <SubmissionAiScoreCell
          blindRequired={row.blind_required}
          scoreLabel={getSessionAiScoreLabel(row)}
        />
      ),
    },
    {
      key: 'teacher_assessment',
      title: SUBMISSION_COLUMN_TITLES.teacherAssessment,
      width: SUBMISSION_COLUMN_WIDTHS.teacherAssessment,
      align: 'center',
      render: (row) => (
        <SubmissionTeacherAssessmentCell
          blindRequired={row.blind_required}
          assessment={getSessionTeacherAssessment(row, reviewerNames)}
        />
      ),
    },
    {
      key: 'status',
      dataIndex: 'status',
      title: SUBMISSION_COLUMN_TITLES.status,
      sortable: true,
      width: SUBMISSION_COLUMN_WIDTHS.status,
      align: 'center',
      render: (row) => {
        if (row.grading_claims?.some((c) => Date.parse(c.lease_until) > Date.now())) {
          return <GradingClaimBadge claims={row.grading_claims} />
        }

        const resultTag =
          row.is_passed == null
            ? null
            : { label: row.is_passed ? 'Đạt' : 'Chưa đạt', passed: row.is_passed }

        if (row.reviewed_at || typeof row.teacher_score === 'number') {
          return (
            <SubmissionStatusBadge
              label="Đã kiểm tra"
              tone="emerald"
              icon="check"
              resultTag={resultTag}
            />
          )
        }

        if (row.status === 'SUBMITTED') {
          return (
            <SubmissionStatusBadge
              label="Đã nộp"
              tone="emerald"
              icon="check"
              resultTag={resultTag}
            />
          )
        }
        if (row.status === 'AWAITING_GRADING') {
          return (
            <SubmissionStatusBadge
              label="Chờ chấm"
              tone="amber"
              icon="clock"
              resultTag={resultTag}
            />
          )
        }
        if (row.status === 'FINALIZING') {
          return (
            <SubmissionStatusBadge
              label="Đang xử lý"
              tone="blue"
              icon="clock"
              resultTag={resultTag}
            />
          )
        }
        if (row.status === 'EXPIRED') {
          return (
            <SubmissionStatusBadge
              label="Hết hạn"
              tone="rose"
              icon="alert"
              resultTag={resultTag}
            />
          )
        }
        if (row.status === 'IN_PROGRESS') {
          return (
            <SubmissionStatusBadge
              label="Đang làm"
              tone="indigo"
              icon="sparkles"
              resultTag={resultTag}
            />
          )
        }
        return (
          <SubmissionStatusBadge
            label={statuses[row.status] || row.status}
            tone="slate"
            resultTag={resultTag}
          />
        )
      },
    },
    {
      key: 'submitted_at',
      dataIndex: 'submitted_at',
      title: SUBMISSION_COLUMN_TITLES.submittedAt,
      sortable: true,
      width: SUBMISSION_COLUMN_WIDTHS.submittedAt,
      align: 'center',
      render: (row) => <SubmissionDateCell date={row.submitted_at || row.started_at} />,
    },
    {
      key: 'reviewed_at',
      dataIndex: 'reviewed_at',
      title: SUBMISSION_COLUMN_TITLES.reviewedAt,
      sortable: true,
      width: SUBMISSION_COLUMN_WIDTHS.reviewedAt,
      align: 'center',
      initiallyHidden: true,
      render: (row) => <SubmissionDateCell date={row.reviewed_at} />,
    },
    {
      key: 'actions',
      title: SUBMISSION_COLUMN_TITLES.actions,
      width: SUBMISSION_COLUMN_WIDTHS.actions,
      align: 'center',
      fixed: 'right',
      render: (row) => {
        if (!canViewSessionDetail) {
          return <span className="text-xs text-slate-400">—</span>
        }
        const isPendingGrading = ['IN_PROGRESS', 'AWAITING_GRADING', 'FINALIZING'].includes(row.status)
        const isAlreadyGraded =
          !isPendingGrading &&
          (row.grading_status === 'FINALIZED' ||
            ['TEACHER_INDEPENDENT', 'TEACHER_CONSENSUS'].includes(row.score_source || '') ||
            Boolean(getSessionTeacherAssessment(row)) ||
            Boolean(row.reviewed_at))
        const isReadOnly = Boolean(row.read_only) || !canGradeSession || isAlreadyGraded
        return (
          <SubmissionActionButton
            label={isReadOnly ? 'Xem bài' : 'Xem & chấm'}
            onClick={() =>
              navigate(`/submissions/courses/${row.course_id}/sessions/${row._id}${isReadOnly ? '?viewOnly=1' : ''}`)
            }
          />
        )
      },
    },
  ]

  const submittedCount = filtered.filter((r) => r.status === 'SUBMITTED').length
  const expiredCount = filtered.filter((r) => r.status === 'EXPIRED').length

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <SubmissionPageHeader
        title={title}
        subtitle={subtitle}
        isRefreshing={isLoadingCourses || isFetching}
        onRefresh={() => {
          void refetch()
        }}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard
          title="Tổng Phiên Kiểm Tra"
          value={filtered.length.toLocaleString(uiLocale())}
          subtitle="Lượt làm bài kiểm tra theo tiêu chí lọc"
          icon={Layers}
          color="indigo"
          trend={filtered.length > 0 ? `${filtered.length}` : undefined}
          trendType="neutral"
          loading={isLoadingCourses || isLoading}
        />
        <StatCard
          title="Bài Đã Nộp"
          value={submittedCount.toLocaleString(uiLocale())}
          subtitle="Học viên hoàn thành bài kiểm tra"
          icon={CheckCircle2}
          color="emerald"
          trend={filtered.length > 0 ? `${Math.round((submittedCount / filtered.length) * 100)}%` : undefined}
          trendType="up"
          loading={isLoadingCourses || isLoading}
        />
        <StatCard
          title="Phiên Hết Hạn"
          value={expiredCount.toLocaleString(uiLocale())}
          subtitle="Phiên làm bài bị quá thời gian quy định"
          icon={AlertTriangle}
          color="rose"
          trend={expiredCount > 0 ? `${expiredCount}` : undefined}
          trendType={expiredCount > 0 ? 'down' : 'neutral'}
          loading={isLoadingCourses || isLoading}
        />
      </div>

      <DataTable<SessionRow>
        columns={columns}
        data={filtered.slice((page - 1) * pageSize, page * pageSize)}
        rowKey={(row) => row._id}
        isLoading={isLoadingCourses || isLoading}
        error={coursesError || error}
        retry={() => refetch()}
        emptyText="Chưa có phiên kiểm tra trong khóa học đã chọn"
        search={search}
        onSearchChange={(value) => {
          setSearch(value)
          setPage(1)
        }}
        searchPlaceholder={tUi('Tìm theo tên học viên, email hoặc khóa học...')}
        filterSlot={
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="w-56">
              <CustomSelect<string[]>
                mode="multiple"
                allowClear
                value={selectedCourseIds}
                onChange={(vals) => {
                  onSelectCourseId(vals.length > 0 ? vals.join(',') : 'ALL')
                  setPage(1)
                }}
                placeholder="Khóa học"
                options={courses.map((c) => ({ value: c.id, label: c.title }))}
              />
            </div>
            <div className="w-44">
              <CustomSelect<string[]>
                mode="multiple"
                allowClear
                value={types}
                onChange={(values) => {
                  setTypes(values)
                  setPage(1)
                }}
                placeholder="Loại bài"
                options={Object.entries(testTypes).map(([val, lbl]) => ({ value: val, label: lbl }))}
              />
            </div>
            <div className="w-44">
              <CustomSelect<string[]>
                mode="multiple"
                allowClear
                value={statusFilters}
                onChange={(values) => {
                  setStatusFilters(values)
                  setPage(1)
                }}
                placeholder="Trạng thái"
                options={Object.entries(statuses).map(([val, lbl]) => ({ value: val, label: lbl }))}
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
                placeholder={['Từ ngày', 'Đến ngày']}
                allowClear
                className="w-full rounded-xl border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs h-10 shadow-2xs"
              />
            </div>
          </div>
        }
        onResetFilters={() => {
          onSelectCourseId('ALL')
          setTypes([])
          setStatusFilters([])
          setSearch('')
          setDateRange(null)
          setPage(1)
        }}
        pagination={{
          currentPage: page,
          pageSize,
          totalItems: filtered.length,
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

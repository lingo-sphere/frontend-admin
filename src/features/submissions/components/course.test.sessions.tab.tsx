// Component hiển thị danh sách các phiên kiểm tra khóa học và thống kê tổng quan.
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import dayjs, { type Dayjs } from 'dayjs'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Button, Tooltip, DatePicker } from 'antd'
import { Layers, CheckCircle2, AlertTriangle, RotateCcw } from 'lucide-react'
import { DataTable, type DataTableColumn } from '@/components/data.table'
import { TableTextCell } from '@/components/table.text.cell'
import { CustomSelect } from '@/components/custom.select'
import { StatCard } from '@/components/stat.card'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { usePermission } from '@/features/rbac/hooks/use.permission'
import { GradingClaimBadge } from '@/features/submissions/components/grading.claim.badge'
import { type CourseSimple } from '@/features/courses/hooks/use.course.learners.data'
import { progressService, type CourseTestSession } from '@/features/progress/services/progress.service'
import { userService } from '@/features/users/services/user.service'
import { resolveMediaUrl } from '@/lib/media.utils'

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

export function CourseTestSessionsTab({
  courses,
  selectedCourseId,
  onSelectCourseId,
  isLoadingCourses,
  coursesError,
}: {
  courses: CourseSimple[]
  selectedCourseId: string
  onSelectCourseId: (id: string) => void
  isLoadingCourses: boolean
  coursesError: Error | null
}) {
  const navigate = useNavigate()
  const client = useQueryClient()
  const reviewer = useAuthStore(s => s.user?.user_id || s.profile?.user_id)
  const { can } = usePermission()
  const canViewUserProfile = can('GET', '/users/admin/users') || can('GET', '/users/profile/:userId')
  const canViewSessionDetail =
    can('GET', '/progress/teacher/courses/:courseId/test-sessions/:sessionId') ||
    can('POST', '/progress/teacher/independent/courses/:courseId/sessions/:id/:action')
  const canGradeSession =
    can('POST', '/progress/teacher/independent/courses/:courseId/sessions/:id/:action') ||
    can('POST', '/progress/teacher/courses/:courseId/test-sessions/:sessionId/review')
  const [type, setType] = useState('ALL')
  const [status, setStatus] = useState('ALL')
  const [search, setSearch] = useState('')
  const [dateRange, setDateRange] = useState<[Dayjs | null, Dayjs | null] | null>(null)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  const targetCourses = useMemo(
    () => courses.filter((c) => selectedCourseId === 'ALL' || c.id === selectedCourseId),
    [courses, selectedCourseId]
  )

  const { data: rows = [], isLoading, error, refetch } = useQuery({
    refetchInterval: 15000,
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
            return [id, await client.fetchQuery({ queryKey: ['user-profile', id], staleTime: 300000, queryFn: () => userService.getProfileById(id) }).catch(() => null)] as const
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

  const filtered = useMemo(() => {
    return rows.filter((row) => {
      const matchesType = type === 'ALL' || row.test_type === type
      const matchesStatus = status === 'ALL' || row.status === status
      const q = search.trim().toLowerCase()
      const matchesSearch =
        !q || `${row.user_id} ${row.user_full_name || ''} ${row.user_email} ${row.course_title}`.toLowerCase().includes(q)

      const matchesDate = !dateRange || !dateRange[0] || !dateRange[1] || (() => {
        const dateStr = row.submitted_at || row.started_at
        if (!dateStr) return false
        const d = dayjs(dateStr)
        const start = dateRange[0].startOf('day')
        const end = dateRange[1].endOf('day')
        return (d.isAfter(start) || d.isSame(start)) && (d.isBefore(end) || d.isSame(end))
      })()

      return matchesType && matchesStatus && matchesSearch && matchesDate
    })
  }, [rows, type, status, search, dateRange])

  const columns: DataTableColumn<SessionRow>[] = [
    {
      key: 'student',
      dataIndex: 'user_full_name',
      title: 'Học viên',
      sortable: true,
      width: 220,
      render: (row) => {
        const displayName = row.user_full_name || row.user_email || row.user_id || 'Học viên'
        const email = row.user_email || ''
        const avatarSrc = row.user_avatar || undefined
        const initials = (displayName.charAt(0) || 'H').toUpperCase()
        return (
          <div className="flex items-center gap-2.5 min-w-0 w-full">
            <div className="relative w-8 h-8 rounded-xl bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center font-bold text-white text-[11px] shrink-0 shadow-2xs overflow-hidden">
              <span>{initials}</span>
              {avatarSrc ? (
                <img
                  src={resolveMediaUrl(avatarSrc)}
                  alt={displayName}
                  className="absolute inset-0 w-full h-full object-cover"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none'
                  }}
                />
              ) : null}
            </div>
            <div className="min-w-0 flex-1">
              <Tooltip title={displayName} placement="topLeft" mouseEnterDelay={0.3}>
                <p className="font-semibold text-slate-900 dark:text-slate-100 text-xs truncate">
                  {displayName}
                </p>
              </Tooltip>
              {email ? (
                <p className="text-[11px] text-slate-400 truncate" title={email}>
                  {email}
                </p>
              ) : (
                <p className="text-[11px] text-slate-400 font-mono truncate" title={row.user_id}>
                  ID: {row.user_id.slice(-6)}
                </p>
              )}
            </div>
          </div>
        )
      },
    },
    {
      key: 'course',
      dataIndex: 'course_title',
      title: 'Khóa học',
      sortable: true,
      width: 220,
      minWidth: 160,
      render: (row) => <TableTextCell text={row.course_title} />,
    },
    {
      key: 'type',
      dataIndex: 'test_type',
      title: 'Loại bài kiểm tra',
      sortable: true,
      width: 170,
      align: 'center',
      render: (row) => (
        <div className="space-y-0.5">
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800 whitespace-nowrap">
            {testTypes[row.test_type] || row.test_type}
          </span>
          {row.test_type !== 'final-test' && row.order_index ? (
            <div className="text-[11px] text-slate-500 dark:text-slate-400">Chương {row.order_index}</div>
          ) : null}
        </div>
      ),
    },
    {
      key: 'score',
      dataIndex: 'score',
      title: 'Điểm',
      sortable: true,
      width: 100,
      align: 'center',
      render: (row) => (
        <span className="font-bold font-mono text-xs text-slate-900 dark:text-slate-100">
          {row.score == null ? '—' : `${row.score}/100`}
        </span>
      ),
    },
    {
      key: 'result',
      dataIndex: 'is_passed',
      title: 'Kết quả',
      sortable: true,
      width: 110,
      align: 'center',
      render: (row) =>
        row.is_passed == null ? (
          <span className="text-slate-400 text-xs">—</span>
        ) : (
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
              row.is_passed
                ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800'
                : 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-800'
            }`}
          >
            {row.is_passed ? 'Đạt' : 'Chưa đạt'}
          </span>
        ),
    },
    {
      key: 'status',
      dataIndex: 'status',
      title: 'Trạng thái',
      sortable: true,
      width: 130,
      align: 'center',
      render: (row) => {
        if (row.grading_claims?.some(c => Date.parse(c.lease_until) > Date.now())) return <GradingClaimBadge claims={row.grading_claims} />
        const label = statuses[row.status] || row.status
        const isDone = row.status === 'SUBMITTED'
        const isExpired = row.status === 'EXPIRED'
        return (
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-medium ${
              isDone
                ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800'
                : isExpired
                ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-800'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
            }`}
          >
            {label}
          </span>
        )
      },
    },
    {
      key: 'started_at',
      dataIndex: 'started_at',
      title: 'Bắt đầu',
      sortable: true,
      width: 140,
      align: 'center',
      render: (row) => row.started_at ? (
        <div className="font-mono text-xs leading-tight text-slate-600 dark:text-slate-400 whitespace-nowrap">
          <div className="font-medium">{dayjs(row.started_at).format('DD/MM/YYYY')}</div>
          <div className="text-[10px] text-slate-400 dark:text-slate-500">{dayjs(row.started_at).format('HH:mm:ss')}</div>
        </div>
      ) : (
        <span className="text-slate-400 text-xs">—</span>
      ),
    },
    {
      key: 'submitted_at',
      dataIndex: 'submitted_at',
      title: 'Nộp bài',
      sortable: true,
      width: 140,
      align: 'center',
      render: (row) => row.submitted_at ? (
        <div className="font-mono text-xs leading-tight text-slate-600 dark:text-slate-400 whitespace-nowrap">
          <div className="font-medium">{dayjs(row.submitted_at).format('DD/MM/YYYY')}</div>
          <div className="text-[10px] text-slate-400 dark:text-slate-500">{dayjs(row.submitted_at).format('HH:mm:ss')}</div>
        </div>
      ) : (
        <span className="text-slate-400 text-xs">—</span>
      ),
    },
    {
      key: 'actions',
      title: 'Thao tác',
      width: 120,
      align: 'center',
      render: (row) => {
        if (!canViewSessionDetail) {
          return <span className="text-xs text-slate-400">—</span>
        }
        const isReadOnly = Boolean(row.read_only) || !canGradeSession
        return (
          <Button
            size="small"
            type="primary"
            ghost
            onClick={() => navigate(`/submissions/courses/${row.course_id}/sessions/${row._id}${isReadOnly ? '?viewOnly=1' : ''}`)}
            className="rounded-lg text-xs font-semibold"
          >
            Xem bài làm
          </Button>
        )
      },
    },
  ]

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard
          title="Tổng Phiên Kiểm Tra"
          value={filtered.length.toLocaleString('vi-VN')}
          subtitle="Lượt làm bài kiểm tra theo tiêu chí lọc"
          icon={Layers}
          color="indigo"
          trend={filtered.length > 0 ? `${filtered.length}` : undefined}
          trendType="neutral"
          loading={isLoadingCourses || isLoading}
        />
        <StatCard
          title="Bài Đã Nộp"
          value={filtered.filter((r) => r.status === 'SUBMITTED').length.toLocaleString('vi-VN')}
          subtitle="Học viên hoàn thành bài kiểm tra"
          icon={CheckCircle2}
          color="emerald"
          trend={filtered.length > 0 ? `${Math.round((filtered.filter((r) => r.status === 'SUBMITTED').length / filtered.length) * 100)}%` : undefined}
          trendType="up"
          loading={isLoadingCourses || isLoading}
        />
        <StatCard
          title="Phiên Hết Hạn"
          value={filtered.filter((r) => r.status === 'EXPIRED').length.toLocaleString('vi-VN')}
          subtitle="Phiên làm bài bị quá thời gian quy định"
          icon={AlertTriangle}
          color="rose"
          trend={filtered.filter((r) => r.status === 'EXPIRED').length > 0 ? `${filtered.filter((r) => r.status === 'EXPIRED').length}` : undefined}
          trendType={filtered.filter((r) => r.status === 'EXPIRED').length > 0 ? 'down' : 'neutral'}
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
        searchPlaceholder="Tìm email, mã học viên, khóa học..."
        extraActions={
          <div className="flex items-center gap-2">
            <div className="w-64 sm:w-72">
              <CustomSelect
                value={selectedCourseId}
                onChange={(val) => {
                  onSelectCourseId(val)
                  setPage(1)
                }}
                options={[
                  { value: 'ALL', label: 'Tất cả khóa học' },
                  ...courses.map((c) => ({ value: c.id, label: c.title })),
                ]}
              />
            </div>
            <button
              type="button"
              onClick={() => { void refetch() }}
              disabled={isLoadingCourses || isLoading}
              className="flex items-center gap-2 h-9 px-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer shadow-2xs shrink-0 disabled:opacity-60"
            >
              <RotateCcw className={`w-3.5 h-3.5 ${isLoadingCourses || isLoading ? 'animate-spin text-indigo-500' : ''}`} />
              <span>Làm mới</span>
            </button>
          </div>
        }
        filterSlot={
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="w-52">
              <CustomSelect
                value={type}
                onChange={(value) => {
                  setType(value)
                  setPage(1)
                }}
                options={[
                  { value: 'ALL', label: 'Tất cả loại bài' },
                  ...Object.entries(testTypes).map(([val, lbl]) => ({ value: val, label: lbl })),
                ]}
              />
            </div>
            <div className="w-48">
              <CustomSelect
                value={status}
                onChange={(value) => {
                  setStatus(value)
                  setPage(1)
                }}
                options={[
                  { value: 'ALL', label: 'Tất cả trạng thái' },
                  ...Object.entries(statuses).map(([val, lbl]) => ({ value: val, label: lbl })),
                ]}
              />
            </div>
            <div className="w-64 sm:w-72">
              <RangePicker
                value={dateRange}
                onChange={(dates) => {
                  setDateRange(dates)
                  setPage(1)
                }}
                format="DD/MM/YYYY"
                placeholder={['Từ ngày', 'Đến ngày']}
                allowClear
                className="w-full rounded-xl border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs h-9 shadow-2xs"
              />
            </div>
          </div>
        }
        onResetFilters={() => {
          setType('ALL')
          setStatus('ALL')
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

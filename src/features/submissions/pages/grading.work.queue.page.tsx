import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { api } from '@/services/api.client'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { useCourseLearnersData } from '@/features/courses/hooks/use.course.learners.data'
import {
  progressService,
  type SkillSubmissionItem
} from '@/features/progress/services/progress.service'
import { SubmissionsTabHeader } from '@/features/submissions/components/submissions.tab.header'
import { CourseSubmissionReviewDialog } from '@/features/submissions/components/course.submission.review.dialog'
import type { TeacherGrading } from '@/features/submissions/helpers/teacher.grading'

type Appeal = {
  _id: string
  skill: string
  user_id: string
  user_full_name?: string
  user_email?: string
  record_type?: string
  practice_review: { requested_at?: string }
}
type WorkItem = {
  id: string
  rank: number
  skill: string
  name: string
  context: string
  since: string
  course?: SkillSubmissionItem
}
const button =
  'rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:opacity-50 hover:bg-slate-100 dark:hover:bg-slate-800'

export function GradingWorkQueuePage() {
  const navigate = useNavigate()
  const user = useAuthStore((state) => state.user)
  const profile = useAuthStore((state) => state.profile)
  const userId = user?.user_id || profile?.user_id
  const isAdmin = (user?.role || profile?.role) === 'ADMIN'
  const { courses, isLoadingCourses, coursesError } = useCourseLearnersData({
    loadProgress: false,
    loadSubmissions: false
  })
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState<SkillSubmissionItem>()
  const [score, setScore] = useState(0)
  const [feedback, setFeedback] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const queue = useQuery({
    queryKey: [
      'grading-work-queue',
      userId,
      courses.map((course) => course.id).join(',')
    ],
    enabled: !isLoadingCourses && !coursesError,
    refetchInterval: 15000,
    queryFn: async () => {
      const results = await Promise.allSettled([
        ...courses.map((course) =>
          progressService.gradingQueue(course.id).then((rows) =>
            rows.map(
              (row) =>
                ({
                  id: row._id,
                  rank: 0,
                  skill: row.skill,
                  name: row.user_name || row.user_email || row.user_id,
                  context: course.title,
                  since: String(
                    row.teacher_queue_entered_at || row.created_at || ''
                  ),
                  course: row
                }) satisfies WorkItem
            )
          )
        ),
        api.get<Appeal[]>('/practice/admin/work-queue').then((rows) =>
          rows.map(
            (row) =>
              ({
                id: row._id,
                rank: 1,
                skill: row.skill,
                name: row.user_full_name || row.user_email || row.user_id,
                context: row.record_type === 'GRADING_REQUEST' ? 'Hỗ trợ bài AI chưa chấm được' : 'Phúc khảo luyện tập',
                since: row.practice_review.requested_at || ''
              }) satisfies WorkItem
          )
        )
      ])
      const failed = results.filter(
        (result) => result.status === 'rejected'
      ).length
      return {
        items: results.flatMap((result) =>
          result.status === 'fulfilled' ? result.value : []
        ),
        failed
      }
    }
  })
  const items = useMemo<WorkItem[]>(
    () =>
      [...(queue.data?.items || [])].sort(
        (a, b) =>
          a.rank - b.rank ||
          (Date.parse(a.since) || 0) - (Date.parse(b.since) || 0) ||
          a.id.localeCompare(b.id)
      ),
    [queue.data]
  )
  const pages = Math.max(1, Math.ceil(items.length / 20))
  const current = Math.min(page, pages)
  const rows = items.slice((current - 1) * 20, current * 20)
  const claim = async (item: WorkItem, release = false) => {
    setBusy(true)
    setError('')
    try {
      const row = await progressService.claimSubmission(item.id, release, release ? Number(item.course?.review_revision ?? 0) : undefined)
      if (!release) {
        setSelected(row)
        setScore(row.final_score ?? 0)
        setFeedback('')
      }
      await queue.refetch()
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Không thể nhận chấm bài. Hãy tải lại.'
      )
    } finally {
      setBusy(false)
    }
  }
  const save = async (
    override?: number,
    teacherGrading?: TeacherGrading,
    keepAi?: boolean,
    feedbackOverride?: string
  ) => {
    if (!selected) return
    setBusy(true)
    setError('')
    try {
      await progressService.reviewSubmission(selected._id, {
        teacher_score: override ?? score,
        teacher_feedback: feedbackOverride ?? feedback,
        expected_revision: Number(selected.review_revision || 0),
        teacher_grading: teacherGrading,
        decision: keepAi ? 'KEEP_AI' : 'ADJUST'
      })
      setSelected(undefined)
      await queue.refetch()
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Không thể lưu điểm. Hãy tải lại bài.'
      )
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="space-y-5">
      <SubmissionsTabHeader activeTab="pending" />
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">Cần xử lý</h1>
          <p className="mt-1 text-sm text-slate-500">
            Ưu tiên bài kiểm tra khóa học chờ giáo viên, sau đó đến phúc khảo.
            Trong mỗi nhóm, bài chờ lâu hơn xếp trước.
          </p>
        </div>
        <button
          className={button}
          disabled={queue.isFetching || busy}
          onClick={() => void queue.refetch()}
        >
          Tải lại
        </button>
      </div>
      {(error || coursesError || queue.error || !!queue.data?.failed) && (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800"
        >
          {error ||
            (coursesError instanceof Error ? coursesError.message : '') ||
            queue.error?.message ||
            `Chưa tải được ${queue.data?.failed} nguồn bài. Danh sách hiện tại chưa đầy đủ; vui lòng tải lại.`}
        </p>
      )}
      {isLoadingCourses || queue.isLoading ? (
        <p role="status">Đang tải hàng đợi…</p>
      ) : (
        <>
          <p className="text-sm text-slate-500">
            {items.filter((item) => item.rank === 0).length} bài khóa học ·{' '}
            {items.filter((item) => item.rank === 1).length} phúc khảo
          </p>
          <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-slate-900">
                <tr>
                  {[
                    'Ưu tiên',
                    'Học viên',
                    'Bài làm',
                    'Thời điểm vào hàng đợi',
                    'Xử lý'
                  ].map((label) => (
                    <th scope="col" key={label} className="p-3">
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((item) => {
                  const owner = String(item.course?.teacher_claimed_by || '')
                  const claimed = item.course?.status === 'TEACHER_GRADING'
                  return (
                    <tr
                      key={`${item.rank}:${item.id}`}
                      className="border-t border-slate-100 dark:border-slate-800"
                    >
                      <td className="p-3 font-medium">
                        {item.rank === 0
                          ? '1 · Chờ chấm khóa học'
                          : '2 · Phúc khảo'}
                      </td>
                      <td className="p-3">{item.name}</td>
                      <td className="p-3">
                        {item.skill}
                        <p className="text-xs text-slate-500">{item.context}</p>
                      </td>
                      <td className="p-3">
                        {item.since
                          ? new Date(item.since).toLocaleString('vi-VN', {
                              timeZone: 'Asia/Bangkok'
                            })
                          : '—'}
                        <p className="text-xs text-slate-500">
                          {claimed
                            ? `Đang chấm: ${String(
                                item.course?.teacher_claimed_name || owner
                              )}`
                            : item.rank === 0
                            ? 'Chưa có giáo viên nhận'
                            : 'Đang chờ phúc khảo'}
                        </p>
                      </td>
                      <td className="p-3">
                        <div className="flex flex-wrap gap-2">
                          {item.rank === 0 ? (
                            <>
                              <button
                                className={button}
                                disabled={busy || (claimed && owner !== userId)}
                                onClick={() => void claim(item)}
                              >
                                {claimed && owner === userId
                                  ? 'Tiếp tục chấm'
                                  : 'Nhận chấm'}
                              </button>
                              {claimed && (owner === userId || isAdmin) && (
                                <button
                                  className={button}
                                  disabled={busy}
                                  onClick={() => void claim(item, true)}
                                >
                                  Trả về hàng đợi
                                </button>
                              )}
                            </>
                          ) : (
                            <button
                              className={button}
                              onClick={() =>
                                navigate(
                                  `/submissions/practice/${item.skill.toLowerCase()}/${
                                    item.id
                                  }`
                                )
                              }
                            >
                              Mở phúc khảo
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
                {!rows.length && (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-slate-500">
                      Chưa có bài cần xử lý.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          {pages > 1 && (
            <nav
              aria-label="Phân trang hàng đợi"
              className="flex items-center justify-end gap-3"
            >
              <button
                className={button}
                disabled={current <= 1}
                onClick={() => setPage(current - 1)}
              >
                Trước
              </button>
              <span>
                {current}/{pages}
              </span>
              <button
                className={button}
                disabled={current >= pages}
                onClick={() => setPage(current + 1)}
              >
                Sau
              </button>
            </nav>
          )}
        </>
      )}
      {selected && (
        <>
          <CourseSubmissionReviewDialog
            key={selected._id}
            submission={selected}
            editScore={score}
            editFeedback={feedback}
            isSubmitting={busy}
            onScoreChange={setScore}
            onFeedbackChange={setFeedback}
            onClose={() => {
              if (!busy) setSelected(undefined)
            }}
            onSaveReview={(...args) => void save(...args)}
          />
          {error && (
            <p
              role="alert"
              className="fixed bottom-4 left-1/2 z-[70] max-w-lg -translate-x-1/2 rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-800"
            >
              {error}
            </p>
          )}
        </>
      )}
    </div>
  )
}

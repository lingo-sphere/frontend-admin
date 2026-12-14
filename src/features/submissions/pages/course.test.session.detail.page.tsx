// Trang xem chi tiết bài làm kiểm tra khóa học, sửa điểm và nhận xét học viên hỗ trợ đa ngôn ngữ.
import { useMemo, useState, useEffect, useRef } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Button, Image, Spin } from 'antd'
import { SeekableAudioPlayer } from '@/features/submissions/components/seekable.audio.player'
import {
  ChevronLeft,
  RotateCcw,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Clock,
  BookOpen,
  Award,
  Lightbulb,
  User,
  Volume2,
  Edit3,
  Save,
  MessageSquare,
  Check,
  X,
  Sparkles,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { progressService } from '@/features/progress/services/progress.service'
import { userService } from '@/features/users/services/user.service'
import { courseService } from '@/features/courses/services/course.service'
import { resolveMediaUrl, IMAGE_FALLBACK_PLACEHOLDER } from '@/features/media/utils/media.utils'
import { toast } from '@/store/toast.store'
import { GradingWorkspace } from '@/features/submissions/components/grading.workspace'
import { usePermission } from '@/features/rbac/hooks/use.permission'
import { tUi } from '@/i18n/ui.text'
import { ToeicEstimateCard } from '@/components/toeic.estimate'

const getTestTypeName = (type: string, isVi: boolean) => {
  if (type === 'challenge') return isVi ? 'Thử thách đầu chương' : 'Chapter Challenge'
  if (type === 'post-mini') return isVi ? 'Kiểm tra chương' : 'Post-Chapter Test'
  if (type === 'final-test') return isVi ? 'Kiểm tra cuối khóa' : 'Final Exam'
  return type
}

const getStatusName = (status: string, isVi: boolean) => {
  if (status === 'IN_PROGRESS') return isVi ? 'Đang làm' : 'In Progress'
  if (status === 'SUBMITTED') return isVi ? 'Đã nộp' : 'Submitted'
  if (status === 'EXPIRED') return isVi ? 'Hết hạn' : 'Expired'
  if (status === 'AWAITING_GRADING') return isVi ? 'Chờ chấm' : 'Awaiting Grading'
  if (status === 'FINALIZING') return isVi ? 'Đang xử lý' : 'Finalizing'
  return status
}

const formatDate = (date?: string | null, isVi: boolean = true) => (date ? new Date(date).toLocaleString(isVi ? 'vi-VN' : 'en-US') : '—')
const text = (value: unknown) => (typeof value === 'string' || typeof value === 'number' ? String(value) : '')

interface CourseTestSessionDetailPageProps {
  courseId: string
  sessionId: string
}

export function CourseTestSessionDetailPage({
  courseId, sessionId,
}: CourseTestSessionDetailPageProps) {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const { can } = usePermission()
  const canIndependentSession = can('POST', '/progress/teacher/independent/courses/:courseId/sessions/:id/:action')
  const canReviewSession = can('POST', '/progress/teacher/courses/:courseId/test-sessions/:sessionId/review')
  const viewOnly = params.get('viewOnly') === '1' || (!canIndependentSession && !canReviewSession)
  if (!canIndependentSession) {
    return <CourseAiSessionDetailPage courseId={courseId} sessionId={sessionId} comparisonOnly={viewOnly || !canReviewSession} />
  }
  return <GradingWorkspace key={`${courseId}:${sessionId}:${viewOnly}`} viewOnly={viewOnly} endpoint={`/progress/teacher/independent/courses/${courseId}/sessions/${sessionId}`}
    title="Chấm bài kiểm tra khóa học"
    viewTitle="Chi tiết bài kiểm tra khóa học"
    back={
      <button
        type="button"
        onClick={() => navigate(`/submissions/courses?courseId=${encodeURIComponent(courseId)}`)}
        className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 shadow-2xs transition-colors hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
      >
        <ChevronLeft className="size-4" />
        Danh sách bài kiểm tra
      </button>
    }>
    <CourseAiSessionDetailPage courseId={courseId} sessionId={sessionId} />
  </GradingWorkspace>
}

function CourseAiSessionDetailPage({
  courseId,
  sessionId,
  comparisonOnly = true,
}: CourseTestSessionDetailPageProps & { comparisonOnly?: boolean }) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { i18n } = useTranslation()
  const isVi = i18n.language === 'vi'
  const { can } = usePermission()
  const canViewUserProfile = can('GET', '/users/admin/users') || can('GET', '/users/profile/:userId')

  const {
    data: session,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['course-test-session-detail', courseId, sessionId],
    queryFn: () => progressService.getCourseTestSession(courseId, sessionId),
  })

  const { data: userProfile } = useQuery({
    queryKey: ['user-profile', session?.user_id],
    enabled: Boolean(session?.user_id && canViewUserProfile),
    queryFn: () => userService.getProfileById(session!.user_id).catch(() => null),
  })

  const { data: courseDetail } = useQuery({
    queryKey: ['course-detail', courseId],
    enabled: !!courseId,
    queryFn: () => courseService.getCourseById(courseId).catch(() => null),
  })

  const [overallScore, setOverallScore] = useState<number | null>(null)
  const [teacherFeedback, setTeacherFeedback] = useState<string>('')
  const [questionReviews, setQuestionReviews] = useState<Record<number, { is_correct?: boolean; feedback?: string }>>({})
  const [isDirty, setIsDirty] = useState(false)

  useEffect(() => {
    if (!session) return
    setOverallScore(session.score ?? null)
    setTeacherFeedback(session.teacher_feedback || '')
    const map: Record<number, { is_correct?: boolean; feedback?: string }> = {}
    if (Array.isArray(session.question_reviews)) {
      session.question_reviews.forEach((qr) => {
        map[qr.question_index] = {
          is_correct: qr.is_correct,
          feedback: qr.feedback || '',
        }
      })
    }
    setQuestionReviews(map)
    setIsDirty(false)
  }, [session])

  const reviewMutation = useMutation({
    mutationFn: (payload: {
      score?: number
      teacher_feedback?: string
      question_reviews?: Array<{
        question_index: number
        is_correct?: boolean
        feedback?: string
      }>
    }) => progressService.reviewCourseTestSession(courseId, sessionId, payload),
    onSuccess: (updated) => {
      queryClient.setQueryData(['course-test-session-detail', courseId, sessionId], updated)
      void queryClient.invalidateQueries({ queryKey: ['course-test-session-detail', courseId, sessionId] })
      void queryClient.invalidateQueries({ queryKey: ['course-test-sessions', courseId] })
      setIsDirty(false)
      toast.success(isVi ? 'Đã lưu nhận xét và cập nhật điểm bài kiểm tra thành công!' : 'Saved feedback and updated test score successfully!')
    },
    onError: (err: unknown) => {
      const msg = err instanceof Error ? err.message : (isVi ? 'Lỗi khi lưu nhận xét.' : 'Error saving feedback.')
      toast.error(msg)
    },
  })

  const handleSaveAll = () => {
    if (comparisonOnly) return
    const reviewsArray = Object.entries(questionReviews).map(([idxStr, rev]) => ({
      question_index: Number(idxStr),
      is_correct: rev.is_correct,
      feedback: rev.feedback || '',
    }))

    reviewMutation.mutate({
      score: overallScore != null ? overallScore : undefined,
      teacher_feedback: teacherFeedback.trim(),
      question_reviews: reviewsArray,
    })
  }

  const handleSaveSingleQuestion = (index: number) => {
    if (comparisonOnly) return
    const rev = questionReviews[index]
    reviewMutation.mutate({
      question_reviews: [
        {
          question_index: index,
          is_correct: rev?.is_correct,
          feedback: rev?.feedback || '',
        },
      ],
    })
  }

  const handleToggleQuestionCorrect = (index: number, newCorrect: boolean) => {
    setQuestionReviews((prev) => ({
      ...prev,
      [index]: {
        ...prev[index],
        is_correct: newCorrect,
      },
    }))
    setIsDirty(true)
  }

  const handleResetQuestionOverride = (index: number) => {
    setQuestionReviews((prev) => {
      const next = { ...prev }
      if (next[index]) {
        const { is_correct: _isCorrect, ...rest } = next[index]
        next[index] = rest
      }
      return next
    })
    setIsDirty(true)
  }

  const handleQuestionFeedbackChange = (index: number, feedbackText: string) => {
    setQuestionReviews((prev) => ({
      ...prev,
      [index]: {
        ...prev[index],
        feedback: feedbackText,
      },
    }))
    setIsDirty(true)
  }

  const questionStats = useMemo(() => {
    if (!session || !Array.isArray(session.raw_questions)) {
      return { total: 0, correct: 0, wrong: 0, answered: 0, statuses: [] }
    }
    const questions = session.raw_questions
    let correct = 0
    let wrong = 0
    let answered = 0

    const statusesList = questions.map((q, index) => {
      const answer = session.interim_answers?.find((a) => a.question_index === index)
      const options = Array.isArray(q.options) ? q.options : []
      const selectedOption =
        answer?.selected_option ??
        (answer?.selected_index != null
          ? String.fromCharCode(65 + answer.selected_index)
          : null)

      const correctAns = text(q.correct_answer) || text(q.correct_option) || ''
      const isAnswered = Boolean(selectedOption)
      if (isAnswered) answered++

      let autoIsCorrect = false
      if (selectedOption && correctAns) {
        if (selectedOption.trim().toUpperCase() === correctAns.trim().toUpperCase()) {
          autoIsCorrect = true
        } else if (answer?.selected_index != null) {
          const optValue = options[answer.selected_index]
          const optText = typeof optValue === 'object' && optValue ? text((optValue as Record<string, unknown>).text) : text(optValue)
          if (optText.trim().toLowerCase() === correctAns.trim().toLowerCase()) {
            autoIsCorrect = true
          }
        }
      }

      const review = questionReviews[index]
      const isOverridden = review?.is_correct !== undefined
      const isCorrect = isOverridden ? Boolean(review.is_correct) : autoIsCorrect

      if (isCorrect) correct++
      else if (isAnswered) wrong++

      return {
        index,
        isAnswered,
        isCorrect,
        isOverridden,
        autoIsCorrect,
      }
    })

    return {
      total: questions.length,
      correct,
      wrong,
      answered,
      statuses: statusesList,
    }
  }, [session, questionReviews])

  const calculateDuration = (startStr?: string, endStr?: string | null) => {
    if (!startStr || !endStr) return '—'
    const start = new Date(startStr).getTime()
    const end = new Date(endStr).getTime()
    if (Number.isNaN(start) || Number.isNaN(end) || end < start) return '—'
    const diffSec = Math.floor((end - start) / 1000)
    const mins = Math.floor(diffSec / 60)
    const secs = diffSec % 60
    return `${mins} ${isVi ? 'phút' : 'mins'} ${secs} ${isVi ? 'giây' : 'secs'}`
  }

  const [activeQuestionIndex, setActiveQuestionIndex] = useState<number | null>(null)
  const isScrollingRef = useRef(false)
  const scrollTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const handleScrollToQuestion = (index: number) => {
    setActiveQuestionIndex(index)
    isScrollingRef.current = true

    if (scrollTimeoutRef.current) {
      clearTimeout(scrollTimeoutRef.current)
    }

    const el = document.getElementById(`question-card-${index}`)
    if (el) {
      const stickyHeaderOffset = 185
      const elementPosition = el.getBoundingClientRect().top
      const offsetPosition = elementPosition + window.scrollY - stickyHeaderOffset

      window.scrollTo({
        top: Math.max(0, offsetPosition),
        behavior: 'smooth',
      })
    }

    scrollTimeoutRef.current = setTimeout(() => {
      isScrollingRef.current = false
    }, 650)
  }

  useEffect(() => {
    return () => {
      if (scrollTimeoutRef.current) {
        clearTimeout(scrollTimeoutRef.current)
      }
    }
  }, [])

  useEffect(() => {
    if (!Array.isArray(session?.raw_questions) || session.raw_questions.length === 0) return

    const observer = new IntersectionObserver(
      (entries) => {
        if (isScrollingRef.current) return

        const visible = entries.find((e) => e.isIntersecting)
        if (visible && visible.target.id) {
          const idx = Number(visible.target.id.replace('question-card-', ''))
          if (!Number.isNaN(idx)) {
            setActiveQuestionIndex(idx)
          }
        }
      },
      {
        rootMargin: '-180px 0px -60% 0px',
        threshold: 0,
      }
    )

    session.raw_questions.forEach((_, idx) => {
      const el = document.getElementById(`question-card-${idx}`)
      if (el) observer.observe(el)
    })

    return () => observer.disconnect()
  }, [session?.raw_questions])

  const awaitingGrade = ['IN_PROGRESS', 'AWAITING_GRADING', 'FINALIZING'].includes(session?.status || '')
  const effectivePassingScore = session?.passing_score ?? 80
  const isPassed = overallScore != null ? overallScore >= effectivePassingScore : (session?.is_passed ?? false)

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {awaitingGrade && <div role="status" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">Bài thi chưa có đủ điểm hợp lệ. Chấm từng phần Speaking/Writing trong tab Giáo viên chấm độc lập. Kết quả tổng sẽ tự hoàn tất khi đủ điểm.</div>}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate(`/submissions/courses?courseId=${encodeURIComponent(courseId)}`)}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/80 transition-colors shadow-2xs cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>{isVi ? 'Quay lại danh sách bài kiểm tra' : 'Back to Test Submissions'}</span>
          </button>
          <div className="h-5 w-px bg-slate-200 dark:bg-slate-800" />
          <div>
            <h1 className="text-lg font-bold text-slate-900 dark:text-white">
              {isVi ? 'Chi tiết bài làm kiểm tra khóa học' : 'Course Test Submission Details'}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {courseDetail?.title || (isVi ? 'Khóa học' : 'Course')} · {session ? getTestTypeName(session.test_type, isVi) : '...'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <Button
            size="small"
            icon={<RotateCcw className="w-3.5 h-3.5" />}
            onClick={() => { void refetch() }}
            className="rounded-xl text-xs font-semibold"
          >
            {isVi ? 'Tải lại bài làm' : 'Reload Submission'}
          </Button>

          {!comparisonOnly && <Button
            type="primary"
            size="small"
            loading={reviewMutation.isPending}
            disabled={comparisonOnly || awaitingGrade || (!isDirty && !reviewMutation.isPending)}
            icon={<Save className="w-3.5 h-3.5" />}
            onClick={handleSaveAll}
            className="rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500"
          >
            {isVi ? 'Lưu thay đổi' : 'Save Changes'}
          </Button>}
        </div>
      </div>

      {isLoading && (
        <div className="flex flex-col items-center justify-center p-12 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
          <Spin size="large" />
          <p className="mt-3 text-xs text-slate-500">
            {isVi ? 'Đang tải câu hỏi và kết quả bài làm…' : 'Loading questions and submission results…'}
          </p>
        </div>
      )}

      {isError && (
        <div className="p-6 bg-rose-50 dark:bg-rose-950/40 rounded-2xl border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-400">
          <p className="font-semibold text-sm">
            {isVi ? 'Không thể tải chi tiết bài làm.' : 'Unable to load submission details.'}
          </p>
          <p className="text-xs mt-1">{error instanceof Error ? error.message : (isVi ? 'Lỗi không xác định.' : 'Unknown error.')}</p>
          <Button
            type="primary"
            danger
            size="small"
            className="mt-3 rounded-lg text-xs"
            onClick={() => { void refetch() }}
          >
            {isVi ? 'Thử lại' : 'Retry'}
          </Button>
        </div>
      )}

      {session && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                <User className="w-4 h-4 text-indigo-500" />
                <span>{isVi ? 'Học viên' : 'Learner'}</span>
              </div>
              <div>
                <p className="font-bold text-sm text-slate-900 dark:text-white truncate">
                  {userProfile?.full_name || userProfile?.email || tUi('Học viên')}
                </p>
                <p className="text-xs text-slate-400 truncate font-mono">
                  {userProfile?.email || '—'}
                </p>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                <BookOpen className="w-4 h-4 text-purple-500" />
                <span>{isVi ? 'Khóa học & Loại bài' : 'Course & Exam Type'}</span>
              </div>
              <div>
                <p className="font-bold text-sm text-slate-900 dark:text-white truncate">
                  {courseDetail?.title || (isVi ? 'Khóa học' : 'Course')}
                </p>
                <span className="inline-block mt-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800">
                  {getTestTypeName(session.test_type, isVi)}
                </span>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                <Award className="w-4 h-4 text-amber-500" />
                <span>{isVi ? 'Kết quả & Điểm số' : 'Result & Score'}</span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-black font-mono text-slate-900 dark:text-white">
                  {awaitingGrade || overallScore == null ? '—' : overallScore}
                </span>
                <span className="text-xs text-slate-400 font-mono">/ 100</span>
                <span
                  className={`ml-auto px-2 py-0.5 rounded-full text-[11px] font-bold ${
                    awaitingGrade || overallScore == null ? 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300' : isPassed
                      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800'
                      : 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-400 border border-rose-200 dark:border-rose-800'
                  }`}
                >
                  {awaitingGrade || overallScore == null ? (isVi ? 'Chờ đủ điểm' : 'Awaiting grades') : isPassed ? (isVi ? 'Đạt' : 'Passed') : (isVi ? 'Chưa đạt' : 'Failed')}
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                {isVi ? 'Điểm sàn đạt: ' : 'Benchmark: '}{effectivePassingScore} {isVi ? 'điểm' : 'pts'} · {isVi ? 'Trạng thái: ' : 'Status: '}{getStatusName(session.status, isVi)}
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                <Clock className="w-4 h-4 text-emerald-500" />
                <span>{isVi ? 'Thời gian làm bài' : 'Duration'}</span>
              </div>
              <p className="font-bold text-sm text-slate-900 dark:text-white">
                {calculateDuration(session.started_at, session.submitted_at)}
              </p>
              <p className="text-[11px] text-slate-400 font-mono">
                {isVi ? 'Nộp bài: ' : 'Submitted: '}{formatDate(session.submitted_at, isVi)}
              </p>
            </div>
          </div>

          <ToeicEstimateCard estimate={session.toeic_estimate} />

          {!comparisonOnly && <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 dark:border-slate-800/80 pb-3.5">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold">
                  <Edit3 className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                    {isVi ? 'Nhận xét & Sửa điểm bài kiểm tra (Toàn bài)' : 'Review & Adjust Overall Test Score'}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {isVi
                      ? 'Giảng viên và quản trị viên có thể điều chỉnh điểm tổng kết hoặc ghi nhận xét chung cho toàn bộ bài làm.'
                      : 'Instructors and admins can adjust final scores and provide comprehensive feedback.'}
                  </p>
                </div>
              </div>

              {session.reviewed_at && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 self-start sm:self-auto">
                  <CheckCircle2 className="w-3.5 h-3.5 text-indigo-500" />
                  <span>
                    {isVi ? 'Đã đánh giá bởi ' : 'Reviewed by '}{session.teacher_name || (isVi ? 'Giáo viên' : 'Teacher')} ({formatDate(session.reviewed_at, isVi)})
                  </span>
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              <div className="space-y-3">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                  {isVi ? 'Điểm tổng kết (thang 100):' : 'Overall score (100-point scale):'}
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    max={100}
                    disabled={awaitingGrade}
                    value={overallScore ?? ''}
                    onChange={(e) => {
                      const val = e.target.value === '' ? null : Number(e.target.value)
                      setOverallScore(val)
                      setIsDirty(true)
                    }}
                    placeholder="0 - 100"
                    className="w-28 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-mono font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <span className="text-xs text-slate-400 font-mono">/ 100</span>
                  <span
                    className={`ml-auto px-2.5 py-1 rounded-full text-xs font-bold ${
                      awaitingGrade || overallScore == null ? 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300' : isPassed
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800'
                        : 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-400 border border-rose-200 dark:border-rose-800'
                    }`}
                  >
                    {awaitingGrade || overallScore == null ? (isVi ? 'Chờ đủ điểm' : 'Awaiting grades') : isPassed ? (isVi ? 'Đạt chuẩn' : 'Passed') : (isVi ? 'Chưa đạt' : 'Failed')}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const calculated = Math.round((questionStats.correct / Math.max(1, questionStats.total)) * 100)
                    setOverallScore(calculated)
                    setIsDirty(true)
                    toast.success(
                      isVi
                        ? `Đã tự động tính lại điểm: ${calculated}/100 dựa trên ${questionStats.correct}/${questionStats.total} câu đúng.`
                        : `Auto-calculated score: ${calculated}/100 based on ${questionStats.correct}/${questionStats.total} correct answers.`
                    )
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer transition-colors"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  <span>
                    {isVi ? 'Tự động tính từ số câu đúng' : 'Auto-calculate from correct count'} ({questionStats.correct}/{questionStats.total})
                  </span>
                </button>
              </div>

              <div className="lg:col-span-2 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    {isVi ? 'Nhận xét chung toàn bài kiểm tra:' : 'Overall Submission Feedback:'}
                  </label>
                  <span className="text-[11px] text-slate-400 font-mono">
                    {teacherFeedback.length} {isVi ? 'ký tự' : 'chars'}
                  </span>
                </div>
                <textarea
                  rows={3}
                  value={teacherFeedback}
                  onChange={(e) => {
                    setTeacherFeedback(e.target.value)
                    setIsDirty(true)
                  }}
                  placeholder={
                    isVi
                      ? 'Nhập nhận xét tổng quan, đánh giá năng lực, hướng dẫn ôn tập cho học viên...'
                      : 'Enter overall feedback, competency evaluation, study recommendations...'
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 leading-relaxed resize-y"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="text-xs text-slate-500">
                {isDirty && (
                  <span className="inline-flex items-center gap-1.5 text-amber-600 dark:text-amber-400 font-medium">
                    <AlertCircle className="w-3.5 h-3.5" />
                    <span>{isVi ? 'Có thay đổi chưa lưu' : 'Unsaved changes'}</span>
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <Button
                  type="primary"
                  loading={reviewMutation.isPending}
                  disabled={awaitingGrade}
                  onClick={handleSaveAll}
                  icon={<Save className="w-3.5 h-3.5" />}
                  className="rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500"
                >
                  {isVi ? 'Lưu tất cả nhận xét & Điểm số' : 'Save All Feedback & Scores'}
                </Button>
              </div>
            </div>
          </div>}

          {questionStats.total > 0 && (
            <div className="sticky top-[68px] z-30 p-3.5 sm:p-4 rounded-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200/90 dark:border-slate-800/90 shadow-md space-y-3 transition-all">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  {isVi ? 'Mục lục câu hỏi' : 'Question Navigation'} ({questionStats.correct}/{questionStats.total} {isVi ? 'câu đúng' : 'correct'})
                </span>
                <div className="flex items-center gap-4 text-xs">
                  <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                    <span>{isVi ? 'Đúng' : 'Correct'} ({questionStats.correct})</span>
                  </span>
                  <span className="flex items-center gap-1.5 text-rose-600 dark:text-rose-400">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                    <span>{isVi ? 'Sai' : 'Incorrect'} ({questionStats.wrong})</span>
                  </span>
                  <span className="flex items-center gap-1.5 text-slate-400">
                    <span className="w-2.5 h-2.5 rounded-full bg-slate-300 dark:bg-slate-600" />
                    <span>{isVi ? 'Chưa trả lời' : 'Unanswered'} ({questionStats.total - questionStats.answered})</span>
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 max-h-44 overflow-y-auto px-2 py-2.5">
                {questionStats.statuses.map((item) => {
                  const isActive = activeQuestionIndex === item.index
                  return (
                    <button
                      key={item.index}
                      type="button"
                      onClick={() => handleScrollToQuestion(item.index)}
                      className={`w-8 h-8 rounded-xl font-mono text-xs font-bold flex items-center justify-center transition-all duration-200 cursor-pointer ${
                        isActive
                          ? 'border-2 border-indigo-600 dark:border-indigo-400 ring-2 ring-indigo-500/40 shadow-sm z-10'
                          : 'border'
                      } ${
                        item.isCorrect
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:border-emerald-800 dark:text-emerald-400'
                          : item.isAnswered
                            ? 'bg-rose-50 border-rose-300 text-rose-700 hover:bg-rose-100 dark:bg-rose-950/60 dark:border-rose-800 dark:text-rose-400'
                            : 'bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-400'
                      }`}
                    >
                      {item.index + 1}
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          <div className="space-y-4">
            {(!Array.isArray(session.raw_questions) || session.raw_questions.length === 0) && (
              <div className="p-8 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 text-slate-400 text-xs">
                {isVi ? 'Phiên kiểm tra này không lưu nội dung chi tiết từng câu hỏi.' : 'This test session did not record detailed question contents.'}
              </div>
            )}

            {(Array.isArray(session.raw_questions) ? session.raw_questions : []).map((q, index) => {
              const answer = session.interim_answers?.find((a) => a.question_index === index)
              const options = Array.isArray(q.options) ? q.options : []
              const selectedOptionLetter =
                answer?.selected_option ??
                (answer?.selected_index != null
                  ? String.fromCharCode(65 + answer.selected_index)
                  : null)

              const correctAns = text(q.correct_answer) || text(q.correct_option) || ''
              const rawText = text(q.question_text) || text(q.prompt)
              const cleanQuestionText =
                rawText.replace(/^(?:\[[^\]]*\]\s*)?Câu\s*\d+\s*:\s*/i, '').trim() || rawText

              const statItem = questionStats.statuses[index]
              const isCorrect = statItem?.isCorrect ?? false
              const isAnswered = statItem?.isAnswered ?? false
              const isOverridden = statItem?.isOverridden ?? false

              return (
                <div
                  key={index}
                  id={`question-card-${index}`}
                  className={`scroll-mt-52 p-5 rounded-2xl border bg-white dark:bg-slate-900 space-y-4 shadow-2xs transition-all duration-300 ${
                    activeQuestionIndex === index
                      ? 'ring-2 ring-indigo-500/50 dark:ring-indigo-400/50 border-indigo-400 dark:border-indigo-600'
                      : isCorrect
                        ? 'border-emerald-200 dark:border-emerald-900/60'
                        : isAnswered
                          ? 'border-rose-200 dark:border-rose-900/60'
                          : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3 border-b border-slate-100 dark:border-slate-800/80 pb-3">
                    <div className="flex items-center gap-2.5">
                      <span className="w-7 h-7 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-400 font-bold text-xs flex items-center justify-center shrink-0">
                        {index + 1}
                      </span>
                      <h3 className="font-bold text-sm text-slate-900 dark:text-white leading-relaxed">
                        {cleanQuestionText || `${isVi ? 'Câu' : 'Question'} ${index + 1}`}
                      </h3>
                    </div>

                    <div className="shrink-0 flex items-center gap-2">
                      {isCorrect ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>{isOverridden ? (isVi ? 'Chính xác (Đã điều chỉnh)' : 'Correct (Adjusted)') : (isVi ? 'Chính xác' : 'Correct')}</span>
                        </span>
                      ) : isAnswered ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-400 border border-rose-200 dark:border-rose-800">
                          <XCircle className="w-3.5 h-3.5" />
                          <span>{isOverridden ? (isVi ? 'Chưa chính xác (Đã điều chỉnh)' : 'Incorrect (Adjusted)') : (isVi ? 'Chưa chính xác' : 'Incorrect')}</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
                          {isVi ? 'Chưa trả lời' : 'Unanswered'}
                        </span>
                      )}
                    </div>
                  </div>

                  {typeof q.image_url === 'string' && q.image_url && (
                    <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 inline-block max-w-md bg-slate-50 dark:bg-slate-900/40">
                      <Image
                        className="max-h-64 max-w-full object-contain rounded-lg"
                        src={resolveMediaUrl(q.image_url)}
                        fallback={IMAGE_FALLBACK_PLACEHOLDER}
                        alt={`${isVi ? 'Hình ảnh câu' : 'Image for question'} ${index + 1}`}
                        preview={{ mask: isVi ? 'Nhấp để xem ảnh lớn' : 'Click to preview' }}
                      />
                    </div>
                  )}

                  {!!(q.audio_url || q.media_url) && (
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center gap-3">
                      <Volume2 className="w-4 h-4 text-slate-400 shrink-0" />
                      <SeekableAudioPlayer
                        className="w-full h-8"
                        src={resolveMediaUrl(text(q.audio_url) || text(q.media_url))}
                      />
                    </div>
                  )}

                  <div className="space-y-2 pt-1">
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                      {isVi ? 'Các phương án lựa chọn:' : 'Answer Options:'}
                    </span>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      {options.map((option, optIdx) => {
                        const optLetter = String.fromCharCode(65 + optIdx)
                        const optText =
                          typeof option === 'object' && option
                            ? text((option as Record<string, unknown>).text)
                            : text(option)

                        const isUserChoice =
                          selectedOptionLetter === optLetter ||
                          (answer?.selected_index === optIdx) ||
                          (optText && selectedOptionLetter && optText.trim().toLowerCase() === selectedOptionLetter.trim().toLowerCase())

                        const isAnswerMatch =
                          (correctAns && optLetter.toUpperCase() === correctAns.trim().toUpperCase()) ||
                          (correctAns && optText && optText.trim().toLowerCase() === correctAns.trim().toLowerCase())

                        let cardStyle = 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 text-slate-700 dark:text-slate-300'
                        if (isUserChoice && isAnswerMatch) {
                          cardStyle = 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200 font-semibold'
                        } else if (isUserChoice && !isAnswerMatch) {
                          cardStyle = 'border-rose-300 dark:border-rose-800 bg-rose-50/70 dark:bg-rose-950/50 text-rose-900 dark:text-rose-200 font-semibold'
                        } else if (isAnswerMatch) {
                          cardStyle = 'border-emerald-300/80 dark:border-emerald-800/80 bg-emerald-50/40 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300'
                        }

                        return (
                          <div
                            key={optIdx}
                            className={`p-3 rounded-xl border flex items-start gap-2.5 text-xs transition-colors ${cardStyle}`}
                          >
                            <span className="w-5 h-5 rounded-md font-bold text-[11px] flex items-center justify-center shrink-0 bg-white dark:bg-slate-900 border border-inherit">
                              {optLetter}
                            </span>
                            <div className="flex-1 min-w-0">
                              <p className="leading-relaxed">{optText}</p>
                              {isUserChoice && (
                                <span className={`inline-block mt-1 text-[10px] font-bold ${isAnswerMatch ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                                  {isAnswerMatch ? (isVi ? '✓ Lựa chọn của học viên' : '✓ Learner choice') : (isVi ? '✗ Lựa chọn của học viên' : '✗ Learner choice')}
                                </span>
                              )}
                              {!isUserChoice && isAnswerMatch && (
                                <span className="inline-block mt-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                                  {isVi ? '✓ Đáp án đúng' : '✓ Correct answer'}
                                </span>
                              )}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 text-xs pt-1 border-t border-slate-100 dark:border-slate-800/60">
                    <div>
                      <span className="text-slate-400">{isVi ? 'Học viên chọn: ' : 'Learner choice: '}</span>
                      <strong className={`font-mono ${isCorrect ? 'text-emerald-600 dark:text-emerald-400' : isAnswered ? 'text-rose-600 dark:text-rose-400' : 'text-slate-500'}`}>
                        {selectedOptionLetter || (isVi ? 'Chưa trả lời' : 'Unanswered')}
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-400">{isVi ? 'Đáp án chuẩn: ' : 'Standard answer: '}</span>
                      <strong className="font-mono text-emerald-600 dark:text-emerald-400">
                        {correctAns || '—'}
                      </strong>
                    </div>
                  </div>

                  {!!q.explanation && (
                    <div className="p-3.5 rounded-xl bg-amber-50/60 dark:bg-amber-950/30 border border-amber-200/60 dark:border-amber-900/60 text-xs text-amber-950 dark:text-amber-200 flex items-start gap-2.5">
                      <Lightbulb className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                      <div className="space-y-0.5">
                        <span className="font-bold text-[11px] uppercase tracking-wider block text-amber-800 dark:text-amber-300">
                          {isVi ? 'Giải thích đáp án' : 'Answer Explanation'}
                        </span>
                        <p className="leading-relaxed whitespace-pre-wrap">
                          {text(q.explanation)}
                        </p>
                      </div>
                    </div>
                  )}

                  {!comparisonOnly && <div className="p-3.5 rounded-xl border border-indigo-100 dark:border-indigo-900/60 bg-indigo-50/30 dark:bg-indigo-950/20 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-indigo-100/80 dark:border-indigo-900/40 pb-2.5">
                      <div className="flex items-center gap-2">
                        <MessageSquare className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                        <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                          {isVi ? 'Đánh giá & Nhận xét câu' : 'Review & Feedback for Q'} {index + 1}:
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleToggleQuestionCorrect(index, true)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                            isCorrect
                              ? 'bg-emerald-600 text-white shadow-xs'
                              : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-800'
                          }`}
                        >
                          <Check className="w-3 h-3" />
                          <span>{isVi ? 'Công nhận đúng' : 'Mark as Correct'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleToggleQuestionCorrect(index, false)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                            !isCorrect && isAnswered
                              ? 'bg-rose-600 text-white shadow-xs'
                              : 'bg-rose-50 text-rose-700 hover:bg-rose-100 dark:bg-rose-950/60 dark:text-rose-400 border border-rose-300 dark:border-rose-800'
                          }`}
                        >
                          <X className="w-3 h-3" />
                          <span>{isVi ? 'Đánh dấu sai' : 'Mark as Incorrect'}</span>
                        </button>

                        {isOverridden && (
                          <button
                            type="button"
                            onClick={() => handleResetQuestionOverride(index)}
                            className="text-[11px] text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 underline cursor-pointer ml-1"
                          >
                            {isVi ? 'Đặt lại tự động' : 'Reset to auto'}
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                      <input
                        type="text"
                        value={questionReviews[index]?.feedback || ''}
                        onChange={(e) => handleQuestionFeedbackChange(index, e.target.value)}
                        placeholder={`${isVi ? 'Ghi chú / Nhận xét riêng cho câu' : 'Feedback note for Q'} ${index + 1}...`}
                        className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      />
                      <button
                        type="button"
                        disabled={awaitingGrade || reviewMutation.isPending}
                        onClick={() => handleSaveSingleQuestion(index)}
                        className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 transition-colors cursor-pointer shrink-0"
                      >
                        {isVi ? 'Lưu câu này' : 'Save Question'}
                      </button>
                    </div>
                  </div>}
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

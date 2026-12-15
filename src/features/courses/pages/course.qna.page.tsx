// Trang quản lý và giải đáp câu hỏi Hỏi & Đáp (Q&A) khóa học dành cho Admin và Giảng viên.

import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import dayjs from 'dayjs'
import {
  BookOpen,
  CheckCircle2,
  Clock,
  EyeOff,
  GraduationCap,
  MessageSquare,
  MessageSquareReply,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  ThumbsUp,
  Trash2,
  X,
} from 'lucide-react'
import {
  courseQnAService,
  type AdminCourseQnAItem,
} from '@/features/courses/services/course.qna.service'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { usePermission } from '@/features/rbac/hooks/use.permission'
import { StatCard } from '@/components/stat.card'
import { CustomSelect } from '@/components/custom.select'
import { Pagination } from '@/components/pagination'
import { RichTextEditor } from '@/components/rich.text.editor'
import { RichTextContent } from '@/components/rich.text.content'
import { ConfirmModal } from '@/components/confirm.modal'
import { stripHtmlTags } from '@/lib/html.utils'
import { toast } from '@/store/toast.store'

type StatusFilter = 'ALL' | 'PENDING' | 'ANSWERED'

export function CourseQnAPage() {
  const { i18n } = useTranslation()
  const isVi = i18n.language === 'vi'
  const queryClient = useQueryClient()
  const [searchParams, setSearchParams] = useSearchParams()

  const user = useAuthStore((s) => s.user)
  const profile = useAuthStore((s) => s.profile)
  const { isAdmin, can } = usePermission()

  const canAnswer = isAdmin || can('POST', '/courses/qna/:qnaId/answers')
  const canDelete = isAdmin || can('DELETE', '/courses/qna/:qnaId')

  const initialCourseId = searchParams.get('courseId')
  const [selectedCourseIds, setSelectedCourseIds] = useState<string[]>(
    initialCourseId ? [initialCourseId] : [],
  )
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL')
  const [searchInput, setSearchInput] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  const [replyingId, setReplyingId] = useState<string | null>(null)
  const [replyHtml, setReplyHtml] = useState('')
  const [deletingItem, setDeletingItem] = useState<AdminCourseQnAItem | null>(null)

  const queryParams = useMemo(
    () => ({
      course_id: selectedCourseIds.length > 0 ? selectedCourseIds.join(',') : undefined,
      status: statusFilter,
      search: searchInput.trim() || undefined,
      page,
      limit: pageSize,
    }),
    [selectedCourseIds, statusFilter, searchInput, page, pageSize],
  )

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ['admin-course-qna', queryParams],
    queryFn: () => courseQnAService.getAdminQnA(queryParams),
    placeholderData: keepPreviousData,
    staleTime: 20_000,
  })

  const answerMutation = useMutation({
    mutationFn: ({ qnaId, body }: { qnaId: string; body: string }) => {
      const normalizedRole = String(user?.role || profile?.role || '').toUpperCase()
      const authorRole =
        normalizedRole === 'ADMIN'
          ? isVi
            ? 'Quản trị viên'
            : 'Administrator'
          : isVi
            ? 'Giảng viên'
            : 'Instructor'
      const authorName =
        profile?.full_name || user?.email || authorRole
      const authorAvatar = profile?.avatar_url || ''
      return courseQnAService.addAnswer(qnaId, {
        author: authorName,
        author_role: authorRole,
        author_avatar: authorAvatar,
        body,
      })
    },
    onSuccess: () => {
      toast.success(
        isVi ? 'Đã gửi câu trả lời cho học viên!' : 'Reply sent to learner!',
      )
      setReplyHtml('')
      setReplyingId(null)
      void queryClient.invalidateQueries({ queryKey: ['admin-course-qna'] })
    },
    onError: (err: Error) => {
      toast.error(
        err.message ||
          (isVi ? 'Không thể gửi câu trả lời.' : 'Failed to send reply.'),
      )
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (qnaId: string) => courseQnAService.deleteQnA(qnaId),
    onSuccess: () => {
      toast.success(isVi ? 'Đã xóa câu hỏi Q&A.' : 'Q&A question deleted.')
      setDeletingItem(null)
      void queryClient.invalidateQueries({ queryKey: ['admin-course-qna'] })
    },
    onError: (err: Error) => {
      toast.error(
        err.message || (isVi ? 'Không thể xóa câu hỏi.' : 'Failed to delete question.'),
      )
    },
  })

  const items = data?.items ?? []
  const stats = data?.stats ?? { total: 0, pending: 0, answered: 0 }
  const pagination = data?.pagination ?? { page: 1, limit: pageSize, total: 0, total_pages: 1 }

  const courseOptions = useMemo(
    () =>
      (data?.courses ?? []).map((c) => ({
        value: c._id,
        label: c.title,
      })),
    [data?.courses],
  )

  const statusOptions = useMemo(
    () => [
      { value: 'ALL', label: isVi ? 'Tất cả trạng thái' : 'All statuses' },
      { value: 'PENDING', label: isVi ? 'Chờ giải đáp' : 'Unanswered' },
      { value: 'ANSWERED', label: isVi ? 'Đã giải đáp' : 'Answered' },
    ],
    [isVi],
  )

  const handleResetFilters = () => {
    setSelectedCourseIds([])
    setStatusFilter('ALL')
    setSearchInput('')
    setPage(1)
    if (searchParams.has('courseId')) {
      const next = new URLSearchParams(searchParams)
      next.delete('courseId')
      setSearchParams(next, { replace: true })
    }
  }

  const handleOpenReply = (item: AdminCourseQnAItem) => {
    if (replyingId === item._id) {
      setReplyingId(null)
      setReplyHtml('')
    } else {
      setReplyingId(item._id)
      setReplyHtml('')
    }
  }

  const handleSendReply = (qnaId: string) => {
    if (!stripHtmlTags(replyHtml) || answerMutation.isPending) return
    answerMutation.mutate({ qnaId, body: replyHtml })
  }

  const hasFilters = Boolean(
    selectedCourseIds.length > 0 || statusFilter !== 'ALL' || searchInput.trim(),
  )

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
              {isVi ? 'Hỏi đáp khóa học (Q&A)' : 'Course Q&A'}
            </h1>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
              {isAdmin ? <ShieldCheck className="w-3.5 h-3.5" /> : <GraduationCap className="w-3.5 h-3.5" />}
              <span>
                {isAdmin
                  ? isVi
                    ? 'Toàn bộ khóa học'
                    : 'All courses'
                  : isVi
                    ? 'Khóa học phụ trách'
                    : 'Assigned courses'}
              </span>
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {isVi
              ? 'Theo dõi và giải đáp trực tiếp các thắc mắc bài học từ học viên với trình soạn thảo Rich Text.'
              : 'Review and answer learner lesson questions directly with the Rich Text editor.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void refetch()}
          disabled={isFetching}
          className="inline-flex items-center gap-2 self-start sm:self-auto px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin' : ''}`} />
          <span>{isVi ? 'Làm mới' : 'Refresh'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          title={isVi ? 'Tổng câu hỏi' : 'Total Questions'}
          value={stats.total}
          subtitle={isVi ? 'Tất cả câu hỏi trong phạm vi quản lý' : 'All questions in your scope'}
          icon={MessageSquare}
          color="indigo"
          onClick={() => {
            setStatusFilter('ALL')
            setPage(1)
          }}
        />
        <StatCard
          title={isVi ? 'Chờ giải đáp' : 'Pending Reply'}
          value={stats.pending}
          subtitle={isVi ? 'Cần giảng viên / quản trị viên phản hồi' : 'Awaiting staff response'}
          icon={Clock}
          color="amber"
          onClick={() => {
            setStatusFilter('PENDING')
            setPage(1)
          }}
        />
        <StatCard
          title={isVi ? 'Đã giải đáp' : 'Answered'}
          value={stats.answered}
          subtitle={isVi ? 'Đã có phản hồi chính thức' : 'Officially answered'}
          icon={CheckCircle2}
          color="emerald"
          onClick={() => {
            setStatusFilter('ANSWERED')
            setPage(1)
          }}
        />
      </div>

      <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-4 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value)
                setPage(1)
              }}
              placeholder={
                isVi
                  ? 'Tìm theo tiêu đề, nội dung câu hỏi, bài học, học viên...'
                  : 'Search by title, body, lesson, or learner...'
              }
              className="w-full h-10 pl-10 pr-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/60 text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white dark:focus:bg-slate-950 focus:outline-none transition-colors"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput('')
                  setPage(1)
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="w-full lg:w-72">
            <CustomSelect<string[]>
              mode="multiple"
              value={selectedCourseIds}
              onChange={(vals) => {
                setSelectedCourseIds(Array.isArray(vals) ? vals : [])
                setPage(1)
              }}
              options={courseOptions}
              placeholder={isVi ? 'Lọc theo khóa học' : 'Filter by course'}
              allowClear
              showSearch
              size="md"
            />
          </div>

          <div className="w-full lg:w-48">
            <CustomSelect<string>
              mode="single"
              value={statusFilter}
              onChange={(val) => {
                const next = (val || 'ALL') as StatusFilter
                setStatusFilter(next)
                setPage(1)
              }}
              options={statusOptions}
              placeholder={isVi ? 'Trạng thái' : 'Status'}
              size="md"
            />
          </div>

          {hasFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center justify-center gap-1.5 h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300 transition-colors cursor-pointer shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{isVi ? 'Đặt lại' : 'Reset'}</span>
            </button>
          )}
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[...Array(3)].map((_, idx) => (
            <div
              key={idx}
              className="h-44 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 animate-pulse"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 bg-white/80 dark:bg-slate-900/60 p-12 text-center space-y-3">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
            <MessageSquare className="w-7 h-7" />
          </div>
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
            {hasFilters
              ? isVi
                ? 'Không tìm thấy câu hỏi phù hợp'
                : 'No matching questions found'
              : isVi
                ? 'Chưa có câu hỏi nào từ học viên'
                : 'No learner questions yet'}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            {hasFilters
              ? isVi
                ? 'Thử thay đổi từ khóa tìm kiếm hoặc đặt lại bộ lọc khóa học / trạng thái.'
                : 'Try adjusting your search keywords or resetting the course/status filters.'
              : isVi
                ? 'Khi học viên đặt câu hỏi trong bài học, toàn bộ thắc mắc sẽ xuất hiện tại đây để bạn phản hồi nhanh.'
                : 'When learners post lesson questions, they will appear here for you to reply.'}
          </p>
        </div>
      ) : (
        <div className={`space-y-4 transition-opacity ${isFetching ? 'opacity-70' : 'opacity-100'}`}>
          {items.map((item) => {
            const isReplying = replyingId === item._id
            return (
              <div
                key={item._id}
                className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs space-y-4 hover:border-indigo-300/70 dark:hover:border-indigo-700/60 transition-colors"
              >
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    {item.is_anonymous ? (
                      <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-950/50 text-purple-600 dark:text-purple-400 border border-purple-200/70 dark:border-purple-800/60 flex items-center justify-center shrink-0">
                        <EyeOff className="w-4 h-4" />
                      </div>
                    ) : item.author_avatar ? (
                      <img
                        src={item.author_avatar}
                        alt={item.author_name}
                        className="w-10 h-10 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 font-bold text-sm flex items-center justify-center shrink-0">
                        {(item.author_name || 'H').charAt(0).toUpperCase()}
                      </div>
                    )}

                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-[11px] font-bold border border-indigo-200/60 dark:border-indigo-800/60">
                          <BookOpen className="w-3 h-3" />
                          <span className="truncate max-w-[260px]">{item.course_title}</span>
                        </span>
                        {item.lesson_title && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[11px] font-medium truncate max-w-[260px]">
                            {item.lesson_title}
                          </span>
                        )}
                        {item.is_answered ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold border border-emerald-200/70 dark:border-emerald-800/60">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>{isVi ? 'Đã giải đáp' : 'Answered'}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 text-[11px] font-bold border border-amber-200/70 dark:border-amber-800/60">
                            <Clock className="w-3 h-3" />
                            <span>{isVi ? 'Chờ giải đáp' : 'Pending'}</span>
                          </span>
                        )}
                      </div>

                      <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 leading-snug">
                        {item.title}
                      </h3>

                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                        <span className="font-semibold text-slate-700 dark:text-slate-300">
                          {item.author_name}
                        </span>
                        <span>•</span>
                        <span>{dayjs(item.created_at).format('HH:mm DD/MM/YYYY')}</span>
                        <span>•</span>
                        <span className="inline-flex items-center gap-1">
                          <ThumbsUp className="w-3 h-3" />
                          <span>{item.upvotes || 0}</span>
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {canAnswer && (
                      <button
                        type="button"
                        onClick={() => handleOpenReply(item)}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                          isReplying
                            ? 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                            : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs'
                        }`}
                      >
                        <MessageSquareReply className="w-3.5 h-3.5" />
                        <span>
                          {isReplying
                            ? isVi
                              ? 'Đóng khung trả lời'
                              : 'Close reply'
                            : item.is_answered
                              ? isVi
                                ? 'Trả lời thêm'
                                : 'Add reply'
                              : isVi
                                ? 'Giải đáp ngay'
                                : 'Reply now'}
                        </span>
                      </button>
                    )}

                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => setDeletingItem(item)}
                        title={isVi ? 'Xóa câu hỏi' : 'Delete question'}
                        className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-rose-600 hover:border-rose-200 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {item.body && (
                  <div className="pl-0 sm:pl-13">
                    <div className="rounded-xl bg-slate-50/80 dark:bg-slate-950/50 border border-slate-200/70 dark:border-slate-800 px-4 py-3 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                      <RichTextContent html={item.body} />
                    </div>
                  </div>
                )}

                {item.answers && item.answers.length > 0 && (
                  <div className="pl-0 sm:pl-13 space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      {isVi
                        ? `Phản hồi chính thức (${item.answers.length})`
                        : `Official replies (${item.answers.length})`}
                    </p>
                    {item.answers.map((ans) => (
                      <div
                        key={ans.id}
                        className="rounded-xl border border-indigo-200/70 dark:border-indigo-900/60 border-l-4 border-l-indigo-500 bg-indigo-50/40 dark:bg-indigo-950/20 p-3.5 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 text-xs">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 text-[10px] font-bold">
                              <GraduationCap className="w-3 h-3" />
                              {ans.author_role || (isVi ? 'Giảng viên' : 'Instructor')}
                            </span>
                            <span className="font-bold text-slate-800 dark:text-slate-200">
                              {ans.author}
                            </span>
                          </div>
                          {ans.created_at && (
                            <span className="text-[11px] text-slate-400">
                              {dayjs(ans.created_at).format('HH:mm DD/MM/YYYY')}
                            </span>
                          )}
                        </div>
                        <div className="text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                          <RichTextContent html={ans.body} />
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {isReplying && canAnswer && (
                  <div className="pl-0 sm:pl-13 pt-2">
                    <div className="rounded-2xl border border-indigo-200 dark:border-indigo-800/70 bg-indigo-50/30 dark:bg-indigo-950/20 p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-xs font-bold text-indigo-700 dark:text-indigo-300">
                          <GraduationCap className="w-4 h-4" />
                          <span>
                            {isVi
                              ? 'Soạn câu trả lời cho học viên (hỗ trợ định dạng văn bản)'
                              : 'Compose reply for learner (rich text supported)'}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setReplyingId(null)
                            setReplyHtml('')
                          }}
                          className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      <RichTextEditor
                        value={replyHtml}
                        onChange={setReplyHtml}
                        minHeight={140}
                        placeholder={
                          isVi
                            ? 'Nhập nội dung giải thích ngữ pháp, ví dụ minh họa hoặc hướng dẫn chi tiết cho học viên...'
                            : 'Write grammar explanations, examples, or detailed guidance for the learner...'
                        }
                      />

                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setReplyingId(null)
                            setReplyHtml('')
                          }}
                          className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                        >
                          {isVi ? 'Hủy' : 'Cancel'}
                        </button>
                        <button
                          type="button"
                          disabled={answerMutation.isPending || !stripHtmlTags(replyHtml)}
                          onClick={() => handleSendReply(item._id)}
                          className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer disabled:opacity-50"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>
                            {answerMutation.isPending
                              ? isVi
                                ? 'Đang gửi...'
                                : 'Sending...'
                              : isVi
                                ? 'Gửi giải đáp'
                                : 'Send reply'}
                          </span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )
          })}

          <Pagination
            currentPage={pagination.page}
            totalPages={pagination.total_pages}
            onPageChange={setPage}
            pageSize={pageSize}
            onPageSizeChange={(size) => {
              setPageSize(size)
              setPage(1)
            }}
            totalItems={pagination.total}
            showTotal
          />
        </div>
      )}

      <ConfirmModal
        isOpen={Boolean(deletingItem)}
        onClose={() => setDeletingItem(null)}
        onConfirm={() => {
          if (deletingItem) deleteMutation.mutate(deletingItem._id)
        }}
        variant="danger"
        icon="delete"
        title={isVi ? 'Xóa câu hỏi Hỏi & Đáp?' : 'Delete Q&A question?'}
        message={
          deletingItem
            ? isVi
              ? `Câu hỏi "${deletingItem.title}" và các phản hồi đi kèm sẽ bị ẩn khỏi khóa học.`
              : `The question "${deletingItem.title}" and its replies will be removed from the course.`
            : ''
        }
        confirmText={isVi ? 'Xóa câu hỏi' : 'Delete'}
        isLoading={deleteMutation.isPending}
      />
    </div>
  )
}

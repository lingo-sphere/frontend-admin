// Bảng chấm điểm độc lập của giáo viên cho các bài nộp khóa học và kỹ năng.
import { GradingClaimBadge } from '@/features/submissions/components/grading.claim.badge'
import type { GradingClaim } from '@/features/submissions/helpers/grading.claim'
import { useEffect, useId, useRef, useState } from 'react'
import { TeacherQuestionNavigation } from '@/features/submissions/components/teacher.question.navigation'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Button, Image, Spin } from 'antd'
import {
  ArrowUp,
  CalendarDays,
  CheckCircle2,
  FileText,
  Headphones,
  Mic,
  PenLine,
  RotateCcw,
  ShieldAlert,
  ClipboardList,
  ChevronDown,
  ShieldCheck,
  LockKeyhole,
  Save,
  Undo2,
} from 'lucide-react'
import { api } from '@/services/api.client'
import { TeacherQuestionReviewCard } from '@/features/submissions/components/teacher.question.review.card'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { resolveMediaUrl } from '@/features/media/utils/media.utils'
import { RichTextContent } from '@/components/rich.text.content'
import { TeacherRubricEditor } from '@/features/submissions/components/teacher.rubric.editor'
import { SeekableAudioPlayer } from '@/features/submissions/components/seekable.audio.player'
import {
  emptyTeacherDraft,
  type TeacherRubric,
} from '@/features/submissions/helpers/teacher.grading'
import { useTeacherGrade } from '@/features/submissions/hooks/use.teacher.grade'
import { IndependentGradingStatus } from '@/features/submissions/components/independent.grading.status'
import {
  GradingEvidenceNotice,
  GradingEvidenceSection,
} from '@/features/submissions/components/grading.evidence.layout'
import { practiceDateLabel } from '@/features/submissions/helpers/practice.submission.display'
import { meaningfulReviewerName, useReviewerNames } from '@/features/submissions/hooks/use.reviewer.names'
import { TeacherReviewConfirmation } from '@/features/submissions/components/teacher.review.confirmation'
import { GradingCheckbox, GradingTextArea } from '@/features/submissions/components/grading.form.controls'
import type { DiscrepantArea } from '@/features/submissions/helpers/grading.comparison'
import { tUi, useUiLanguage } from '@/i18n/ui.text'

interface DiscrepancyRecheckAudit {
  triggered?: boolean
  confirmed?: boolean
  reasons?: string[]
  standard?: 'PRACTICAL' | 'TOEIC'
  unit?: 'POINTS_100' | 'TOEIC_RAW'
  threshold_points?: number
  flagged_areas?: DiscrepantArea[]
  initial_teacher_score?: number | null
  initial_teacher_raw_score?: number | null
  final_teacher_score?: number | null
  final_teacher_raw_score?: number | null
  revised_after_recheck?: boolean
  recheck_note?: string | null
  triggered_at?: string | null
  confirmed_at?: string | null
}

interface RecheckPromptState {
  recheck_token: string
  reasons: string[]
  standard: 'PRACTICAL' | 'TOEIC'
  unit: 'POINTS_100' | 'TOEIC_RAW'
  threshold_points: number
  teacher_score: number | null
  teacher_raw_score: number | null
  max_score: number
  teacher_outcome: string | null
  flagged_areas?: DiscrepantArea[]
  message: string
  triggered_at?: string | null
}

interface SubmitIndependentResponse {
  recheck_required?: boolean
  recheck_token?: string
  lease_until?: string
  recheck_prompt?: Omit<RecheckPromptState, 'recheck_token'>
}

interface Question {
  index: number
  text: string
  passage: string
  image_url: string
  audio_url: string
  options: string[]
  selected_option: string
}
interface TeacherAssessmentView {
  raw_score?: number | null
  max_score: number
  overall_score: number
  outcome?: string | null
  feedback: string
  provenance?: string
  reviewer_id?: string | null
  reviewer_name?: string | null
  submitted_at?: string | null
  criteria_scores?: Record<string, number | null> | null
  discrepancy_recheck?: DiscrepancyRecheckAudit | null
}

const CRITERION_FALLBACK_LABELS: Record<string, string> = {
  get task_achievement() { return tUi('Hoàn thành yêu cầu') },
  get coherence_cohesion() { return tUi('Mạch lạc & liên kết') },
  get coherence() { return tUi('Mạch lạc & liên kết') },
  get lexical_resource() { return tUi('Vốn từ vựng') },
  get vocabulary() { return tUi('Từ vựng') },
  get grammatical_range_accuracy() { return tUi('Ngữ pháp & độ chính xác') },
  get grammatical_accuracy() { return tUi('Độ chính xác ngữ pháp') },
  get grammar() { return tUi('Ngữ pháp') },
  get naturalness() { return tUi('Độ tự nhiên') },
  get register() { return tUi('Văn phong phù hợp') },
  get pronunciation() { return tUi('Phát âm') },
  get fluency() { return tUi('Độ trôi chảy') },
  get content() { return tUi('Nội dung') },
}

function assessmentOutcomeBadge(outcome?: string | null): { label: string; className: string } | null {
  switch (outcome) {
    case 'ON_TASK':
    case 'VALID':
    case 'PASS':
      return {
        label: 'Đáp ứng yêu cầu đề',
        className: 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300',
      }
    case 'PARTIAL':
      return {
        label: 'Đáp ứng một phần',
        className: 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-300',
      }
    case 'OFF_TOPIC':
      return {
        label: 'Lạc đề',
        className: 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300',
      }
    case 'UNGRADABLE':
      return {
        label: 'Không thể chấm',
        className: 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300',
      }
    default:
      return null
  }
}

interface Evidence {
  read_only?: boolean
  grading_claims?: GradingClaim[]
  empty_submission?: boolean
  task_source?: string
  task_available?: boolean
  fixed_rubric?: TeacherRubric | null
  grading_status: string
  review_count: number
  target_review_count: number
  can_submit: boolean
  can_view_comparison: boolean
  lease_token?: string
  lease_until?: string
  pending_recheck?: RecheckPromptState | null
  blocked_reason?: string
  delivery_status?: string
  skill: string
  source_hash: string
  task: Record<string, unknown>
  rubric: TeacherRubric | null
  content: string
  audio_url: string
  ai_viewed: boolean
  submitted_at: string | null
  recordings: Array<{
    turn_number: number
    audio_url: string
    audio_data: string
    recording_media_id: string
  }>
  questions: Question[]
  submissions?: Array<{ id: string; skill: string }>
  own_assessment: TeacherAssessmentView | null
  finalized_assessment?: TeacherAssessmentView | null
}

function EvidenceMedia({
  value,
  image = false,
  onError,
}: {
  value: string
  image?: boolean
  onError: () => void
}) {
  useUiLanguage()
  const isId = /^[a-f\d]{24}$/i.test(value)
  const query = useQuery({
    queryKey: ['independent-evidence-media', value],
    enabled: isId,
    queryFn: () => api.get<{ storage_key?: string; file_path?: string }>(`/media/files/${value}`),
    retry: false,
  })
  const key = isId ? query.data?.storage_key || query.data?.file_path || '' : value
  const src = key.startsWith('data:') ? key : resolveMediaUrl(key)
  useEffect(() => {
    if (query.isError || (!query.isPending && !src)) onError()
  }, [query.isError, query.isPending, src, onError])
  if (isId && query.isPending)
    return (
      <p role="status" className="text-sm">
        {tUi('Đang tải tệp gốc…')}
      </p>
    )
  if (query.isError || !src)
    return (
      <p role="alert" className="text-sm text-rose-700">
        {tUi('Không tải được tệp gốc. Cần khôi phục tệp trước khi chấm.')}
      </p>
    )
  return image ? (
    <Image
      src={src}
      alt={tUi('Hình ảnh đề bài gốc')}
      onError={onError}
      className="max-h-80 object-contain"
    />
  ) : (
    <SeekableAudioPlayer src={src} onError={onError} className="w-full" />
  )
}

export function IndependentGradingPanel({
  endpoint,
  aiViewed = false,
  readOnly = false,
  nested = false,
}: {
  endpoint: string
  aiViewed?: boolean
  readOnly?: boolean
  /** Phần kỹ năng nằm trong một bài kiểm tra: header gọn, không lặp mô tả chung */
  nested?: boolean
}) {
  useUiLanguage()
  const reviewer = useAuthStore((s) => s.user?.user_id || s.profile?.user_id)
  const query = useQuery({
    queryKey: ['independent-assessment', endpoint, reviewer],
    queryFn: () => api.post<Evidence>(`${endpoint}/open`, { view_only: readOnly }),
    retry: false,
    staleTime: 30000,
    refetchOnMount: 'always',
    refetchInterval: 60000,
  })
  if (query.isPending)
    return (
      <div
        role="status"
        className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400"
      >
        <Spin /> <span className="ml-2">{tUi('Đang tải đề và bài làm gốc…')}</span>
      </div>
    )
  if (query.isError)
    return (
      <div
        role="alert"
        className="space-y-3 rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300"
      >
        <p>{query.error.message}</p>
        <Button onClick={() => void query.refetch()}>{tUi('Thử tải lại phiếu độc lập')}</Button>
      </div>
    )
  const rawEvidence = query.data as Partial<Evidence> | null | undefined
  if (!rawEvidence || typeof rawEvidence !== 'object')
    return (
      <div
        role="alert"
        className="space-y-3 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-300"
      >
        <p>{tUi('Không nhận được dữ liệu bài làm từ máy chủ.')}</p>
        <Button onClick={() => void query.refetch()}>{tUi('Thử tải lại')}</Button>
      </div>
    )
  const rawRubric = rawEvidence.fixed_rubric || rawEvidence.rubric || null
  const normalizedEvidence: Evidence = {
    ...(rawEvidence as Evidence),
    read_only: readOnly || rawEvidence.read_only,
    rubric: rawRubric,
    task: rawEvidence.task && typeof rawEvidence.task === 'object' ? rawEvidence.task : {},
    content: typeof rawEvidence.content === 'string' ? rawEvidence.content : '',
    audio_url: typeof rawEvidence.audio_url === 'string' ? rawEvidence.audio_url : '',
    recordings: Array.isArray(rawEvidence.recordings) ? rawEvidence.recordings : [],
    questions: Array.isArray(rawEvidence.questions) ? rawEvidence.questions : [],
  }
  return (
    <IndependentForm
      key={`${endpoint}:${reviewer}:${normalizedEvidence.source_hash || 'none'}`}
      endpoint={endpoint}
      evidence={normalizedEvidence}
      aiViewed={aiViewed}
      nested={nested}
      isRefreshing={query.isFetching}
      onRefresh={() => void query.refetch()}
    />
  )
}

const SKILL_META: Record<string, { label: string; sub: string; icon: typeof Mic; tile: string }> = {
  SPEAKING: {
    label: 'Speaking',
    get sub() { return tUi('Kỹ năng nói') },
    icon: Mic,
    tile: 'from-violet-500 to-indigo-600 shadow-indigo-500/25',
  },
  WRITING: {
    label: 'Writing',
    get sub() { return tUi('Kỹ năng viết') },
    icon: PenLine,
    tile: 'from-emerald-500 to-teal-600 shadow-emerald-500/25',
  },
  OBJECTIVE: {
    get label() { return tUi('Bài kiểm tra') },
    get sub() { return tUi('Trắc nghiệm & các phần kỹ năng') },
    icon: ClipboardList,
    tile: 'from-indigo-500 to-blue-600 shadow-indigo-500/25',
  },
}
const skillMeta = (skill?: string) => SKILL_META[String(skill || '').toUpperCase()] || SKILL_META.OBJECTIVE

function IndependentForm({
  endpoint,
  evidence,
  aiViewed,
  nested = false,
  isRefreshing = false,
  onRefresh,
}: {
  endpoint: string
  evidence: Evidence
  aiViewed: boolean
  nested?: boolean
  isRefreshing?: boolean
  onRefresh?: () => void
}) {
  useUiLanguage()
  const client = useQueryClient()
  const [draft, setDraft] = useState(emptyTeacherDraft)
  const [feedback, setFeedback] = useState('')
  const [priorExposure, setPriorExposure] = useState('')
  const [confirmed, setConfirmed] = useState(false)
  const [mediaError, setMediaError] = useState(false)
  const [questionGrades, setQuestionGrades] = useState<Record<number, string>>({})
  const [recheckState, setRecheckState] = useState<RecheckPromptState | null>(
    () => evidence.pending_recheck || null
  )
  const [recheckConfirmed, setRecheckConfirmed] = useState(false)
  // Các phần kỹ năng của bài kiểm tra: mặc định đóng
  const [openParts, setOpenParts] = useState<Record<string, boolean>>({})
  const [mountedParts, setMountedParts] = useState<Record<string, boolean>>({})
  const openPart = (id: string) => {
    setOpenParts((prev) => ({ ...prev, [id]: true }))
    setMountedParts((prev) => (prev[id] ? prev : { ...prev, [id]: true }))
  }
  const [recheckNote, setRecheckNote] = useState('')
  const recheckPanelRef = useRef<HTMLDivElement>(null)
  const rubricSectionRef = useRef<HTMLFieldSetElement>(null)
  const questionNavigationId = useId()
  const getQuestionId = (index: number) => `${questionNavigationId}-question-${index}`
  const flaggedAreas = recheckState?.flagged_areas || []
  const flaggedQuestionByIndex = new Map(
    flaggedAreas
      .filter((a): a is DiscrepantArea & { question_index: number } => a.kind === 'OBJECTIVE_QUESTION' && typeof a.question_index === 'number')
      .map((a) => [a.question_index, a])
  )
  const jumpToFlaggedArea = (area: DiscrepantArea) => {
    const targetId =
      area.kind === 'CRITERION'
        ? `${questionNavigationId}-criterion-${area.key}`
        : area.kind === 'TASK_OUTCOME'
          ? `${questionNavigationId}-task-outcome`
          : area.kind === 'HOLISTIC_SCORE'
            ? `${questionNavigationId}-holistic-raw`
            : area.kind === 'OBJECTIVE_QUESTION' && typeof area.question_index === 'number'
              ? getQuestionId(area.question_index)
              : ''
    const el = targetId ? document.getElementById(targetId) : null
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' })
      el.focus({ preventScroll: true })
    } else {
      rubricSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }
  const hasRubricInput = Boolean(draft.outcome || draft.reason || Object.keys(draft.scores).length)
  const displayAssessment = evidence.finalized_assessment || evidence.own_assessment
  const reviewerNames = useReviewerNames([displayAssessment?.reviewer_id])
  // Tên giáo viên đã chấm: ưu tiên tên lưu kèm phiếu, phiếu cũ thì tra theo reviewer_id
  const gradedByName =
    meaningfulReviewerName(displayAssessment?.reviewer_name, displayAssessment?.reviewer_id) ||
    (displayAssessment?.reviewer_id ? reviewerNames.get(displayAssessment.reviewer_id) : undefined) ||
    null
  const isLockedView = Boolean(
    evidence.read_only || evidence.grading_status === 'FINALIZED' || displayAssessment
  )
  const preview = useTeacherGrade(
    isLockedView ? null : evidence.rubric,
    draft,
    evidence.task,
    evidence.content,
    `${endpoint}/preview`
  )
  const currentCalculatedScore =
    evidence.skill === 'OBJECTIVE'
      ? evidence.questions.length > 0 &&
        evidence.questions.every((q) => Boolean(questionGrades[q.index]))
        ? Math.round(
            (100 * evidence.questions.filter((q) => questionGrades[q.index] === 'yes').length) /
              evidence.questions.length
          )
        : null
      : preview.grade?.overall ?? null
  const currentOutcome = evidence.skill === 'OBJECTIVE' ? 'ON_TASK' : draft.outcome || 'ON_TASK'
  const hasChangedSinceRecheck = Boolean(
    recheckState &&
      ((currentCalculatedScore !== null &&
        recheckState.teacher_score !== null &&
        currentCalculatedScore !== recheckState.teacher_score) ||
        (recheckState.teacher_outcome &&
          currentOutcome &&
          currentOutcome !== recheckState.teacher_outcome))
  )
  const shouldConfirmRecheck = Boolean(
    recheckState && recheckConfirmed && recheckNote.trim().length >= 10
  )

  useEffect(() => {
    if (recheckState) {
      recheckPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
  }, [recheckState])

  const save = useMutation({
    mutationKey: ['independent-submit', endpoint],
    mutationFn: () =>
      api.post<SubmitIndependentResponse>(`${endpoint}/submit`, {
        source_hash: evidence.source_hash,
        lease_token: evidence.lease_token,
        evidence_confirmed: confirmed,
        prior_ai_exposure: priorExposure === 'yes' || aiViewed,
        feedback: feedback.trim(),
        teacher_grading: preview.grade?.input,
        question_grades: evidence.questions.map((q) => ({
          index: q.index,
          is_correct: questionGrades[q.index] === 'yes',
        })),
        ...(recheckState
          ? {
              discrepancy_recheck_confirmed: shouldConfirmRecheck,
              recheck_token: recheckState.recheck_token,
              recheck_note: recheckNote.trim(),
            }
          : {}),
      }),
    onSuccess: (response) => {
      if (response && response.recheck_required && response.recheck_token && response.recheck_prompt) {
        setRecheckState({
          ...response.recheck_prompt,
          recheck_token: response.recheck_token,
        })
        setRecheckConfirmed(false)
        return
      }
      setRecheckState(null)
      setRecheckConfirmed(false)
      setRecheckNote('')
      void client.invalidateQueries({ queryKey: ['independent-assessment', endpoint] })
      void client.invalidateQueries({ queryKey: ['practice-submissions'] })
      void client.invalidateQueries({ queryKey: ['course-test-sessions'] })
      void client.invalidateQueries({ queryKey: ['independent-comparison', endpoint] })
    },
  })
  const decline = useMutation({
    mutationFn: () => api.post(`${endpoint}/decline`, {}),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['independent-assessment', endpoint] })
    },
  })
  const recordedEmpty =
    evidence.empty_submission &&
    draft.outcome === 'UNGRADABLE' &&
    (evidence.skill === 'WRITING' || draft.ungradableReason === 'EMPTY_OR_MEANINGLESS')
  const missingEvidence = recordedEmpty
    ? false
    : evidence.skill === 'WRITING'
    ? !evidence.content.trim()
    : evidence.skill === 'SPEAKING'
    ? !evidence.audio_url &&
      !evidence.recordings.some((r) => r.audio_url || r.audio_data || r.recording_media_id)
    : !evidence.questions.length
  const recheckBlocker =
    recheckState && !hasChangedSinceRecheck
      ? !recheckConfirmed
        ? tUi('Hãy rà soát lại bài làm gốc (điều chỉnh lại điểm nếu cần) hoặc tick xác nhận giữ nguyên kết quả chấm.')
        : recheckNote.trim().length < 10
        ? tUi('Nhập lý do xác nhận sau khi rà soát (tối thiểu 10 ký tự).')
        : recheckNote.trim().length > 1000
        ? tUi('Lý do xác nhận tối đa 1000 ký tự.')
        : ''
      : recheckNote.trim().length > 1000
      ? tUi('Lý do xác nhận tối đa 1000 ký tự.')
      : ''
  const blockers = [
    !priorExposure ? tUi('Chọn xác nhận việc đã xem kết quả AI trước đây.') : '',
    !confirmed ? tUi('Xác nhận đã kiểm tra bài làm gốc.') : '',
    !evidence.can_submit
      ? evidence.blocked_reason || tUi('Bài đã khóa hoặc chưa có suất chấm hợp lệ.')
      : '',
    priorExposure === 'yes' || aiViewed || evidence.ai_viewed
      ? tUi('Đã xem AI: không nộp phiếu vào luồng chấm mù.')
      : '',
    !feedback.trim() ? tUi('Nhập nhận xét riêng của giáo viên.') : '',
    missingEvidence || mediaError ? tUi('Thiếu hoặc không truy cập được bài làm gốc.') : '',
    evidence.skill === 'OBJECTIVE'
      ? evidence.questions.some((q) => !questionGrades[q.index])
        ? tUi('Đánh giá đủ từng câu hỏi.')
        : ''
      : !evidence.rubric
      ? tUi('Bài cũ chưa có đủ đề/rubric để chấm độc lập.')
      : !preview.grade || preview.pending
      ? tUi('Hoàn thành phiếu chấm hợp lệ để tính điểm.')
      : '',
    recheckBlocker,
  ].filter(Boolean)
  const task = evidence.task
  const promptTexts = [
    'task_prompt',
    'prompt_text_en',
    'prompt_text',
    'instruction',
    'source_text',
    'reference_text',
  ]
    .map((k) => task[k])
    .filter((v): v is string => typeof v === 'string' && Boolean(v.trim()))
  const image = String(
    task.prompt_image_id ||
      task.prompt_image_url ||
      (evidence.skill === 'WRITING' || task.exercise_type === 'DESCRIBE_PICTURE'
        ? task.prompt_file_url || ''
        : '')
  )
  const audio = String(
    task.prompt_audio_id ||
      task.prompt_audio_url ||
      (['REPEAT_AFTER_AUDIO', 'SHADOW_SPEAKING'].includes(String(task.exercise_type))
        ? task.prompt_file_url || ''
        : '')
  )
  const meta = skillMeta(evidence.skill)
  const MetaIcon = meta.icon
  const isContainer = Boolean(evidence.submissions?.length)
  const partAnchor = (id: string) => `grading-part-${id}`
  const togglePart = (id: string) => {
    if (openParts[id]) setOpenParts((prev) => ({ ...prev, [id]: false }))
    else openPart(id)
  }
  const hasTaskContent = Boolean(
    promptTexts.length ||
      (Array.isArray(task.task_requirements) && task.task_requirements.length) ||
      image ||
      audio ||
      ['dialogue_turns', 'turns'].some((k) => Array.isArray(task[k]) && (task[k] as unknown[]).length) ||
      task.dialogue_scenario ||
      // Bài lẻ (không phải bài tổng gồm nhiều phần) luôn hiện đề, kể cả khi chỉ có tiêu đề
      (!isContainer && typeof task.title === 'string' && task.title.trim())
  )
  const showEvidenceGrid = hasTaskContent || evidence.skill !== 'OBJECTIVE'

  return (
    <div className="space-y-5">
      <div
        className={`relative overflow-hidden rounded-2xl border bg-white shadow-sm dark:bg-slate-900 ${
          nested
            ? 'border-slate-200/80 p-4 dark:border-slate-800'
            : 'border-indigo-100 p-5 dark:border-indigo-900/60 sm:p-6'
        }`}
      >
        {!nested && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-24 size-64 rounded-full bg-indigo-100/60 blur-3xl dark:bg-indigo-900/20"
          />
        )}
        <div className="relative flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span
              className={`flex shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-md ${meta.tile} ${
                nested ? 'size-10' : 'size-11'
              }`}
            >
              <MetaIcon aria-hidden="true" className="size-5" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-base font-bold text-slate-900 dark:text-white">
                {nested
                  ? `${meta.label} · ${meta.sub}`
                  : isLockedView
                    ? tUi('Đề bài, bài làm & phiếu giáo viên')
                    : tUi('Phiếu giáo viên chấm độc lập')}
              </h2>
              <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                {nested
                  ? tUi('Chấm riêng theo rubric của phần này')
                  : typeof task.title === 'string' && task.title.trim()
                    ? task.title
                    : `${meta.label} · ${meta.sub}`}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <IndependentGradingStatus status={evidence.grading_status} count={evidence.review_count} />
            {onRefresh && (
              <button
                type="button"
                onClick={onRefresh}
                disabled={isRefreshing}
                title={tUi('Tải lại phiếu chấm')}
                aria-label={tUi('Tải lại phiếu chấm')}
                className="flex size-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 transition-colors hover:border-indigo-300 hover:text-indigo-600 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400 cursor-pointer"
              >
                <RotateCcw aria-hidden="true" className={`size-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
              </button>
            )}
          </div>
        </div>
        {!nested && evidence.grading_status !== 'FINALIZED' && (
          <p className="relative mt-3 max-w-4xl text-sm leading-6 text-slate-600 dark:text-slate-300">
            {evidence.read_only
              ? tUi('Bạn đang xem đề và bài làm gốc. Mở tab Đối chiếu AI để xem điểm và nhận xét tự động.')
              : tUi('Một giáo viên chấm từ đề và bài làm gốc, tự nhập điểm và nhận xét. Nộp phiếu sẽ chốt điểm cho học viên. Điểm, nhận xét AI và bản chép tự động được ẩn trong trang này.')}
          </p>
        )}
        {(Boolean(displayAssessment) ||
          (evidence.grading_status !== 'FINALIZED' && (evidence.grading_claims || []).length > 0) ||
          isContainer) && (
          <div className="relative mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
            {evidence.grading_status !== 'FINALIZED' && <GradingClaimBadge claims={evidence.grading_claims} />}
            {displayAssessment && gradedByName && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                <ShieldCheck aria-hidden="true" className="size-3.5" />
                {tUi('Giáo viên chấm:')} {gradedByName}
              </span>
            )}
            {displayAssessment && (displayAssessment.submitted_at || evidence.submitted_at) && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 dark:bg-slate-800">
                <CalendarDays aria-hidden="true" className="size-3.5" />
                {tUi('Chấm lúc:')} {practiceDateLabel(displayAssessment.submitted_at || evidence.submitted_at!)}
              </span>
            )}
            {isContainer &&
              evidence.submissions!.map((s, i) => {
                const m = skillMeta(s.skill)
                const PartIcon = m.icon
                return (
                  <a
                    key={s.id}
                    href={`#${partAnchor(s.id)}`}
                    onClick={(e) => {
                      e.preventDefault()
                      openPart(s.id)
                      requestAnimationFrame(() =>
                        document.getElementById(partAnchor(s.id))?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                      )
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 font-semibold text-slate-600 transition-colors hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                  >
                    <PartIcon aria-hidden="true" className="size-3.5" />
                    {tUi('Phần')} {i + 1}: {m.label}
                  </a>
                )
              })}
          </div>
        )}
      </div>
      {!evidence.read_only && (aiViewed || evidence.ai_viewed) && !displayAssessment && (
        <GradingEvidenceNotice>
          {tUi('Bạn đã tiếp xúc kết quả AI nên không thể nộp phiếu chấm mù cho bài này.')}
        </GradingEvidenceNotice>
      )}
      {evidence.blocked_reason &&
        evidence.grading_status !== 'FINALIZED' &&
        (!evidence.read_only || evidence.task_available === false) && (
          <GradingEvidenceNotice>{evidence.blocked_reason}</GradingEvidenceNotice>
        )}
      {!evidence.can_submit &&
        !evidence.can_view_comparison &&
        !displayAssessment &&
        evidence.grading_status !== 'FINALIZED' && (
          <Button loading={decline.isPending} onClick={() => decline.mutate()}>
            {tUi('Chỉ xem đối chiếu — không tham gia chấm mù bài này')}
          </Button>
        )}
      {evidence.task_source === 'CURRENT_EXERCISE_LEGACY_FALLBACK' &&
        evidence.grading_status !== 'FINALIZED' && (
          <GradingEvidenceNotice>
            {tUi('Bài cũ thiếu snapshot: đề được khôi phục từ bài tập hiện tại. Cần xác nhận đề này phù hợp với bài đã nộp; không coi đây là snapshot lịch sử đã được chứng thực.')}
          </GradingEvidenceNotice>
        )}
      {evidence.empty_submission && (
        <GradingEvidenceNotice>
          {tUi('Dữ liệu nộp gốc ghi nhận bài trống. Phân biệt với tệp bị mất/lỗi kỹ thuật trước khi chọn “Không có nội dung có thể chấm”.')}
        </GradingEvidenceNotice>
      )}

      {showEvidenceGrid && (
      <div
        className={`grid min-w-0 items-start gap-5 ${
          evidence.skill === 'SPEAKING' ? 'xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]' : ''
        }`}
      >
        {hasTaskContent && (
        <GradingEvidenceSection
          icon={FileText}
          title={tUi('Đề bài gốc')}
          description={tUi('Nội dung và tài nguyên dùng để đối chiếu bài làm.')}
        >
          {typeof task.title === 'string' && (
            <p className="break-words text-base font-semibold leading-7 text-slate-900 dark:text-slate-100">
              {task.title}
            </p>
          )}
          {[...new Set(promptTexts)].map((p, i) => (
            <RichTextContent key={i} html={p} className="text-sm leading-7" />
          ))}
          {Array.isArray(task.task_requirements) && (
            <ul className="list-disc space-y-1 pl-5 text-sm">
              {task.task_requirements.map((r, i) => (
                <li key={i}>{String(r)}</li>
              ))}
            </ul>
          )}
          {image && <EvidenceMedia value={image} image onError={() => setMediaError(true)} />}
          {audio && <EvidenceMedia value={audio} onError={() => setMediaError(true)} />}
          {['dialogue_turns', 'turns'].map((key) =>
            Array.isArray(task[key])
              ? (
                  task[key] as Array<{ turn_number: number; prompt: string; audio_url: string }>
                ).map((t, i) => (
                  <div key={`${key}:${i}`} className="space-y-2 rounded-lg border p-3 text-sm">
                    <p className="font-medium">{tUi('Lượt')} {t.turn_number || i + 1}</p>
                    <p>{t.prompt}</p>
                    {t.audio_url && (
                      <EvidenceMedia value={t.audio_url} onError={() => setMediaError(true)} />
                    )}
                  </div>
                ))
              : null
          )}
          {!!task.dialogue_scenario && (
            <DialoguePrompt
              scenario={task.dialogue_scenario as DialogueScenario}
              onError={() => setMediaError(true)}
            />
          )}
        </GradingEvidenceSection>
        )}

        {evidence.skill !== 'OBJECTIVE' && (
          <GradingEvidenceSection
            icon={evidence.skill === 'WRITING' ? PenLine : Headphones}
            title={tUi('Bài làm của học viên')}
            description={
              evidence.skill === 'WRITING'
                ? tUi('Bài viết nguyên văn đã được học viên nộp.')
                : tUi('Nghe và kiểm tra bản ghi âm gốc của học viên.')
            }
            accent="teal"
          >
            {evidence.skill === 'WRITING' ? (
              <p className="whitespace-pre-wrap break-words text-sm leading-7">
                {evidence.content || tUi('Không có bài viết gốc.')}
              </p>
            ) : (
              <>
                {evidence.audio_url && (
                  <div className="space-y-3 rounded-xl border border-teal-100 bg-teal-50/40 p-3 dark:border-teal-900/50 dark:bg-teal-950/20">
                    <p className="flex items-center gap-2 text-xs font-semibold text-teal-700 dark:text-teal-300">
                      <Mic aria-hidden="true" className="size-4" />
                      {tUi('Bản ghi âm đã nộp')}
                    </p>
                    <EvidenceMedia value={evidence.audio_url} onError={() => setMediaError(true)} />
                  </div>
                )}
                {evidence.recordings.map((r, i) => (
                  <div
                    key={i}
                    className="space-y-3 rounded-xl border border-slate-100 p-3 dark:border-slate-800"
                  >
                    <p className="flex items-center gap-2 text-sm font-medium">
                      <Mic aria-hidden="true" className="size-4 text-teal-600 dark:text-teal-400" />
                      {tUi('Bản thu lượt')} {r.turn_number || i + 1}
                    </p>
                    <EvidenceMedia
                      value={
                        r.audio_url ||
                        (r.audio_data
                          ? r.audio_data.startsWith('data:')
                            ? r.audio_data
                            : `data:audio/webm;base64,${r.audio_data}`
                          : r.recording_media_id)
                      }
                      onError={() => setMediaError(true)}
                    />
                  </div>
                ))}
                <p className="flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-xs leading-5 text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
                  <ShieldCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                  {tUi('Nghe bản thu gốc và tự ghi dẫn chứng; phiếu này không hiển thị bản chép tự động.')}
                </p>
              </>
            )}
          </GradingEvidenceSection>
        )}
      </div>
      )}

      {evidence.submissions?.map((s, i) => {
        const m = skillMeta(s.skill)
        const PartIcon = m.icon
        const isOpen = Boolean(openParts[s.id])
        // Chỉ tải phiếu (và giữ suất chấm) khi mở phần lần đầu; sau đó giữ nguyên để không mất bản nháp
        const isMounted = Boolean(mountedParts[s.id])
        return (
          <section
            key={s.id}
            id={partAnchor(s.id)}
            className={`scroll-mt-24 overflow-hidden rounded-2xl border transition-colors ${
              isOpen
                ? 'border-indigo-200 bg-slate-50/60 dark:border-indigo-900/60 dark:bg-slate-950/30'
                : 'border-slate-200/80 bg-white hover:border-indigo-200 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-900/60'
            }`}
          >
            <button
              type="button"
              aria-expanded={isOpen}
              aria-controls={`${partAnchor(s.id)}-body`}
              onClick={() => togglePart(s.id)}
              className="flex w-full items-center gap-3 px-4 py-3.5 text-left cursor-pointer"
            >
              <span
                className={`flex size-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-md ${m.tile}`}
              >
                <PartIcon aria-hidden="true" className="size-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                  {tUi('Phần')} {i + 1} / {evidence.submissions!.length}
                </p>
                <h3 className="truncate text-sm font-bold text-slate-900 dark:text-white">
                  {m.label} {tUi('— chấm riêng theo rubric')}
                </h3>
              </div>
              <span className="hidden text-xs font-semibold text-slate-400 sm:inline">
                {isOpen ? tUi('Thu gọn') : tUi('Mở để chấm')}
              </span>
              <span
                className={`flex size-8 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 transition-transform duration-200 dark:border-slate-700 dark:bg-slate-900 ${
                  isOpen ? 'rotate-180' : ''
                }`}
              >
                <ChevronDown aria-hidden="true" className="size-4" />
              </span>
            </button>
            {isMounted && (
              <div
                id={`${partAnchor(s.id)}-body`}
                hidden={!isOpen}
                className="border-t border-slate-200/80 p-3 dark:border-slate-800 sm:p-4"
              >
                <IndependentGradingPanel
                  endpoint={`/progress/teacher/independent/submissions/${s.id}`}
                  aiViewed={aiViewed || evidence.ai_viewed}
                  readOnly={evidence.read_only}
                  nested
                />
              </div>
            )}
          </section>
        )
      })}

      {displayAssessment ? (
        <section
          role="status"
          className="space-y-5 rounded-2xl border border-emerald-200/80 bg-white p-5 shadow-sm dark:border-emerald-900/70 dark:bg-slate-900 sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
            <div className="flex items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
                <CheckCircle2 aria-hidden="true" className="size-5" />
              </span>
              <div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                  {tUi('Phiếu đánh giá của giáo viên')}
                </h3>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                    <ShieldCheck aria-hidden="true" className="size-3.5" />
                    {tUi('Chấm bởi:')} {gradedByName || tUi('Giáo viên')}
                  </span>
                  {(displayAssessment.submitted_at || evidence.submitted_at) && (
                    <span>
                      {practiceDateLabel((displayAssessment.submitted_at || evidence.submitted_at)!)}
                    </span>
                  )}
                </div>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              {assessmentOutcomeBadge(displayAssessment.outcome) && (
                <span
                  className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium ${assessmentOutcomeBadge(displayAssessment.outcome)!.className}`}
                >
                  {assessmentOutcomeBadge(displayAssessment.outcome)!.label}
                </span>
              )}
              <div className="inline-flex items-baseline gap-1 rounded-xl bg-emerald-50 px-3.5 py-1.5 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                <span className="text-2xl font-bold tabular-nums">
                  {displayAssessment.raw_score ?? displayAssessment.overall_score}
                </span>
                <span className="text-xs font-medium text-emerald-600/80 dark:text-emerald-400/80">
                  /{displayAssessment.max_score ?? 100}
                </span>
              </div>
            </div>
          </div>

          {displayAssessment.criteria_scores &&
            Object.keys(displayAssessment.criteria_scores).length > 0 && (
              <div className="space-y-2.5">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  {tUi('Điểm theo từng tiêu chí')}
                </p>
                <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {Object.entries(displayAssessment.criteria_scores).map(([key, score]) => {
                    const label =
                      (Array.isArray(evidence.rubric?.criteria)
                        ? evidence.rubric.criteria.find((c) => c.key === key)?.label
                        : undefined) ||
                      CRITERION_FALLBACK_LABELS[key] ||
                      key
                    const numeric = typeof score === 'number' && Number.isFinite(score) ? score : null
                    const barColor =
                      numeric == null
                        ? 'bg-slate-200 dark:bg-slate-700'
                        : numeric >= 80
                        ? 'bg-emerald-500'
                        : numeric >= 50
                        ? 'bg-indigo-500'
                        : 'bg-amber-500'
                    return (
                      <div
                        key={key}
                        className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/50"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <dt className="font-medium text-slate-700 dark:text-slate-300 truncate" title={label}>
                            {label}
                          </dt>
                          <dd className="shrink-0 font-bold tabular-nums text-slate-900 dark:text-white">
                            {numeric == null ? '—' : `${numeric}/100`}
                          </dd>
                        </div>
                        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-700">
                          <div
                            className={`h-full rounded-full ${barColor}`}
                            style={{ width: `${numeric == null ? 0 : Math.min(100, Math.max(0, numeric))}%` }}
                          />
                        </div>
                      </div>
                    )
                  })}
                </dl>
              </div>
            )}

          {displayAssessment.feedback?.trim() && (
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-800/40">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                {tUi('Nhận xét của giáo viên')}
              </p>
              <p className="mt-1.5 whitespace-pre-wrap text-sm leading-6 text-slate-700 dark:text-slate-200">
                {displayAssessment.feedback}
              </p>
            </div>
          )}
          {displayAssessment.discrepancy_recheck?.triggered && (
            <div className="rounded-xl border border-amber-200/90 bg-amber-50/70 p-4 text-xs leading-5 text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/35 dark:text-amber-200 space-y-1.5">
              <p className="flex items-center gap-1.5 font-semibold">
                <ShieldAlert aria-hidden="true" className="size-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <span>
                  {displayAssessment.discrepancy_recheck.confirmed
                    ? tUi('Phiếu đã qua bước rà soát lần 2 và được giáo viên xác nhận (chênh lệch lớn so với đánh giá tự động).')
                    : tUi('Giáo viên đã rà soát và điều chỉnh lại điểm sau cảnh báo chênh lệch lớn.')}
                </span>
              </p>
              {displayAssessment.discrepancy_recheck.revised_after_recheck &&
                displayAssessment.discrepancy_recheck.initial_teacher_score != null &&
                displayAssessment.discrepancy_recheck.final_teacher_score != null && (
                  <p className="font-mono text-[11px] text-amber-800 dark:text-amber-300">
                    {tUi('Điểm trước rà soát:')} {displayAssessment.discrepancy_recheck.initial_teacher_score}{tUi('/100 → Sau rà soát:')}{' '}
                    {displayAssessment.discrepancy_recheck.final_teacher_score}/100
                  </p>
                )}
              {displayAssessment.discrepancy_recheck.recheck_note && (
                <p className="whitespace-pre-wrap text-slate-700 dark:text-slate-200">
                  <strong className="font-semibold">{tUi('Lý do xác nhận:')}</strong>{' '}
                  {displayAssessment.discrepancy_recheck.recheck_note}
                </p>
              )}
              {Array.isArray(displayAssessment.discrepancy_recheck.flagged_areas) &&
                displayAssessment.discrepancy_recheck.flagged_areas.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span className="font-semibold text-amber-800 dark:text-amber-300">
                      {tUi('Mục đã rà soát:')}
                    </span>
                    {displayAssessment.discrepancy_recheck.flagged_areas.map((area) => (
                      <span
                        key={area.key}
                        className="rounded-md border border-amber-300/80 bg-white/80 px-2 py-0.5 text-[11px] font-medium text-amber-900 dark:border-amber-700 dark:bg-slate-900/70 dark:text-amber-200"
                      >
                        {area.label}
                      </span>
                    ))}
                  </div>
                )}
            </div>
          )}
        </section>
      ) : (
        !evidence.read_only &&
        evidence.grading_status !== 'FINALIZED' &&
        (evidence.skill !== 'OBJECTIVE' || evidence.questions.length > 0) && (
          <form
            onSubmit={(event) => {
              event.preventDefault()
              if (!blockers.length) save.mutate()
            }}
            className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6"
          >
            <div className="flex items-start gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
                <PenLine aria-hidden="true" className="size-5" />
              </span>
              <div>
                <h3 className="font-semibold text-slate-900 dark:text-slate-100">
                  {tUi('Đánh giá của giáo viên')}
                </h3>
                <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">
                  {tUi('Chấm theo tiêu chí, ghi dẫn chứng và nhận xét từ bài làm gốc.')}
                </p>
              </div>
            </div>
            <div
              className={
                evidence.questions.length
                  ? 'grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_16rem]'
                  : ''
              }
            >
              {evidence.questions.length > 0 && (
                <TeacherQuestionNavigation
                  indices={evidence.questions.map((q) => q.index)}
                  grades={questionGrades}
                  getQuestionId={getQuestionId}
                />
              )}
              <fieldset
                ref={rubricSectionRef}
                disabled={save.isPending || !evidence.can_submit}
                className="min-w-0 space-y-4"
              >
                {evidence.questions.map((q) => (
                  <TeacherQuestionReviewCard
                    id={getQuestionId(q.index)}
                    key={q.index}
                    index={q.index}
                    text={q.text}
                    passage={q.passage}
                    options={q.options}
                    selectedOption={q.selected_option}
                    image={
                      q.image_url ? (
                        <EvidenceMedia
                          value={q.image_url}
                          image
                          onError={() => setMediaError(true)}
                        />
                      ) : undefined
                    }
                    audio={
                      q.audio_url ? (
                        <EvidenceMedia value={q.audio_url} onError={() => setMediaError(true)} />
                      ) : undefined
                    }
                    disabled={save.isPending || !evidence.can_submit}
                    grade={questionGrades[q.index] || ''}
                    onGradeChange={(val) => setQuestionGrades((v) => ({ ...v, [q.index]: val }))}
                    flagged={flaggedQuestionByIndex.get(q.index) || null}
                  />
                ))}
                {evidence.rubric && (
                  <TeacherRubricEditor
                    rubric={evidence.rubric}
                    value={draft}
                    onChange={setDraft}
                    calculated={preview.grade}
                    pending={preview.pending}
                    error={hasRubricInput ? preview.error : null}
                    flaggedAreas={flaggedAreas}
                    fieldIdPrefix={questionNavigationId}
                  />
                )}
                <TeacherReviewConfirmation
                  feedback={feedback}
                  onFeedbackChange={setFeedback}
                  priorExposure={priorExposure}
                  onPriorExposureChange={setPriorExposure}
                  confirmed={confirmed}
                  onConfirmedChange={setConfirmed}
                  disabled={save.isPending || !evidence.can_submit}
                />
              </fieldset>
            </div>
            {recheckState && (
              <div
                ref={recheckPanelRef}
                role="alert"
                aria-live="assertive"
                className="space-y-4 rounded-2xl border-2 border-amber-300 bg-amber-50/90 p-5 shadow-sm dark:border-amber-700/80 dark:bg-amber-950/35"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-white shadow-sm">
                      <ShieldAlert aria-hidden="true" className="size-5" />
                    </span>
                    <div className="space-y-1">
                      <h4 className="text-sm font-bold text-amber-950 dark:text-amber-100">
                        {tUi('Nhắc kiểm tra lại trước khi chốt điểm — Phát hiện chênh lệch lớn')}
                      </h4>
                      <p className="text-xs leading-5 text-amber-900/90 dark:text-amber-200/90">
                        {recheckState.message ||
                          tUi('Kết quả chấm có độ chênh lệch lớn so với đánh giá tự động. Vui lòng kiểm tra kỹ bài làm gốc và từng tiêu chí rubric trước khi chốt điểm.')}
                      </p>
                    </div>
                  </div>
                  <Button
                    size="small"
                    icon={<ArrowUp aria-hidden="true" size={14} />}
                    onClick={() =>
                      rubricSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                    }
                  >
                    {tUi('Quay lên chấm lại')}
                  </Button>
                </div>

                {flaggedAreas.length > 0 && (
                  <div className="space-y-2.5 rounded-xl border border-amber-300/80 bg-white/95 p-4 dark:border-amber-700/70 dark:bg-slate-900/80">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-bold text-slate-900 dark:text-white">
                        {tUi('Các phần đang lệch nhiều nhất với đánh giá tự động (')}{flaggedAreas.length} {tUi('mục — bấm để nhảy thẳng tới đúng chỗ):')}
                      </p>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        {tUi('Không cần dò lại toàn bộ phiếu từ đầu')}
                      </span>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {flaggedAreas.map((area) => (
                        <button
                          key={area.key}
                          type="button"
                          onClick={() => jumpToFlaggedArea(area)}
                          className={`group flex items-start justify-between gap-2.5 rounded-xl border p-3 text-left transition cursor-pointer ${
                            area.severity === 'HIGH'
                              ? 'border-rose-200 bg-rose-50/70 hover:border-rose-400 hover:bg-rose-50 dark:border-rose-800/70 dark:bg-rose-950/35 dark:hover:border-rose-600'
                              : 'border-amber-200 bg-amber-50/70 hover:border-amber-400 hover:bg-amber-50 dark:border-amber-800/70 dark:bg-amber-950/35 dark:hover:border-amber-600'
                          }`}
                        >
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-xs font-bold text-slate-900 dark:text-white">
                                {area.label}
                              </span>
                              <span
                                className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                                  area.severity === 'HIGH'
                                    ? 'bg-rose-600 text-white'
                                    : 'bg-amber-500 text-white'
                                }`}
                              >
                                {area.severity === 'HIGH' ? tUi('Lệch rất cao') : tUi('Cần rà soát')}
                              </span>
                              {area.teacher_value != null && area.teacher_value !== '' && (
                                <span className="font-mono text-[10.5px] font-semibold text-slate-500 dark:text-slate-400">
                                  {tUi('(Bạn chấm:')}{' '}
                                  {area.kind === 'TASK_OUTCOME'
                                    ? assessmentOutcomeBadge(String(area.teacher_value))?.label || String(area.teacher_value)
                                    : area.kind === 'CRITERION'
                                      ? `${area.teacher_value}/100`
                                      : String(area.teacher_value)}
                                  )
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] leading-4 text-slate-600 dark:text-slate-300">
                              {area.hint}
                            </p>
                          </div>
                          <ArrowUp
                            aria-hidden="true"
                            className="mt-0.5 size-4 shrink-0 text-slate-400 transition group-hover:-translate-y-0.5 group-hover:text-indigo-600 dark:group-hover:text-indigo-400"
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="rounded-xl border border-amber-200/90 bg-white/80 p-3.5 text-xs leading-5 text-slate-700 dark:border-amber-800/70 dark:bg-slate-900/70 dark:text-slate-200 space-y-1.5">
                  <p className="font-semibold text-slate-900 dark:text-white">
                    {tUi('Gợi ý rà soát nhanh (điểm AI vẫn được giữ ẩn để bảo toàn chấm độc lập):')}
                  </p>
                  <ul className="list-disc space-y-1 pl-5">
                    <li>{tUi('Kiểm tra lại xem có gõ nhầm điểm tiêu chí hoặc chọn nhầm mức đáp ứng yêu cầu đề không.')}</li>
                    <li>
                      {evidence.skill === 'SPEAKING'
                        ? tUi('Nghe lại bản ghi âm gốc và đối chiếu từng tiêu chí phát âm, độ trôi chảy, yêu cầu đề.')
                        : evidence.skill === 'WRITING'
                        ? tUi('Đọc lại bài viết gốc, kiểm tra số từ, lạc đề/một phần yêu cầu và dẫn chứng.')
                        : tUi('Kiểm tra lại đáp án đúng/sai của từng câu hỏi trắc nghiệm.')}
                    </li>
                    <li>
                      {hasChangedSinceRecheck
                        ? tUi('Bạn đã thay đổi đánh giá trên phiếu — hãy bấm lưu để hệ thống kiểm tra lại độ chênh lệch.')
                        : tUi('Nếu sau khi kiểm tra kỹ bạn vẫn giữ nguyên đánh giá này, hãy tick xác nhận và ghi rõ lý do bên dưới để chốt điểm.')}
                    </li>
                  </ul>
                </div>

                <div className="space-y-3 rounded-xl border border-amber-200 bg-white p-4 dark:border-amber-800/80 dark:bg-slate-900">
                  <GradingCheckbox
                    disabled={save.isPending || !evidence.can_submit}
                    checked={recheckConfirmed}
                    onChange={(e) => setRecheckConfirmed(e.target.checked)}
                    label={tUi('Tôi đã kiểm tra lại toàn bộ bài làm gốc, điểm từng tiêu chí và chắc chắn với kết quả chấm này.')}
                  />
                  <GradingTextArea
                    label={
                      hasChangedSinceRecheck
                        ? tUi('Ghi chú rà soát (không bắt buộc nếu điểm mới không còn lệch lớn)')
                        : tUi('Lý do xác nhận sau khi rà soát (tối thiểu 10 ký tự)')
                    }
                    required={!hasChangedSinceRecheck}
                    disabled={save.isPending || !evidence.can_submit}
                    maxLength={1000}
                    rows={3}
                    value={recheckNote}
                    onChange={(e) => setRecheckNote(e.target.value)}
                    placeholder={tUi('Ví dụ: Đã nghe/đọc lại toàn bộ bài gốc, học viên bỏ sót ý thứ 2 và mắc nhiều lỗi ngữ pháp cơ bản nên mức điểm này đúng với rubric…')}
                    hint={tUi('Lý do này được lưu cùng hồ sơ đối chiếu để đảm bảo tính minh bạch khi rà soát chất lượng chấm.')}
                  />
                </div>
              </div>
            )}
            {save.isError && (
              <p role="alert" className="text-sm text-rose-700">
                {save.error.message}
              </p>
            )}
            {decline.isError && (
              <p role="alert" className="text-sm text-rose-700">
                {decline.error.message}
              </p>
            )}
            <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-700 dark:bg-slate-950/30 xl:flex-row xl:items-center xl:justify-between">
              <p className="flex items-start gap-2 text-xs leading-5 text-slate-500 dark:text-slate-400">
                <LockKeyhole aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                {recheckState
                  ? hasChangedSinceRecheck
                    ? tUi('Bạn vừa điều chỉnh phiếu chấm. Bấm lưu để kiểm tra lại và chốt điểm.')
                    : tUi('Hoàn tất xác nhận rà soát và nhập lý do để chốt điểm lần cuối cho học viên.')
                  : tUi('Lưu phiếu sẽ chốt điểm cho học viên. Hoàn tất các mục và xác nhận trước khi lưu.')}
              </p>
              <div className="flex flex-col gap-3 sm:flex-row xl:shrink-0">
                {priorExposure === 'yes' && (
                  <Button
                    size="large"
                    icon={<Undo2 aria-hidden="true" size={16} />}
                    className="h-auto! min-h-11! max-w-full rounded-xl! whitespace-normal! text-left!"
                    loading={decline.isPending}
                    onClick={() => decline.mutate()}
                  >
                    {tUi('Trả suất chấm — tôi đã xem kết quả AI')}
                  </Button>
                )}
                <Button
                  htmlType="submit"
                  type="primary"
                  size="large"
                  icon={<Save aria-hidden="true" size={17} />}
                  className="h-auto! min-h-11! max-w-full rounded-xl! whitespace-normal! px-5! font-semibold! enabled:shadow-md enabled:shadow-indigo-500/15"
                  loading={save.isPending}
                  disabled={Boolean(blockers.length)}
                >
                  {recheckState
                    ? hasChangedSinceRecheck && !shouldConfirmRecheck
                      ? tUi('Kiểm tra lại & Lưu điểm mới')
                      : tUi('Xác nhận đã rà soát & Chốt điểm')
                    : tUi('Lưu và chốt điểm giáo viên')}
                </Button>
              </div>
            </div>
          </form>
        )
      )}
      {evidence.skill === 'OBJECTIVE' &&
        !evidence.questions.length &&
        !evidence.submissions?.length && (
          <p role="status" className="text-sm">
            {tUi('Phiên này chưa có đề và bài làm gốc để chấm độc lập.')}
          </p>
        )}
    </div>
  )
}

interface DialogueScenario {
  setting: string
  setting_vi: string
  user_role: string
  overall_goals_vi: string[]
  turns: Array<{ turn_number: number; speaker: string; prompt: string; audio_url: string }>
}
function DialoguePrompt({
  scenario,
  onError,
}: {
  scenario: DialogueScenario
  onError: () => void
}) {
  useUiLanguage()
  const goals = Array.isArray(scenario?.overall_goals_vi) ? scenario.overall_goals_vi : []
  const turns = Array.isArray(scenario?.turns) ? scenario.turns : []
  return (
    <div className="space-y-3 text-sm">
      <p>{scenario?.setting_vi || scenario?.setting}</p>
      {scenario?.user_role && <p>{tUi('Vai học viên:')} {scenario.user_role}</p>}
      {goals.length > 0 && (
        <ul className="list-disc pl-5">
          {goals.map((g, i) => (
            <li key={i}>{g}</li>
          ))}
        </ul>
      )}
      {turns.map((t, i) => (
        <div key={i} className="space-y-2 rounded-lg border p-3">
          <p className="font-medium">
            {tUi('Lượt')} {t.turn_number || i + 1} ·{' '}
            {t.speaker === 'USER' ? tUi('Yêu cầu học viên') : tUi('Lời thoại đề bài')}
          </p>
          <p>{t.prompt}</p>
          {t.audio_url && <EvidenceMedia value={t.audio_url} onError={onError} />}
        </div>
      ))}
    </div>
  )
}

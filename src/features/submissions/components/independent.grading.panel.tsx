// Bảng chấm điểm độc lập của giáo viên cho các bài nộp khóa học và kỹ năng.
import { GradingClaimBadge } from '@/features/submissions/components/grading.claim.badge'
import type { GradingClaim } from '@/features/submissions/helpers/grading.claim'
import { useEffect, useId, useState } from 'react'
import { TeacherQuestionNavigation } from '@/features/submissions/components/teacher.question.navigation'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Button, Image, Spin } from 'antd'
import {
  CalendarDays,
  CheckCircle2,
  FileText,
  Headphones,
  Mic,
  PenLine,
  RotateCcw,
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
import { TeacherReviewConfirmation } from '@/features/submissions/components/teacher.review.confirmation'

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
}

const CRITERION_FALLBACK_LABELS: Record<string, string> = {
  task_achievement: 'Hoàn thành yêu cầu',
  coherence_cohesion: 'Mạch lạc & liên kết',
  coherence: 'Mạch lạc & liên kết',
  lexical_resource: 'Vốn từ vựng',
  vocabulary: 'Từ vựng',
  grammatical_range_accuracy: 'Ngữ pháp & độ chính xác',
  grammatical_accuracy: 'Độ chính xác ngữ pháp',
  grammar: 'Ngữ pháp',
  naturalness: 'Độ tự nhiên',
  register: 'Văn phong phù hợp',
  pronunciation: 'Phát âm',
  fluency: 'Độ trôi chảy',
  content: 'Nội dung',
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
        Đang tải tệp gốc…
      </p>
    )
  if (query.isError || !src)
    return (
      <p role="alert" className="text-sm text-rose-700">
        Không tải được tệp gốc. Cần khôi phục tệp trước khi chấm.
      </p>
    )
  return image ? (
    <Image
      src={src}
      alt="Hình ảnh đề bài gốc"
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
}: {
  endpoint: string
  aiViewed?: boolean
  readOnly?: boolean
}) {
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
        <Spin /> <span className="ml-2">Đang tải đề và bài làm gốc…</span>
      </div>
    )
  if (query.isError)
    return (
      <div
        role="alert"
        className="space-y-3 rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300"
      >
        <p>{query.error.message}</p>
        <Button onClick={() => void query.refetch()}>Thử tải lại phiếu độc lập</Button>
      </div>
    )
  const rawEvidence = query.data as Partial<Evidence> | null | undefined
  if (!rawEvidence || typeof rawEvidence !== 'object')
    return (
      <div
        role="alert"
        className="space-y-3 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-300"
      >
        <p>Không nhận được dữ liệu bài làm từ máy chủ.</p>
        <Button onClick={() => void query.refetch()}>Thử tải lại</Button>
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
    <div className="space-y-3">
      <div className="flex justify-end">
        <Button
          size="small"
          shape="round"
          icon={<RotateCcw size={13} />}
          loading={query.isFetching}
          onClick={() => void query.refetch()}
        >
          Làm mới
        </Button>
      </div>
      <IndependentForm
        key={`${endpoint}:${reviewer}:${normalizedEvidence.source_hash || 'none'}`}
        endpoint={endpoint}
        evidence={normalizedEvidence}
        aiViewed={aiViewed}
      />
    </div>
  )
}

function IndependentForm({
  endpoint,
  evidence,
  aiViewed,
}: {
  endpoint: string
  evidence: Evidence
  aiViewed: boolean
}) {
  const client = useQueryClient()
  const [draft, setDraft] = useState(emptyTeacherDraft)
  const [feedback, setFeedback] = useState('')
  const [priorExposure, setPriorExposure] = useState('')
  const [confirmed, setConfirmed] = useState(false)
  const [mediaError, setMediaError] = useState(false)
  const [questionGrades, setQuestionGrades] = useState<Record<number, string>>({})
  const questionNavigationId = useId()
  const getQuestionId = (index: number) => `${questionNavigationId}-question-${index}`
  const hasRubricInput = Boolean(draft.outcome || draft.reason || Object.keys(draft.scores).length)
  const displayAssessment = evidence.finalized_assessment || evidence.own_assessment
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
  const save = useMutation({
    mutationKey: ['independent-submit', endpoint],
    mutationFn: () =>
      api.post(`${endpoint}/submit`, {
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
      }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['independent-assessment', endpoint] })
      void client.invalidateQueries({ queryKey: ['practice-submissions'] })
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
  const blockers = [
    !priorExposure ? 'Chọn xác nhận việc đã xem kết quả AI trước đây.' : '',
    !confirmed ? 'Xác nhận đã kiểm tra bài làm gốc.' : '',
    !evidence.can_submit
      ? evidence.blocked_reason || 'Bài đã khóa hoặc chưa có suất chấm hợp lệ.'
      : '',
    priorExposure === 'yes' || aiViewed || evidence.ai_viewed
      ? 'Đã xem AI: không nộp phiếu vào luồng chấm mù.'
      : '',
    !feedback.trim() ? 'Nhập nhận xét riêng của giáo viên.' : '',
    missingEvidence || mediaError ? 'Thiếu hoặc không truy cập được bài làm gốc.' : '',
    evidence.skill === 'OBJECTIVE'
      ? evidence.questions.some((q) => !questionGrades[q.index])
        ? 'Đánh giá đủ từng câu hỏi.'
        : ''
      : !evidence.rubric
      ? 'Bài cũ chưa có đủ đề/rubric để chấm độc lập.'
      : !preview.grade || preview.pending
      ? 'Hoàn thành phiếu chấm hợp lệ để tính điểm.'
      : '',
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

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-indigo-100 bg-indigo-50/60 p-5 dark:border-indigo-900/60 dark:bg-indigo-950/20 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-indigo-950 dark:text-indigo-100">
            <ShieldCheck
              aria-hidden="true"
              className="size-5 shrink-0 text-indigo-600 dark:text-indigo-400"
            />
            {isLockedView ? 'Đề bài, bài làm & Phiếu giáo viên' : 'Phiếu giáo viên chấm độc lập'}
          </h2>
          <IndependentGradingStatus
            status={evidence.grading_status}
            count={evidence.review_count}
          />
        </div>
        {evidence.grading_status !== 'FINALIZED' && (
          <p className="mt-3 max-w-4xl text-sm leading-6 text-slate-600 dark:text-slate-300">
            {evidence.read_only
              ? 'Bạn đang xem đề và bài làm gốc. Mở tab Đối chiếu AI để xem điểm và nhận xét tự động.'
              : 'Một giáo viên chấm từ đề và bài làm gốc, tự nhập điểm và nhận xét. Nộp phiếu sẽ chốt điểm cho học viên. Điểm, nhận xét AI và bản chép tự động được ẩn trong trang này.'}
          </p>
        )}
        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 border-t border-indigo-100 pt-3 text-xs text-slate-500 dark:border-indigo-900/60 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            {evidence.skill === 'SPEAKING' ? (
              <Mic aria-hidden="true" className="size-3.5" />
            ) : (
              <FileText aria-hidden="true" className="size-3.5" />
            )}
            {evidence.skill === 'SPEAKING'
              ? 'Kỹ năng nói · Speaking'
              : evidence.skill === 'WRITING'
              ? 'Kỹ năng viết · Writing'
              : 'Bài kiểm tra'}
          </span>
          {displayAssessment?.reviewer_name && (
            <span className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-200">
              Giáo viên: {displayAssessment.reviewer_name}
            </span>
          )}
          {displayAssessment && (displayAssessment.submitted_at || evidence.submitted_at) && (
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays aria-hidden="true" className="size-3.5" />
              Chấm lúc: {practiceDateLabel(displayAssessment.submitted_at || evidence.submitted_at!)}
            </span>
          )}
        </div>
      </div>
      {!evidence.read_only && (aiViewed || evidence.ai_viewed) && !displayAssessment && (
        <GradingEvidenceNotice>
          Bạn đã tiếp xúc kết quả AI nên không thể nộp phiếu chấm mù cho bài này.
        </GradingEvidenceNotice>
      )}
      {evidence.grading_status !== 'FINALIZED' && <GradingClaimBadge claims={evidence.grading_claims} />}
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
            Chỉ xem đối chiếu — không tham gia chấm mù bài này
          </Button>
        )}
      {evidence.task_source === 'CURRENT_EXERCISE_LEGACY_FALLBACK' &&
        evidence.grading_status !== 'FINALIZED' && (
          <GradingEvidenceNotice>
            Bài cũ thiếu snapshot: đề được khôi phục từ bài tập hiện tại. Cần xác nhận đề này phù hợp
            với bài đã nộp; không coi đây là snapshot lịch sử đã được chứng thực.
          </GradingEvidenceNotice>
        )}
      {evidence.empty_submission && (
        <GradingEvidenceNotice>
          Dữ liệu nộp gốc ghi nhận bài trống. Phân biệt với tệp bị mất/lỗi kỹ thuật trước khi chọn
          “Không có nội dung có thể chấm”.
        </GradingEvidenceNotice>
      )}

      <div
        className={`grid min-w-0 items-start gap-5 ${
          evidence.skill === 'SPEAKING' ? 'xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]' : ''
        }`}
      >
        <GradingEvidenceSection
          icon={FileText}
          title="Đề bài gốc"
          description="Nội dung và tài nguyên dùng để đối chiếu bài làm."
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
                    <p className="font-medium">Lượt {t.turn_number || i + 1}</p>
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

        {evidence.skill !== 'OBJECTIVE' && (
          <GradingEvidenceSection
            icon={evidence.skill === 'WRITING' ? PenLine : Headphones}
            title="Bài làm của học viên"
            description={
              evidence.skill === 'WRITING'
                ? 'Bài viết nguyên văn đã được học viên nộp.'
                : 'Nghe và kiểm tra bản ghi âm gốc của học viên.'
            }
            accent="teal"
          >
            {evidence.skill === 'WRITING' ? (
              <p className="whitespace-pre-wrap break-words text-sm leading-7">
                {evidence.content || 'Không có bài viết gốc.'}
              </p>
            ) : (
              <>
                {evidence.audio_url && (
                  <div className="space-y-3 rounded-xl border border-teal-100 bg-teal-50/40 p-3 dark:border-teal-900/50 dark:bg-teal-950/20">
                    <p className="flex items-center gap-2 text-xs font-semibold text-teal-700 dark:text-teal-300">
                      <Mic aria-hidden="true" className="size-4" />
                      Bản ghi âm đã nộp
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
                      Bản thu lượt {r.turn_number || i + 1}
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
                  Nghe bản thu gốc và tự ghi dẫn chứng; phiếu này không hiển thị bản chép tự động.
                </p>
              </>
            )}
          </GradingEvidenceSection>
        )}
      </div>

      {evidence.submissions?.map((s) => (
        <section key={s.id} className="space-y-3 rounded-xl border p-4">
          <h3 className="font-semibold">Phần {s.skill} — chấm riêng theo rubric</h3>
          <IndependentGradingPanel
            endpoint={`/progress/teacher/independent/submissions/${s.id}`}
            aiViewed={aiViewed || evidence.ai_viewed}
            readOnly={evidence.read_only}
          />
        </section>
      ))}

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
                  Phiếu đánh giá của giáo viên
                </h3>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  {displayAssessment.reviewer_name && (
                    <span className="font-medium text-slate-700 dark:text-slate-300">
                      {displayAssessment.reviewer_name}
                    </span>
                  )}
                  {(displayAssessment.submitted_at || evidence.submitted_at) && (
                    <span>
                      · {practiceDateLabel((displayAssessment.submitted_at || evidence.submitted_at)!)}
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
                  Điểm theo từng tiêu chí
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
                Nhận xét của giáo viên
              </p>
              <p className="mt-1.5 whitespace-pre-wrap text-sm leading-6 text-slate-700 dark:text-slate-200">
                {displayAssessment.feedback}
              </p>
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
                  Đánh giá của giáo viên
                </h3>
                <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">
                  Chấm theo tiêu chí, ghi dẫn chứng và nhận xét từ bài làm gốc.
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
                Lưu phiếu sẽ chốt điểm cho học viên. Hoàn tất các mục và xác nhận trước khi lưu.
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
                    Trả suất chấm — tôi đã xem kết quả AI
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
                  Lưu và chốt điểm giáo viên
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
            Phiên này chưa có đề và bài làm gốc để chấm độc lập.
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
  const goals = Array.isArray(scenario?.overall_goals_vi) ? scenario.overall_goals_vi : []
  const turns = Array.isArray(scenario?.turns) ? scenario.turns : []
  return (
    <div className="space-y-3 text-sm">
      <p>{scenario?.setting_vi || scenario?.setting}</p>
      {scenario?.user_role && <p>Vai học viên: {scenario.user_role}</p>}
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
            Lượt {t.turn_number || i + 1} ·{' '}
            {t.speaker === 'USER' ? 'Yêu cầu học viên' : 'Lời thoại đề bài'}
          </p>
          <p>{t.prompt}</p>
          {t.audio_url && <EvidenceMedia value={t.audio_url} onError={onError} />}
        </div>
      ))}
    </div>
  )
}

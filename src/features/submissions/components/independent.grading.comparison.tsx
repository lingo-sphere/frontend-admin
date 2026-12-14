// Thành phần hiển thị bảng đối chiếu điểm AI, điểm giáo viên và điểm chốt chính thức.
import type { ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  Award,
  CheckCircle2,
  ChevronRight,
  MessageSquareText,
  Quote,
  RotateCcw,
  Scale,
  ShieldAlert,
  Sparkles,
  TriangleAlert,
  UserCheck,
} from 'lucide-react'
import { api } from '@/services/api.client'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { GradingClaimBadge } from '@/features/submissions/components/grading.claim.badge'
import { IndependentGradingStatus } from '@/features/submissions/components/independent.grading.status'
import type { GradingClaim } from '@/features/submissions/helpers/grading.claim'
import {
  evaluateDiscrepancy,
  type CriterionComparisonItem,
  type DiscrepantArea,
  type DiscrepancyEvaluation,
} from '@/features/submissions/helpers/grading.comparison'
import { tUi, useUiLanguage } from '@/i18n/ui.text'

interface DiscrepancyRecheckInfo {
  triggered?: boolean
  confirmed?: boolean
  reasons?: string[]
  flagged_areas?: DiscrepantArea[]
  initial_teacher_score?: number | null
  final_teacher_score?: number | null
  revised_after_recheck?: boolean
  recheck_note?: string | null
  confirmed_at?: string | null
}

interface Comparison {
  grading_claims?: GradingClaim[]
  read_only?: boolean
  grading_status: string
  ai_score: number | null
  ai_raw_score?: number | null
  ai_criteria_scores?: Record<string, number | null> | null
  max_score?: number
  grading_standard?: 'PRACTICAL' | 'TOEIC' | string
  ai_outcome?: string
  discrepancy?: DiscrepancyEvaluation | null
  criteria_comparison?: CriterionComparisonItem[] | null
  delivery_status?: string
  official_score?: number | null
  section?: string
  container_only?: boolean
  children?: Array<{ id: string; skill: string }>
  ratings: Array<{
    reviewer_id: string
    reviewer_name?: string | null
    label?: string
    score: number
    raw_score?: number | null
    max_score?: number
    outcome?: string
    feedback: string
    discrepancy_recheck?: DiscrepancyRecheckInfo | null
  }>
  consensus: {
    score?: number
    final_score?: number
    outcome?: string
    method?: string
    feedback?: string
  } | null
}

function outcomeLabel(outcome?: string | null): string {
  switch (outcome) {
    case 'ON_TASK':
    case 'VALID':
    case 'PASS':
      return 'Đáp ứng yêu cầu đề'
    case 'PARTIAL':
      return 'Đáp ứng một phần'
    case 'OFF_TOPIC':
      return 'Lạc đề'
    case 'UNGRADABLE':
      return 'Không thể chấm'
    default:
      return ''
  }
}

function scorePercent(score: number | null | undefined): number {
  if (typeof score !== 'number' || !Number.isFinite(score)) return 0
  return Math.max(0, Math.min(100, Math.round(score)))
}

export function IndependentGradingComparison({ endpoint }: { endpoint: string }) {
  useUiLanguage()
  const reviewer = useAuthStore((s) => s.user?.user_id || s.profile?.user_id)
  const query = useQuery({
    queryKey: ['independent-comparison', endpoint, reviewer],
    queryFn: () => api.post<Comparison>(`${endpoint}/comparison`, {}),
    retry: false,
    refetchInterval: 15000,
  })

  if (query.isPending) {
    return (
      <div
        role="status"
        className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-2xs"
      >
        <div className="h-5 w-48 rounded-lg bg-slate-100 dark:bg-slate-800 animate-pulse mb-4" />
        <div className="grid gap-3.5 sm:grid-cols-3">
          <div className="h-28 rounded-2xl bg-slate-100/80 dark:bg-slate-800/60 animate-pulse" />
          <div className="h-28 rounded-2xl bg-slate-100/80 dark:bg-slate-800/60 animate-pulse" />
          <div className="h-28 rounded-2xl bg-slate-100/80 dark:bg-slate-800/60 animate-pulse" />
        </div>
      </div>
    )
  }

  if (query.isError) {
    return (
      <div
        role="alert"
        className="rounded-2xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30 p-4 text-xs font-medium text-rose-700 dark:text-rose-300"
      >
        {query.error.message}
      </div>
    )
  }

  const data = query.data as Partial<Comparison> | null | undefined
  if (!data || typeof data !== 'object') {
    return (
      <div
        role="alert"
        className="rounded-2xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30 p-4 text-xs font-medium text-rose-700 dark:text-rose-300"
      >
        {tUi('Không nhận được dữ liệu đối chiếu từ máy chủ.')}
      </div>
    )
  }

  if (data.container_only) {
    return (
      <div className="space-y-4">
        {data.children?.map((s) => (
          <section key={s.id} className="space-y-2">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {tUi('Đối chiếu')} {s.skill}
            </h2>
            <IndependentGradingComparison
              endpoint={`/progress/teacher/independent/submissions/${s.id}`}
            />
          </section>
        ))}
      </div>
    )
  }

  const ratings = Array.isArray(data.ratings) ? data.ratings : []
  const approvedAi = data.consensus?.method === 'ADMIN_APPROVED_AI'
  const consensusScore = data.consensus?.score ?? data.consensus?.final_score ?? data.official_score ?? null
  const teacherScore = ratings[0]?.score ?? consensusScore
  const teacherName = ratings[0]?.reviewer_name || ratings[0]?.label || tUi('Giáo viên')
  const teacherFeedback =
    ratings.map((r) => r.feedback?.trim()).find(Boolean) || data.consensus?.feedback?.trim() || ''
  const aiOutcomeText = outcomeLabel(data.ai_outcome)
  const finalOutcomeText = outcomeLabel(data.consensus?.outcome ?? ratings[0]?.outcome)
  const isFinalized = data.grading_status === 'FINALIZED'

  const aiScore = typeof data.ai_score === 'number' ? data.ai_score : null
  const primaryRating = ratings[0]
  const recheckInfo = primaryRating?.discrepancy_recheck || null
  const criteriaComparison = Array.isArray(data.criteria_comparison)
    ? data.criteria_comparison.filter((item) => item.ai_score != null || item.teacher_score != null)
    : []
  const discrepancy =
    data.discrepancy ||
    evaluateDiscrepancy({
      aiScore,
      teacherScore,
      aiRawScore: data.ai_raw_score ?? null,
      teacherRawScore: primaryRating?.raw_score ?? null,
      maxScore: primaryRating?.max_score ?? data.max_score ?? 100,
      gradingStandard: data.grading_standard || 'PRACTICAL',
      aiOutcome: data.ai_outcome ?? null,
      teacherOutcome: data.consensus?.outcome ?? primaryRating?.outcome ?? null,
    })
  const gap = aiScore != null && teacherScore != null ? Math.round((teacherScore - aiScore) * 10) / 10 : null
  const agreement = agreementLevel(discrepancy, Boolean(recheckInfo?.confirmed))

  const officialLabel = approvedAi
    ? tUi('Điểm chính thức (theo AI)')
    : data.section === 'OBJECTIVE'
      ? tUi('Điểm trắc nghiệm')
      : tUi('Điểm chốt chính thức')

  const markers = [
    { key: 'ai', label: 'AI', score: aiScore, dot: 'bg-indigo-500', ring: 'ring-indigo-200 dark:ring-indigo-900' },
    { key: 'teacher', label: 'GV', score: teacherScore, dot: 'bg-teal-500', ring: 'ring-teal-200 dark:ring-teal-900' },
    { key: 'official', label: tUi('Chốt'), score: consensusScore, dot: 'bg-emerald-600', ring: 'ring-emerald-200 dark:ring-emerald-900' },
  ].filter((m) => m.score != null)

  return (
    <section className="overflow-hidden rounded-3xl border border-slate-200/85 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
      {/* Header */}
      <div className="relative overflow-hidden border-b border-slate-100 px-5 py-4 dark:border-slate-800 sm:px-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-10 -top-16 size-48 rounded-full bg-indigo-100/60 blur-3xl dark:bg-indigo-900/30"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -top-10 size-40 rounded-full bg-emerald-100/60 blur-3xl dark:bg-emerald-900/20"
        />
        <div className="relative flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex size-11 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 via-violet-600 to-emerald-500 text-white shadow-lg shadow-indigo-600/25">
              <Scale className="size-5" />
            </div>
            <div>
              <h2 className="text-[15px] font-bold leading-tight text-slate-900 dark:text-white">
                {tUi('Đối chiếu kết quả chấm')}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {tUi('AI chấm trước → giáo viên chấm độc lập → chốt điểm chính thức cho học viên')}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <IndependentGradingStatus
              status={data.grading_status}
              count={ratings.length || (consensusScore != null ? 1 : 0)}
            />
            <button
              type="button"
              disabled={query.isFetching}
              onClick={() => void query.refetch()}
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 shadow-2xs transition-colors hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <RotateCcw className={`size-3.5 ${query.isFetching ? 'animate-spin' : ''}`} />
              <span>{tUi('Làm mới')}</span>
            </button>
          </div>
        </div>
      </div>

      <div className="space-y-5 p-5 sm:p-6">
        {!isFinalized && <GradingClaimBadge claims={data.grading_claims} />}

        {/* Luồng điểm: AI → Giáo viên → Chốt */}
        <div className="grid items-stretch gap-3 lg:grid-cols-[1fr_auto_1fr_auto_1.15fr]">
          <ScoreStage
            tone="indigo"
            step="01"
            title={tUi('AI đánh giá')}
            icon={<Sparkles className="size-4" />}
            score={aiScore}
            emptyText={tUi('Chưa có điểm AI')}
            caption={aiOutcomeText || tUi('Đánh giá tự động từ AI')}
          />
          <StageArrow />
          <ScoreStage
            tone="teal"
            step="02"
            title={tUi('Giáo viên chấm')}
            icon={<UserCheck className="size-4" />}
            score={teacherScore}
            emptyText={tUi('Chưa chấm')}
            caption={teacherScore != null ? teacherName : tUi('Đang chờ giáo viên chấm độc lập')}
          />
          <StageArrow />
          <ScoreStage
            tone="emerald"
            step="03"
            title={officialLabel}
            icon={isFinalized ? <CheckCircle2 className="size-4" /> : <Award className="size-4" />}
            score={consensusScore}
            emptyText={tUi('Chưa chốt')}
            caption={
              finalOutcomeText ||
              (consensusScore != null ? tUi('Điểm ghi nhận cho học viên') : tUi('Chưa phát hành điểm chốt'))
            }
            highlight
          />
        </div>

        {/* Thước đo chung + độ lệch */}
        {markers.length > 0 && (
          <div className="grid gap-4 rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-950/40 md:grid-cols-[1fr_auto] md:items-center">
            <div className="min-w-0 space-y-2">
              <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <span>{tUi('Vị trí điểm trên thang 100')}</span>
                <span className="flex items-center gap-3 normal-case tracking-normal">
                  {markers.map((m) => (
                    <span key={m.key} className="inline-flex items-center gap-1 font-semibold">
                      <span className={`size-2 rounded-full ${m.dot}`} />
                      {m.label}
                    </span>
                  ))}
                </span>
              </div>
              <div className="relative h-9">
                <div className="absolute inset-x-0 top-1/2 h-2 -translate-y-1/2 rounded-full bg-gradient-to-r from-rose-200 via-amber-200 to-emerald-200 dark:from-rose-900/60 dark:via-amber-900/60 dark:to-emerald-900/60" />
                {[25, 50, 75].map((tick) => (
                  <span
                    key={tick}
                    className="absolute top-1/2 h-3.5 w-px -translate-y-1/2 bg-white/90 dark:bg-slate-900"
                    style={{ left: `${tick}%` }}
                  />
                ))}
                {markers.map((m, idx) => (
                  <span
                    key={m.key}
                    title={`${m.label}: ${m.score}/100`}
                    className={`absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-md ring-4 dark:border-slate-900 ${m.dot} ${m.ring}`}
                    style={{ left: `${scorePercent(m.score)}%`, zIndex: 10 + idx }}
                  />
                ))}
              </div>
              <div className="flex justify-between text-[10px] font-semibold tabular-nums text-slate-400">
                <span>0</span>
                <span>25</span>
                <span>50</span>
                <span>75</span>
                <span>100</span>
              </div>
            </div>

            {agreement && gap != null && (
              <div
                className={`flex items-center gap-3 rounded-2xl border px-4 py-3 md:min-w-[240px] ${agreement.className}`}
              >
                <span className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${agreement.iconClass}`}>
                  <agreement.icon className="size-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-wider opacity-80">{tUi('Lệch AI ↔ GV')}</p>
                  <p className="text-lg font-black tabular-nums leading-tight">
                    {discrepancy.unit === 'TOEIC_RAW' && discrepancy.raw_delta != null
                      ? tUi('{{v0}}{{v1}} bậc (/{{v2}})', { v0: discrepancy.raw_delta > 0 ? '+' : '', v1: discrepancy.raw_delta, v2: discrepancy.max_score })
                      : tUi('{{v0}}{{v1}} điểm', { v0: gap > 0 ? '+' : '', v1: gap })}
                  </p>
                  <p className="text-[11px] font-semibold">{agreement.label}</p>
                </div>
              </div>
            )}
          </div>
        )}

        {recheckInfo?.triggered && (
          <div className="rounded-2xl border border-amber-200/90 bg-amber-50/75 p-4 text-xs leading-5 text-amber-950 dark:border-amber-800/70 dark:bg-amber-950/35 dark:text-amber-200 space-y-1.5">
            <p className="flex items-center gap-2 font-bold">
              <ShieldAlert className="size-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>
                {recheckInfo.confirmed
                  ? tUi('Giáo viên đã rà soát lại bài gốc và xác nhận giữ quyết định dù lệch lớn với AI')
                  : tUi('Giáo viên đã rà soát và điều chỉnh lại điểm sau cảnh báo chênh lệch lớn')}
              </span>
            </p>
            {recheckInfo.revised_after_recheck &&
              recheckInfo.initial_teacher_score != null &&
              recheckInfo.final_teacher_score != null && (
                <p className="font-mono text-[11px] text-amber-800 dark:text-amber-300">
                  {tUi('Điều chỉnh khi rà soát:')} {recheckInfo.initial_teacher_score}/100 → {recheckInfo.final_teacher_score}/100
                </p>
              )}
            {recheckInfo.recheck_note && (
              <p className="whitespace-pre-wrap text-slate-700 dark:text-slate-200">
                <strong className="font-semibold">{tUi('Lý do xác nhận:')}</strong> {recheckInfo.recheck_note}
              </p>
            )}
            {Array.isArray(recheckInfo.flagged_areas) && recheckInfo.flagged_areas.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span className="font-semibold text-amber-800 dark:text-amber-300">
                  {tUi('Mục đã được đánh dấu rà soát:')}
                </span>
                {recheckInfo.flagged_areas.map((area) => (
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

        {criteriaComparison.length > 0 && (
          <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-950/40">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                {tUi('Đối chiếu chi tiết theo từng tiêu chí (AI ↔ Giáo viên)')}
              </p>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Tiêu chí lệch &gt; 15 điểm được đánh dấu đỏ
              </span>
            </div>
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {criteriaComparison.map((item) => {
                const abs = item.delta_points != null ? Math.abs(item.delta_points) : null
                const tone =
                  abs == null
                    ? 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
                    : item.is_large
                      ? 'border-rose-300 bg-rose-50/70 dark:border-rose-800/70 dark:bg-rose-950/30'
                      : abs > 5
                        ? 'border-amber-200 bg-amber-50/60 dark:border-amber-800/70 dark:bg-amber-950/25'
                        : 'border-emerald-200/80 bg-white dark:border-emerald-900/50 dark:bg-slate-900'
                const deltaPill =
                  abs == null
                    ? 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                    : item.is_large
                      ? 'bg-rose-600 text-white'
                      : abs > 5
                        ? 'bg-amber-500 text-white'
                        : 'bg-emerald-600/15 text-emerald-700 dark:text-emerald-300'
                return (
                  <div key={item.key} className={`rounded-xl border p-3 ${tone}`}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-semibold text-slate-800 dark:text-slate-100" title={item.label}>
                        {item.label}
                      </span>
                      {item.delta_points != null && (
                        <span className={`shrink-0 rounded-full px-2 py-0.5 font-mono text-[10.5px] font-bold tabular-nums ${deltaPill}`}>
                          {item.delta_points > 0 ? '+' : ''}
                          {item.delta_points}{tUi('đ')}
                        </span>
                      )}
                    </div>
                    <div className="mt-2 flex items-center justify-between text-[11px] font-mono tabular-nums">
                      <span className="text-indigo-600 dark:text-indigo-400">
                        AI: <strong>{item.ai_score ?? '—'}</strong>
                      </span>
                      <span className="text-teal-700 dark:text-teal-300">
                        GV: <strong>{item.teacher_score ?? '—'}</strong>
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {isFinalized && teacherFeedback && (
          <figure className="relative overflow-hidden rounded-2xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50/80 to-white p-5 dark:border-emerald-900/60 dark:from-emerald-950/30 dark:to-slate-900">
            <Quote
              aria-hidden="true"
              className="absolute right-4 top-4 size-10 text-emerald-200 dark:text-emerald-900"
            />
            <figcaption className="mb-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
              <MessageSquareText className="size-3.5" />
              {tUi('Nhận xét của')} {teacherName}
            </figcaption>
            <blockquote className="relative whitespace-pre-wrap border-l-[3px] border-emerald-400 pl-4 text-[13px] leading-6 text-slate-700 dark:text-slate-200">
              {teacherFeedback}
            </blockquote>
          </figure>
        )}
      </div>
    </section>
  )
}

function agreementLevel(discrepancy: DiscrepancyEvaluation, recheckedConfirmed: boolean) {
  if (discrepancy.delta_points == null && discrepancy.raw_delta == null) return null
  if (discrepancy.is_large) {
    return {
      label: recheckedConfirmed
        ? tUi('Chênh lệch lớn · Đã rà soát xác nhận')
        : tUi('Chênh lệch lớn (cần đối chiếu rubric)'),
      icon: TriangleAlert,
      className:
        'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200',
      iconClass: 'bg-rose-600 text-white',
    }
  }
  const isClose =
    discrepancy.unit === 'TOEIC_RAW' && discrepancy.raw_delta != null
      ? Math.abs(discrepancy.raw_delta) === 0
      : discrepancy.absolute_delta_points != null && discrepancy.absolute_delta_points <= 5
  if (isClose) {
    return {
      label: tUi('AI và giáo viên thống nhất'),
      icon: CheckCircle2,
      className:
        'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200',
      iconClass: 'bg-emerald-600 text-white',
    }
  }
  return {
    label: tUi('Chênh lệch vừa phải'),
    icon: Scale,
    className:
      'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200',
    iconClass: 'bg-amber-500 text-white',
  }
}

const STAGE_TONES = {
  indigo: {
    card: 'border-indigo-200/80 bg-gradient-to-br from-indigo-50/80 to-white dark:border-indigo-900/60 dark:from-indigo-950/40 dark:to-slate-900',
    text: 'text-indigo-700 dark:text-indigo-300',
    chip: 'bg-indigo-600/10 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-300',
    stroke: '#6366F1',
    track: 'stroke-indigo-100 dark:stroke-indigo-950',
  },
  teal: {
    card: 'border-teal-200/80 bg-gradient-to-br from-teal-50/80 to-white dark:border-teal-900/60 dark:from-teal-950/40 dark:to-slate-900',
    text: 'text-teal-700 dark:text-teal-300',
    chip: 'bg-teal-600/10 text-teal-600 dark:bg-teal-500/20 dark:text-teal-300',
    stroke: '#14B8A6',
    track: 'stroke-teal-100 dark:stroke-teal-950',
  },
  emerald: {
    card: 'border-emerald-300 bg-gradient-to-br from-emerald-50 via-emerald-50/40 to-white shadow-md shadow-emerald-600/10 dark:border-emerald-800 dark:from-emerald-950/50 dark:via-emerald-950/20 dark:to-slate-900',
    text: 'text-emerald-700 dark:text-emerald-300',
    chip: 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/30',
    stroke: '#059669',
    track: 'stroke-emerald-100 dark:stroke-emerald-950',
  },
} as const

function ScoreStage({
  tone,
  step,
  title,
  icon,
  score,
  emptyText,
  caption,
  highlight = false,
}: {
  tone: keyof typeof STAGE_TONES
  step: string
  title: string
  icon: ReactNode
  score: number | null | undefined
  emptyText: string
  caption: string
  highlight?: boolean
}) {
  useUiLanguage()
  const t = STAGE_TONES[tone]
  const pct = scorePercent(score)
  const radius = 30
  const circumference = 2 * Math.PI * radius
  const hasScore = typeof score === 'number' && Number.isFinite(score)

  return (
    <div className={`relative flex items-center gap-4 rounded-2xl border p-4 ${t.card}`}>
      <div className="relative size-[76px] shrink-0">
        <svg viewBox="0 0 76 76" className="size-full -rotate-90">
          <circle cx="38" cy="38" r={radius} fill="none" strokeWidth="7" className={t.track} />
          {hasScore && (
            <circle
              cx="38"
              cy="38"
              r={radius}
              fill="none"
              stroke={t.stroke}
              strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={circumference * (1 - Math.max(pct, 2) / 100)}
              className="transition-[stroke-dashoffset] duration-700"
            />
          )}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          {hasScore ? (
            <>
              <span
                className={`text-xl font-black leading-none tabular-nums ${highlight ? 'text-slate-900 dark:text-white' : t.text}`}
              >
                {score}
              </span>
              <span className="text-[9px] font-bold text-slate-400">/100</span>
            </>
          ) : (
            <span className="text-lg font-black text-slate-300 dark:text-slate-600">—</span>
          )}
        </div>
      </div>

      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] font-black tracking-[0.18em] text-slate-400">{tUi('BƯỚC')} {step}</span>
          <span className={`flex size-7 shrink-0 items-center justify-center rounded-lg ${t.chip}`}>{icon}</span>
        </div>
        <p className={`text-[13px] font-bold leading-tight ${t.text}`}>{title}</p>
        {!hasScore && <p className="text-sm font-bold text-slate-400 dark:text-slate-500">{emptyText}</p>}
        <p className="truncate text-[11.5px] font-medium text-slate-500 dark:text-slate-400" title={caption}>
          {caption}
        </p>
      </div>
    </div>
  )
}

function StageArrow() {
  return (
    <div aria-hidden="true" className="hidden items-center justify-center lg:flex">
      <span className="flex size-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-400 shadow-2xs dark:border-slate-700 dark:bg-slate-800">
        <ChevronRight className="size-4" />
      </span>
    </div>
  )
}

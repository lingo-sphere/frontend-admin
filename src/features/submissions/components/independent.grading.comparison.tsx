// Thành phần hiển thị bảng đối chiếu điểm AI, điểm giáo viên và điểm chốt chính thức.
import { useQuery } from '@tanstack/react-query'
import {
  Award,
  CheckCircle2,
  MessageSquareText,
  RotateCcw,
  Sparkles,
  UserCheck,
} from 'lucide-react'
import { api } from '@/services/api.client'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { GradingClaimBadge } from '@/features/submissions/components/grading.claim.badge'
import { IndependentGradingStatus } from '@/features/submissions/components/independent.grading.status'
import type { GradingClaim } from '@/features/submissions/helpers/grading.claim'

interface Comparison {
  grading_claims?: GradingClaim[]
  read_only?: boolean
  grading_status: string
  ai_score: number | null
  ai_outcome?: string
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
    outcome?: string
    feedback: string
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
        Không nhận được dữ liệu đối chiếu từ máy chủ.
      </div>
    )
  }

  if (data.container_only) {
    return (
      <div className="space-y-4">
        {data.children?.map((s) => (
          <section key={s.id} className="space-y-2">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Đối chiếu {s.skill}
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
  const teacherName = ratings[0]?.reviewer_name || ratings[0]?.label || 'Giáo viên'
  const teacherFeedback =
    ratings.map((r) => r.feedback?.trim()).find(Boolean) || data.consensus?.feedback?.trim() || ''
  const aiOutcomeText = outcomeLabel(data.ai_outcome)
  const finalOutcomeText = outcomeLabel(data.consensus?.outcome ?? ratings[0]?.outcome)

  const aiPct = scorePercent(data.ai_score)
  const teacherPct = scorePercent(teacherScore)
  const officialPct = scorePercent(consensusScore)

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200/85 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs">
      <div className="h-[3px] w-full bg-gradient-to-r from-indigo-600 via-violet-500 to-emerald-500" />

      <div className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200/70 dark:border-indigo-800/60 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white leading-tight">
                Đối chiếu kết quả chấm
              </h2>
              <p className="text-[11.5px] text-slate-500 dark:text-slate-400 mt-0.5">
                Tổng hợp điểm AI ban đầu, điểm giáo viên và điểm chốt cuối cùng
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
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800/70 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer disabled:opacity-60"
            >
              <RotateCcw className={`w-3.5 h-3.5 ${query.isFetching ? 'animate-spin' : ''}`} />
              <span>Làm mới</span>
            </button>
          </div>
        </div>

        {data.grading_status !== 'FINALIZED' && <GradingClaimBadge claims={data.grading_claims} />}

        <div className="grid gap-3.5 sm:grid-cols-3">
          <div className="relative overflow-hidden rounded-2xl border border-indigo-200/75 dark:border-indigo-900/60 bg-gradient-to-br from-indigo-50/75 via-white to-white dark:from-indigo-950/35 dark:via-slate-900 dark:to-slate-900 p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-700/80 dark:text-indigo-300/90">
                Điểm AI đánh giá
              </span>
              <span className="w-8 h-8 rounded-xl bg-indigo-600/10 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4" />
              </span>
            </div>

            <div className="flex items-baseline gap-1 tabular-nums">
              <span className="text-2xl font-black tracking-tight text-indigo-700 dark:text-indigo-300">
                {data.ai_score == null ? '—' : data.ai_score}
              </span>
              {data.ai_score != null && (
                <span className="text-xs font-semibold text-slate-400">/100</span>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="h-1.5 w-full rounded-full bg-indigo-100 dark:bg-indigo-950/70 overflow-hidden">
                <div
                  className="h-full rounded-full bg-indigo-600 dark:bg-indigo-400 transition-all duration-500"
                  style={{ width: `${aiPct}%` }}
                />
              </div>
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                {aiOutcomeText || 'Đánh giá tự động từ AI'}
              </p>
            </div>
          </div>

          <div className="relative overflow-hidden rounded-2xl border border-teal-200/75 dark:border-teal-900/60 bg-gradient-to-br from-teal-50/70 via-white to-white dark:from-teal-950/30 dark:via-slate-900 dark:to-slate-900 p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-teal-700/80 dark:text-teal-300/90">
                Giáo viên chấm
              </span>
              <span className="w-8 h-8 rounded-xl bg-teal-600/10 dark:bg-teal-500/20 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
                <UserCheck className="w-4 h-4" />
              </span>
            </div>

            {teacherScore != null ? (
              <div className="flex items-baseline gap-1 tabular-nums">
                <span className="text-2xl font-black tracking-tight text-teal-700 dark:text-teal-300">
                  {teacherScore}
                </span>
                <span className="text-xs font-semibold text-slate-400">/100</span>
              </div>
            ) : (
              <p className="text-lg font-bold text-slate-400 dark:text-slate-500">Chưa chấm</p>
            )}

            <div className="space-y-1.5">
              <div className="h-1.5 w-full rounded-full bg-teal-100 dark:bg-teal-950/70 overflow-hidden">
                <div
                  className="h-full rounded-full bg-teal-500 dark:bg-teal-400 transition-all duration-500"
                  style={{ width: `${teacherPct}%` }}
                />
              </div>
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                {teacherScore != null ? teacherName : 'Đang chờ giáo viên chấm độc lập'}
              </p>
            </div>
          </div>

          <div className="relative overflow-hidden rounded-2xl border border-emerald-300/80 dark:border-emerald-800/70 bg-gradient-to-br from-emerald-50/90 via-emerald-50/35 to-white dark:from-emerald-950/45 dark:via-emerald-950/20 dark:to-slate-900 p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                {approvedAi
                  ? 'Điểm chính thức (theo AI)'
                  : data.section === 'OBJECTIVE'
                    ? 'Điểm trắc nghiệm'
                    : 'Điểm chốt chính thức'}
              </span>
              <span className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs shadow-emerald-600/25">
                {data.grading_status === 'FINALIZED' ? (
                  <CheckCircle2 className="w-4 h-4" />
                ) : (
                  <Award className="w-4 h-4" />
                )}
              </span>
            </div>

            {consensusScore != null ? (
              <div className="flex items-baseline gap-1 tabular-nums">
                <span className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">
                  {consensusScore}
                </span>
                <span className="text-xs font-semibold text-slate-400">/100</span>
              </div>
            ) : (
              <p className="text-lg font-bold text-slate-400 dark:text-slate-500">Chưa chốt</p>
            )}

            <div className="space-y-1.5">
              <div className="h-1.5 w-full rounded-full bg-emerald-100 dark:bg-emerald-950/70 overflow-hidden">
                <div
                  className="h-full rounded-full bg-emerald-600 dark:bg-emerald-400 transition-all duration-500"
                  style={{ width: `${officialPct}%` }}
                />
              </div>
              <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 truncate">
                {finalOutcomeText ||
                  (consensusScore != null ? 'Điểm ghi nhận cho học viên' : 'Chưa phát hành điểm chốt')}
              </p>
            </div>
          </div>
        </div>

        {data.grading_status === 'FINALIZED' && teacherFeedback && (
          <div className="rounded-2xl border border-emerald-200/80 dark:border-emerald-900/60 bg-emerald-50/40 dark:bg-emerald-950/20 p-4 space-y-1.5">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
              <MessageSquareText className="w-3.5 h-3.5" />
              <span>Nhận xét của giáo viên</span>
            </div>
            <p className="whitespace-pre-wrap text-xs leading-6 text-slate-700 dark:text-slate-200">
              {teacherFeedback}
            </p>
          </div>
        )}
      </div>
    </section>
  )
}

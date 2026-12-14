// Component hiển thị tóm tắt mức độ hoàn thành nhiệm vụ và chính sách điều chỉnh điểm AI/giáo viên.
import { AlertCircle, ArrowRight, CheckCircle2, ClipboardCheck, XCircle } from 'lucide-react'
import type { TaskAssessment, ScorePolicy } from '@/features/submissions/helpers/teacher.grading'
import { tUi, useUiLanguage } from '@/i18n/ui.text'

const OUTCOME_META: Record<
  string,
  { label: string; badgeClass: string; icon: 'success' | 'warning' | 'danger' }
> = {
  ON_TASK: {
    get label() { return tUi('Đáp ứng đầy đủ') },
    badgeClass:
      'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20',
    icon: 'success',
  },
  PARTIAL: {
    get label() { return tUi('Đáp ứng một phần') },
    badgeClass: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/25',
    icon: 'warning',
  },
  OFF_TOPIC: {
    get label() { return tUi('Hoàn toàn lệch đề') },
    badgeClass: 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-500/25',
    icon: 'danger',
  },
  UNGRADABLE: {
    get label() { return tUi('Không thể chấm') },
    badgeClass: 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-500/25',
    icon: 'danger',
  },
  UNCERTAIN: {
    get label() { return tUi('Cần kiểm tra') },
    badgeClass: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/25',
    icon: 'warning',
  },
}

const REQUIREMENT_STATUS_META: Record<string, { label: string; className: string }> = {
  MET: {
    get label() { return tUi('Đã đáp ứng') },
    className: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  },
  PARTIAL: {
    get label() { return tUi('Chưa đầy đủ') },
    className: 'bg-amber-500/10 text-amber-700 dark:text-amber-300',
  },
  MISSING: {
    get label() { return tUi('Chưa thực hiện') },
    className: 'bg-rose-500/10 text-rose-700 dark:text-rose-300',
  },
  UNKNOWN: {
    get label() { return tUi('Chưa xác định') },
    className: 'bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-400',
  },
}

export function WritingTaskAssessmentSummary({
  evaluation,
  title,
}: {
  evaluation?: Record<string, unknown> | null
  title: string
}) {
  useUiLanguage()
  const assessment = evaluation?.task_assessment as TaskAssessment | undefined
  const policy = evaluation?.score_policy as ScorePolicy | undefined
  if (!assessment || typeof assessment !== 'object') return null

  const meta = OUTCOME_META[assessment.outcome] || {
    label: assessment.outcome || '—',
    badgeClass: 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300',
    icon: 'warning' as const,
  }
  const requirements = Array.isArray(assessment.requirements) ? assessment.requirements : []

  return (
    <section className="rounded-2xl border border-slate-200/85 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-2xs space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-8 h-8 rounded-xl bg-violet-500/10 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0">
            <ClipboardCheck className="w-4 h-4" />
          </span>
          <p className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">{title}</p>
        </div>

        <span
          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold shrink-0 ${meta.badgeClass}`}
        >
          {meta.icon === 'success' ? (
            <CheckCircle2 className="w-3 h-3" />
          ) : meta.icon === 'danger' ? (
            <XCircle className="w-3 h-3" />
          ) : (
            <AlertCircle className="w-3 h-3" />
          )}
          <span>{meta.label}</span>
        </span>
      </div>

      {assessment.reason && (
        <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          {assessment.reason}
        </p>
      )}

      {policy && (
        <div className="rounded-xl border border-slate-200/75 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/45 p-3 space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <div>
              <span className="text-[10.5px] text-slate-500 dark:text-slate-400 block">
                {tUi('Điểm trước điều kiện')}
              </span>
              <span className="font-mono font-bold text-slate-700 dark:text-slate-200">
                {policy.pre_policy_score}
              </span>
            </div>
            <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <div className="text-right">
              <span className="text-[10.5px] text-slate-500 dark:text-slate-400 block">
                {tUi('Điểm sau áp dụng')}
              </span>
              <span className="font-mono font-black text-indigo-600 dark:text-indigo-400">
                {policy.final_score}
              </span>
            </div>
          </div>
          {policy.applied_cap === 0 && (
            <p className="text-[11px] text-rose-600 dark:text-rose-400 pt-1 border-t border-slate-200/70 dark:border-slate-700/60">
              {tUi('Không thực hiện nhiệm vụ nên điểm ngôn ngữ không bù vào điểm bài làm.')}
            </p>
          )}
        </div>
      )}

      {requirements.length > 0 && (
        <ul className="space-y-2">
          {requirements.map((r, i) => {
            const statusMeta = REQUIREMENT_STATUS_META[r?.status || ''] || {
              label: r?.status || '—',
              className: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
            }
            const evidenceList = Array.isArray(r?.evidence) ? r.evidence : []

            return (
              <li
                key={r?.requirement_id || i}
                className="rounded-xl border border-slate-200/70 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/35 p-2.5 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11.5px] font-bold text-slate-800 dark:text-slate-200">
                    {i === 0 ? tUi('Nhiệm vụ chính') : tUi('Yêu cầu {{v0}}', { v0: i })}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${statusMeta.className}`}
                  >
                    {statusMeta.label}
                  </span>
                </div>
                {evidenceList.map((quote, j) => (
                  <blockquote
                    key={j}
                    className="border-l-2 border-indigo-400/70 bg-white/80 dark:bg-slate-900/60 pl-2.5 py-1 pr-2 rounded-r-lg text-[11px] italic text-slate-600 dark:text-slate-300"
                  >
                    {quote}
                  </blockquote>
                ))}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

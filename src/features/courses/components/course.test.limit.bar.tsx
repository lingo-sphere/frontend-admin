// Bảng yêu cầu số câu theo từng kỹ năng của đề cuối chương / cuối khóa: đã có bao nhiêu, cần thêm bao nhiêu.

import { CheckCircle2, AlertTriangle, ListChecks } from 'lucide-react'
import {
  COURSE_TEST_SKILLS,
  COURSE_TEST_SKILL_LABELS,
  type CourseTestKind,
  type CourseTestLimits,
  type CourseTestSkillCounts,
} from '@/features/courses/data/course.test.limits'

interface CourseTestLimitBarProps {
  kind: CourseTestKind
  limits: CourseTestLimits
  counts: CourseTestSkillCounts
  isVi: boolean
  is4Skills?: boolean
  /** compact: một dòng ở chân trình soạn; panel: bảng chi tiết ở đầu */
  variant?: 'panel' | 'compact'
}

function statusOf(used: number, required: number) {
  if (used === required) return 'done' as const
  if (used > required) return 'over' as const
  return 'missing' as const
}

export function CourseTestLimitBar({
  kind,
  limits,
  counts,
  isVi,
  is4Skills,
  variant = 'panel',
}: CourseTestLimitBarProps) {
  const skills = COURSE_TEST_SKILLS.filter((s) => limits[s] > 0 || counts[s] > 0)
  const totalMissing = skills.reduce((sum, s) => sum + Math.max(0, limits[s] - counts[s]), 0)
  const totalOver = skills.reduce((sum, s) => sum + Math.max(0, counts[s] - limits[s]), 0)
  const isComplete = totalMissing === 0 && totalOver === 0
  const label = (s: (typeof skills)[number]) => (isVi ? COURSE_TEST_SKILL_LABELS[s].vi : COURSE_TEST_SKILL_LABELS[s].en)

  const summary = isComplete
    ? isVi ? 'Đề đã đủ số câu yêu cầu' : 'All required questions added'
    : [
        totalMissing > 0 ? (isVi ? `Còn thiếu ${totalMissing} câu` : `${totalMissing} missing`) : '',
        totalOver > 0 ? (isVi ? `Thừa ${totalOver} câu` : `${totalOver} over`) : '',
      ].filter(Boolean).join(' · ')

  if (variant === 'compact') {
    return (
      <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
        {skills.map((skill) => {
          const st = statusOf(counts[skill], limits[skill])
          return (
            <span
              key={skill}
              className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 tabular-nums ${
                st === 'done'
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                  : st === 'over'
                  ? 'border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300'
                  : 'border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300'
              }`}
            >
              {label(skill)} <span className="font-bold">{counts[skill]}/{limits[skill]}</span>
            </span>
          )
        })}
        <span className={isComplete ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}>
          {summary}
        </span>
      </div>
    )
  }

  return (
    <div
      className={`rounded-2xl border p-3.5 sm:p-4 ${
        isComplete
          ? 'border-emerald-200 bg-emerald-50/60 dark:border-emerald-900/60 dark:bg-emerald-950/20'
          : 'border-amber-200 bg-amber-50/50 dark:border-amber-900/60 dark:bg-amber-950/20'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-100">
          <ListChecks className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          <span>
            {kind === 'FINAL'
              ? isVi ? 'Yêu cầu đề thi cuối khóa' : 'Final test requirements'
              : isVi ? 'Yêu cầu đề kiểm tra cuối chương' : 'Chapter test requirements'}
            {typeof is4Skills === 'boolean' && (
              <span className="ml-1 font-semibold text-slate-500 dark:text-slate-400">
                ({is4Skills ? (isVi ? 'khóa 4 kỹ năng' : '4-skill course') : (isVi ? 'khóa 2 kỹ năng' : '2-skill course')})
              </span>
            )}
          </span>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 text-xs font-bold ${
            isComplete ? 'text-emerald-700 dark:text-emerald-300' : 'text-amber-700 dark:text-amber-300'
          }`}
        >
          {isComplete ? <CheckCircle2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
          {summary} · {isVi ? 'Tổng' : 'Total'} {counts.TOTAL}/{limits.TOTAL}
        </span>
      </div>

      <div className={`grid gap-2 ${skills.length > 2 ? 'grid-cols-2 lg:grid-cols-4' : 'grid-cols-2'}`}>
        {skills.map((skill) => {
          const used = counts[skill]
          const required = limits[skill]
          const st = statusOf(used, required)
          const pct = required > 0 ? Math.min(100, Math.round((used / required) * 100)) : 100
          return (
            <div
              key={skill}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  {label(skill)}
                </span>
                <span className="text-sm font-black tabular-nums text-slate-900 dark:text-slate-100">
                  {used}
                  <span className="text-[11px] font-semibold text-slate-400">/{required}</span>
                </span>
              </div>
              <div className="mt-1.5 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    st === 'done' ? 'bg-emerald-500' : st === 'over' ? 'bg-rose-500' : 'bg-amber-400'
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>
              <p
                className={`mt-1.5 text-[11px] font-semibold ${
                  st === 'done'
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : st === 'over'
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-amber-700 dark:text-amber-300'
                }`}
              >
                {st === 'done'
                  ? isVi ? 'Đã đủ' : 'Complete'
                  : st === 'over'
                  ? required === 0
                    ? isVi ? `Không dùng loại này, xóa ${used} câu` : `Not allowed, remove ${used}`
                    : isVi ? `Thừa ${used - required} câu, hãy xóa bớt` : `${used - required} over, remove some`
                  : isVi ? `Cần thêm ${required - used} câu` : `Add ${required - used} more`}
              </p>
            </div>
          )
        })}
      </div>
    </div>
  )
}

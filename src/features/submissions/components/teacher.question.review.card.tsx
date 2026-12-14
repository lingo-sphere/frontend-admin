// Thẻ hiển thị đề, tài nguyên, lựa chọn của học viên và ô đánh giá từng câu.
import { useId, type ReactNode } from 'react'
import { AlertTriangle, BookOpen, CheckCheck, Headphones, ImageIcon, ListChecks, UserRound } from 'lucide-react'
import { GradingSelect } from '@/features/submissions/components/grading.form.controls'
import type { DiscrepantArea } from '@/features/submissions/helpers/grading.comparison'
import { tUi, useUiLanguage } from '@/i18n/ui.text'

export function TeacherQuestionReviewCard({
  index,
  text,
  passage,
  options,
  selectedOption,
  image,
  audio,
  grade,
  disabled,
  onGradeChange,
  id: anchorId,
  flagged,
}: {
  id?: string
  index: number
  text: string
  passage: string
  options: string[]
  selectedOption: string
  image?: ReactNode
  audio?: ReactNode
  grade: string
  disabled: boolean
  onGradeChange: (value: string) => void
  flagged?: DiscrepantArea | null
}) {
  useUiLanguage()
  const id = useId()
  return (
    <section
      id={anchorId}
      tabIndex={-1}
      aria-labelledby={`${id}-title`}
      className={`min-w-0 scroll-mt-80 overflow-hidden rounded-2xl border bg-white shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:bg-slate-900 lg:scroll-mt-24 ${
        flagged
          ? 'border-2 border-amber-400 ring-2 ring-amber-500/15 dark:border-amber-600'
          : 'border-slate-200 dark:border-slate-700'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-4 py-4 dark:border-slate-800 dark:bg-slate-950/30 sm:px-5">
        <div className="flex items-center gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
            <ListChecks aria-hidden="true" className="size-4" />
          </span>
          <h3
            id={`${id}-title`}
            className="text-base font-semibold text-slate-900 dark:text-slate-100"
          >
            {tUi('Câu')} {index + 1}
          </h3>
        </div>
        {flagged && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-100 px-2.5 py-1 text-[11px] font-bold text-amber-900 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-200">
            <AlertTriangle aria-hidden="true" className="size-3.5" />
            {tUi('Khác chấm tự động · Cần rà soát')}
          </span>
        )}
      </div>
      <div className="min-w-0 space-y-5 p-4 sm:p-5">
        {passage && (
          <div className="space-y-2 rounded-xl border border-indigo-100 bg-indigo-50/50 p-4 dark:border-indigo-900/70 dark:bg-indigo-950/20">
            <p className="flex items-center gap-2 text-xs font-semibold text-indigo-700 dark:text-indigo-300">
              <BookOpen aria-hidden="true" className="size-4" />
              {tUi('Đoạn văn đề bài')}
            </p>
            <p className="whitespace-pre-wrap break-words text-sm leading-7 text-slate-700 dark:text-slate-300">
              {passage}
            </p>
          </div>
        )}
        <p className="whitespace-pre-wrap break-words text-sm font-medium leading-7 text-slate-800 dark:text-slate-100">
          {text}
        </p>
        <div
          className={`grid min-w-0 items-start gap-5 ${
            image ? 'xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]' : ''
          }`}
        >
          {image && (
            <div className="min-w-0 space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-700 dark:bg-slate-950/30">
              <p className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                <ImageIcon aria-hidden="true" className="size-4" />
                {tUi('Hình ảnh đề bài')}
              </p>
              <div className="flex justify-center overflow-hidden rounded-lg [&_.ant-image]:max-w-full">
                {image}
              </div>
            </div>
          )}
          <div className="min-w-0 space-y-5">
            {audio && (
              <div className="min-w-0 space-y-3 rounded-xl border border-teal-100 bg-teal-50/40 p-3 dark:border-teal-900/60 dark:bg-teal-950/20">
                <p className="flex items-center gap-2 text-xs font-semibold text-teal-700 dark:text-teal-300">
                  <Headphones aria-hidden="true" className="size-4" />
                  {tUi('Audio đề bài')}
                </p>
                {audio}
              </div>
            )}
            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                {tUi('Các lựa chọn')}
              </p>
              <ol className="grid min-w-0 gap-2.5 sm:grid-cols-2">
                {options.map((option, i) => (
                  <li
                    key={i}
                    className="flex min-w-0 items-start gap-3 rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-700 dark:bg-slate-900"
                  >
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {String.fromCharCode(65 + i)}
                    </span>
                    <span className="min-w-0 break-words text-sm leading-6 text-slate-700 dark:text-slate-200">
                      {option}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </div>
      <div className="grid min-w-0 items-start gap-4 border-t border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/30 sm:grid-cols-2 sm:p-5">
        <div className="min-w-0 space-y-2">
          <p className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
            <UserRound aria-hidden="true" className="size-4" />
            {tUi('Học viên chọn')}
          </p>
          <p className="min-h-11 break-words rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold leading-6 text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
            {selectedOption || tUi('Chưa trả lời')}
          </p>
        </div>
        <div className="min-w-0 space-y-2">
          <label
            htmlFor={`${id}-grade`}
            className="flex items-center gap-2 text-xs font-medium text-indigo-700 dark:text-indigo-300"
          >
            <CheckCheck aria-hidden="true" className="size-4" />
            {tUi('Giáo viên đánh giá')}
          </label>
          <GradingSelect<string>
            id={`${id}-grade`}
            disabled={disabled}
            value={grade}
            onChange={onGradeChange}
            placeholder={tUi('Chọn kết quả')}
            options={[
              { value: 'yes', label: tUi('Đúng') },
              { value: 'no', label: tUi('Sai / chưa trả lời') },
            ]}
          />
        </div>
      </div>
    </section>
  )
}

// Điều hướng nhanh đến câu hỏi từ bảng số câu và trạng thái giáo viên đã đánh giá.
import { ListOrdered } from 'lucide-react'
import { tUi, useUiLanguage } from '@/i18n/ui.text'

export function TeacherQuestionNavigation({
  indices,
  grades,
  getQuestionId,
}: {
  indices: number[]
  grades: Record<number, string>
  getQuestionId: (index: number) => string
}) {
  useUiLanguage()
  const reviewed = indices.filter(
    (index) => grades[index] === 'yes' || grades[index] === 'no'
  ).length
  return (
    <nav
      aria-label={tUi('Chuyển nhanh đến câu hỏi')}
      className="sticky top-20 z-20 min-w-0 self-start rounded-2xl border border-indigo-100 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900 lg:order-last lg:top-24"
    >
      <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
        <ListOrdered aria-hidden="true" className="size-4 text-indigo-600 dark:text-indigo-400" />
        {tUi('Chọn câu hỏi')}
      </h3>
      <p className="mt-2 text-xs leading-5 text-slate-500 dark:text-slate-400">
        {tUi('Đã đánh giá')} {reviewed}/{indices.length} {tUi('câu. Bấm số để chuyển đến câu cần xem.')}
      </p>
      <div className="mt-3 grid max-h-36 grid-cols-6 gap-2 overflow-y-auto p-1 sm:grid-cols-8 lg:max-h-[calc(100dvh-17rem)] lg:grid-cols-5">
        {indices.map((index) => (
          <button
            key={index}
            type="button"
            aria-label={tUi('Đến câu {{v0}}{{v1}}', { v0: index + 1, v1: grades[index] === 'yes' || grades[index] === 'no'
                ? ' — đã đánh giá'
                : ' — chưa đánh giá' })}
            aria-controls={getQuestionId(index)}
            onClick={() => {
              const target = document.getElementById(getQuestionId(index))
              if (!target) return
              target.focus({ preventScroll: true })
              target.scrollIntoView({
                behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
                  ? 'auto'
                  : 'smooth',
                block: 'start',
              })
            }}
            className={`flex min-h-9 min-w-0 items-center justify-center rounded-lg border text-xs font-semibold tabular-nums transition hover:border-indigo-400 hover:ring-2 hover:ring-indigo-500/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 ${
              grades[index] === 'yes' || grades[index] === 'no'
                ? 'border-teal-200 bg-teal-50 text-teal-700 dark:border-teal-800 dark:bg-teal-950/40 dark:text-teal-300'
                : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            {index + 1}
          </button>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-3 border-t border-slate-100 pt-3 text-[10px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
        <span className="flex items-center gap-1.5">
          <span aria-hidden="true" className="size-2 rounded-full bg-teal-500" />
          {tUi('Đã đánh giá')}
        </span>
        <span className="flex items-center gap-1.5">
          <span aria-hidden="true" className="size-2 rounded-full bg-slate-300 dark:bg-slate-600" />
          {tUi('Chưa đánh giá')}
        </span>
      </div>
    </nav>
  )
}

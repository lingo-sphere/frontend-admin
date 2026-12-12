// Thẻ hiển thị tổng quan ngân hàng câu hỏi bài kiểm tra chương học.

import { FileSpreadsheet, CheckCircle2, HelpCircle, Eye, Plus } from 'lucide-react'

interface ChapterAssessmentSummaryProps {
  questionCount: number
  isVi: boolean
  onOpenStudio: (mode?: 'MANUAL' | 'ZIP') => void
}

export function ChapterAssessmentSummary({
  questionCount,
  isVi,
  onOpenStudio,
}: ChapterAssessmentSummaryProps) {
  return (
    <div className="rounded-xl border border-slate-200/80 bg-white/90 p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-900/90 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="space-y-1.5">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
            <FileSpreadsheet className="w-4 h-4 text-indigo-600" />
            <span>{isVi ? 'Ngân hàng câu hỏi trắc nghiệm' : 'Question Bank'}</span>
          </span>
          {questionCount > 0 ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 text-[11px] font-extrabold border border-emerald-300/80 dark:border-emerald-700">
              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
              <span>
                {questionCount} {isVi ? 'câu hỏi' : 'questions'}
              </span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300 text-[11px] font-semibold border border-amber-300/80 dark:border-amber-700">
              <HelpCircle className="w-3 h-3 text-amber-600" />
              <span>{isVi ? 'Chưa có câu hỏi' : 'Empty'}</span>
            </span>
          )}
        </div>

        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
          {isVi
            ? 'Hỗ trợ tự thêm câu hỏi bằng tay (kèm audio, hình ảnh) hoặc nạp nhanh gói ZIP / Excel và chỉnh sửa trực tiếp từng câu hỏi.'
            : 'Add questions manually (with audio & images) or import ZIP / Excel packages with realtime editing.'}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => onOpenStudio('MANUAL')}
          className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-all shadow-xs cursor-pointer"
        >
          {questionCount > 0 ? (
            <>
              <Eye className="w-3.5 h-3.5" />
              <span>
                {isVi
                  ? `Soạn & Chỉnh sửa (${questionCount} câu)`
                  : `Edit Questions (${questionCount})`}
              </span>
            </>
          ) : (
            <>
              <Plus className="w-3.5 h-3.5" />
              <span>{isVi ? 'Thêm câu hỏi thủ công' : 'Add Manually'}</span>
            </>
          )}
        </button>

        {questionCount === 0 && (
          <button
            type="button"
            onClick={() => onOpenStudio('ZIP')}
            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl border border-purple-200 dark:border-purple-800 bg-purple-50 hover:bg-purple-100 dark:bg-purple-950/40 dark:hover:bg-purple-900/50 text-purple-700 dark:text-purple-300 text-xs font-bold transition-all cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>{isVi ? 'Nạp ZIP / Excel' : 'Import ZIP / Excel'}</span>
          </button>
        )}
      </div>
    </div>
  )
}

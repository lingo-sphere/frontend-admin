// Modal tạo mới bộ thẻ từ vựng công khai trong hệ thống từ vựng.

import { X } from 'lucide-react'
import { tUi, useUiLanguage } from '@/i18n/ui.text'
import { ViewportOverlay } from '@/components/viewport.overlay'

interface CreatePublicDeckModalProps {
  isOpen: boolean
  title: string
  description: string
  onTitleChange: (val: string) => void
  onDescriptionChange: (val: string) => void
  onClose: () => void
  onSubmit: (e: React.FormEvent) => void
}

export function CreatePublicDeckModal({
  isOpen,
  title,
  description,
  onTitleChange,
  onDescriptionChange,
  onClose,
  onSubmit,
}: CreatePublicDeckModalProps) {
  useUiLanguage()
  if (!isOpen) return null

  return (
    <ViewportOverlay className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-black/25 dark:bg-black/35 backdrop-blur-[2px] animate-in fade-in duration-150">
      <div
        className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-6 shadow-2xl ring-1 ring-black/5 dark:ring-white/10 space-y-4 animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
            {tUi('Tạo Bộ Thẻ Công Khai Mới')}
          </h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              {tUi('Tên bộ thẻ')} <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => onTitleChange(e.target.value)}
              placeholder={tUi('VD: 300 Từ vựng TOEIC Part 1 - Picture Description')}
              className="w-full h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              {tUi('Mô tả ngắn')}
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => onDescriptionChange(e.target.value)}
              placeholder={tUi('Mô tả mục tiêu học tập và đối tượng phù hợp...')}
              className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {tUi('Hủy')}
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-xs cursor-pointer"
            >
              {tUi('Tạo bộ thẻ')}
            </button>
          </div>
        </form>
      </div>
    </ViewportOverlay>
  )
}

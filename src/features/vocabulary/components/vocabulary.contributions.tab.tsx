// Tab duyệt các từ vựng do người dùng đóng góp vào kho từ điển chung.
import { Check, Pencil, Search, Trash2, Volume2 } from 'lucide-react'
import type { LexicalItem } from '@/features/vocabulary/schemas/vocabulary.schema'
import { tUi, useUiLanguage } from '@/i18n/ui.text'

interface VocabularyContributionsTabProps {
  items: LexicalItem[]
  total: number
  isLoading: boolean
  searchValue: string
  onSearchChange: (val: string) => void
  onViewDetail: (id: string) => void
  onEdit?: (id: string) => void
  onApprove?: (id: string, word: string) => void
  onReject?: (id: string, word: string) => void
  isPendingAction?: boolean
}

export function VocabularyContributionsTab({
  items,
  total,
  isLoading,
  searchValue,
  onSearchChange,
  onViewDetail,
  onEdit,
  onApprove,
  onReject,
  isPendingAction = false,
}: VocabularyContributionsTabProps) {
  useUiLanguage()
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
        <div className="relative flex-1 min-w-[240px] max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={tUi('Tìm từ vựng user đóng góp...')}
            className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <div className="text-xs text-slate-500 dark:text-slate-400">
          {tUi('Tổng:')} <strong className="text-slate-900 dark:text-white">{total}</strong> {tUi('từ đang chờ duyệt')}
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        {isLoading && items.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">{tUi('Đang tải danh sách chờ duyệt...')}</div>
        ) : items.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            {tUi('Hiện không có từ vựng nào do người dùng đóng góp đang chờ duyệt.')}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">{tUi('Từ vựng')}</th>
                  <th className="px-4 py-3 font-semibold">{tUi('Loại / CEFR')}</th>
                  <th className="px-4 py-3 font-semibold">{tUi('Nghĩa chính')}</th>
                  <th className="px-4 py-3 font-semibold">Audio US / UK</th>
                  <th className="px-4 py-3 font-semibold text-right">{tUi('Thao tác')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {items.map((item) => {
                  const id = String(item.id || item._id || '')
                  const primaryMeaning = item.meanings?.[0]
                  return (
                    <tr
                      key={id}
                      onClick={() => onViewDetail(id)}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 cursor-pointer transition-colors"
                    >
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-900 dark:text-white">{item.word}</div>
                        {item.pronunciation && (
                          <div className="text-xs text-slate-500">{item.pronunciation}</div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <span className="rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-xs font-medium text-slate-700 dark:text-slate-300">
                            {item.lexical_type || 'word'}
                          </span>
                          <span className="rounded-md bg-indigo-50 dark:bg-indigo-950/60 px-2 py-0.5 text-xs font-semibold text-indigo-600 dark:text-indigo-300">
                            {item.cefr_level || 'B1'}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 max-w-xs">
                        {primaryMeaning ? (
                          <div className="space-y-0.5">
                            <span className="text-[11px] uppercase font-semibold text-emerald-600">
                              {primaryMeaning.part_of_speech}
                            </span>
                            <p className="text-xs text-slate-700 dark:text-slate-300 line-clamp-2">
                              {primaryMeaning.definition_vi || primaryMeaning.short_meaning_vi || primaryMeaning.definition_en}
                            </p>
                          </div>
                        ) : (
                          <span className="text-xs italic text-slate-400">{tUi('Chưa có nghĩa')}</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5 text-xs">
                          <span
                            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-medium ${
                              item.audio_url_us
                                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                                : 'bg-slate-100 text-slate-400 dark:bg-slate-800'
                            }`}
                          >
                            <Volume2 className="w-3 h-3" />
                            US
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-medium ${
                              item.audio_url_uk
                                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                                : 'bg-slate-100 text-slate-400 dark:bg-slate-800'
                            }`}
                          >
                            <Volume2 className="w-3 h-3" />
                            UK
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="inline-flex items-center gap-1.5">
                          {onEdit && (
                            <button
                              type="button"
                              title={tUi('Chỉnh sửa dữ liệu từ vựng')}
                              disabled={isPendingAction}
                              onClick={() => onEdit(id)}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              {tUi('Sửa')}
                            </button>
                          )}
                          {onApprove && (
                            <button
                              type="button"
                              title={tUi('Duyệt vào kho từ vựng chính thức')}
                              disabled={isPendingAction}
                              onClick={() => onApprove(id, item.word)}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-2.5 py-1.5 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
                            >
                              <Check className="w-3.5 h-3.5" />
                              {tUi('Duyệt')}
                            </button>
                          )}
                          {onReject && (
                            <button
                              type="button"
                              title={tUi('Từ chối đưa vào từ điển chung (chỉ giữ riêng trong sổ tay người tạo)')}
                              disabled={isPendingAction}
                              onClick={() => onReject(id, item.word)}
                              className="inline-flex items-center gap-1 rounded-lg bg-rose-600 hover:bg-rose-500 px-2.5 py-1.5 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              {tUi('Từ chối')}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

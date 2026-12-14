// Thẻ hiển thị file media đã upload kèm xem trước ảnh bằng Ant Design Image, đổi và xóa file.

import { Image } from 'antd'
import { Play, CheckCircle2, Eye, RefreshCw, ExternalLink, Trash2, FileText } from 'lucide-react'
import { resolveStreamUrl } from '@/features/media/hooks/use.r2.uploader'
import { tUi, useUiLanguage } from '@/i18n/ui.text'

interface R2MediaPreviewCardProps {
  value: string
  isVideo: boolean
  isDocument?: boolean
  fileName?: string
  isVi: boolean
  isImagePreviewOpen?: boolean
  onImagePreviewChange?: (open: boolean) => void
  onPreview: () => void
  onChangeFile: () => void
  onRemove: (e: React.MouseEvent) => void
}

export function R2MediaPreviewCard({
  value,
  isVideo,
  isDocument,
  fileName,
  isVi,
  isImagePreviewOpen = false,
  onImagePreviewChange,
  onPreview,
  onChangeFile,
  onRemove,
}: R2MediaPreviewCardProps) {
  useUiLanguage()
  const rawTail = value.split('/').pop()?.trim() || ''
  const isOpaqueTail =
    /^[0-9a-fA-F]{24}$/.test(rawTail) ||
    /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}(?:\.[a-z0-9]+)?$/i.test(rawTail)
  const displayName =
    fileName || (!isOpaqueTail && rawTail ? rawTail : tUi('Tệp tin đã tải lên'))
  const resolvedUrl = resolveStreamUrl(value) || value

  return (
    <div className="relative flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3 rounded-xl border border-emerald-200 bg-emerald-50/50 dark:border-emerald-900/40 dark:bg-emerald-950/20">
      <div
        onClick={onPreview}
        className="flex items-center gap-3 overflow-hidden cursor-pointer group flex-1"
        title={
          isVi
            ? isVideo
              ? 'Bấm để xem trước video đã tải lên'
              : isDocument
              ? 'Bấm để mở tài liệu đã tải lên'
              : 'Bấm để xem ảnh phóng to'
            : isVideo
            ? 'Click to preview video'
            : isDocument
            ? 'Click to open document'
            : 'Click to preview image'
        }
      >
        {!isVideo && !isDocument && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="h-12 w-20 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-black/5 dark:border-slate-800 leading-none"
          >
            <Image
              src={resolvedUrl}
              alt={displayName}
              width={80}
              height={48}
              className="h-12 w-20 object-cover rounded-lg"
              preview={{
                open: isImagePreviewOpen,
                onOpenChange: (open) => onImagePreviewChange?.(open),
                cover: (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-white">
                    <Eye className="w-3 h-3" />
                    <span>{isVi ? 'Xem' : 'View'}</span>
                  </span>
                ),
              }}
            />
          </div>
        )}
        {isVideo && (
          <div className="h-12 w-20 shrink-0 overflow-hidden rounded-lg border border-indigo-200 bg-indigo-950 flex items-center justify-center text-white relative group-hover:bg-indigo-900 transition-colors">
            <Play className="w-5 h-5 fill-white group-hover:scale-110 transition-transform" />
          </div>
        )}
        {isDocument && (
          <div className="h-12 w-20 shrink-0 overflow-hidden rounded-lg border border-indigo-200 bg-indigo-50 dark:border-indigo-800 dark:bg-indigo-950/60 flex items-center justify-center text-indigo-600 dark:text-indigo-400 relative group-hover:bg-indigo-100 dark:group-hover:bg-indigo-900/60 transition-colors">
            <FileText className="w-6 h-6 group-hover:scale-110 transition-transform" />
          </div>
        )}

        <div className="space-y-0.5 overflow-hidden">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-slate-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
            <span className="truncate">{displayName}</span>
          </div>
          <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 truncate">
            <span className="inline-flex items-center gap-1 rounded bg-emerald-100 dark:bg-emerald-900/40 px-1.5 py-0.5 text-[10px] font-medium text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="w-2.5 h-2.5" />
              {isVi ? 'Đã lưu trữ an toàn' : 'Stored securely'}
            </span>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1.5 self-end sm:self-auto shrink-0">
        <button
          type="button"
          onClick={onPreview}
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950 dark:hover:bg-indigo-900 text-[11px] font-bold text-indigo-700 dark:text-indigo-300 transition-colors cursor-pointer"
          title={
            isVideo
              ? isVi
                ? 'Phát video xem trước'
                : 'Play video preview'
              : isDocument
              ? isVi
                ? 'Mở tài liệu'
                : 'Open document'
              : isVi
              ? 'Xem ảnh phóng to'
              : 'View image preview'
          }
        >
          {isVideo ? (
            <>
              <Play className="w-3 h-3 fill-indigo-700 dark:fill-indigo-300" />
              <span>{isVi ? 'Phát video' : 'Play'}</span>
            </>
          ) : isDocument ? (
            <>
              <ExternalLink className="w-3.5 h-3.5 text-indigo-700 dark:text-indigo-300" />
              <span>{isVi ? 'Mở file' : 'Open'}</span>
            </>
          ) : (
            <>
              <Eye className="w-3.5 h-3.5 text-indigo-700 dark:text-indigo-300" />
              <span>{isVi ? 'Xem' : 'View'}</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onChangeFile}
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800 text-[11px] font-semibold text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
          title={tUi('Thay thế file khác')}
        >
          <RefreshCw className="w-3 h-3" />
          <span>{isVi ? 'Đổi' : 'Change'}</span>
        </button>

        <a
          href={resolvedUrl}
          target="_blank"
          rel="noreferrer"
          className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 transition-colors"
          title={tUi('Mở trong tab mới')}
        >
          <ExternalLink className="w-3.5 h-3.5" />
        </a>

        <button
          type="button"
          onClick={onRemove}
          className="p-1.5 rounded-lg border border-rose-200 text-rose-500 hover:bg-rose-50 dark:border-rose-900/40 dark:hover:bg-rose-900/20 transition-colors cursor-pointer"
          title={tUi('Xóa file')}
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  )
}

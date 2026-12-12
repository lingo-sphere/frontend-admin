// Quản lý đề thi và tài liệu đính kèm cho kỹ năng Nói & Viết TOEIC 4 kỹ năng.
import React, { useRef, useState } from 'react'
import { Input, Button, Tag } from 'antd'
import { Sparkles, Mic, PenTool, FileDown, Trash2, Loader2, Upload, ChevronDown, ChevronUp } from 'lucide-react'
import { CourseAssessmentConfigFields } from '@/features/courses/components/course.assessment.config.fields'
import { mediaAdminService } from '@/features/media/services/media.service'
import { toast } from '@/store/toast.store'
import { resolveMediaUrl } from '@/lib/media.utils'
import type { CourseFormData } from '@/features/courses/components/course.basic.info.tab'

const { TextArea } = Input

interface CourseFinalTestSkillsSectionProps {
  formData: CourseFormData
  onChange: (updated: Partial<CourseFormData>) => void
}

export function CourseFinalTestSkillsSection({
  formData,
  onChange,
}: CourseFinalTestSkillsSectionProps) {
  const [isUploadingSpeakingFile, setIsUploadingSpeakingFile] = useState(false)
  const [isUploadingWritingFile, setIsUploadingWritingFile] = useState(false)
  const [isExpanded, setIsExpanded] = useState(false)

  const speakingFileInputRef = useRef<HTMLInputElement>(null)
  const writingFileInputRef = useRef<HTMLInputElement>(null)

  const handleSpeakingFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (file.size > 50 * 1024 * 1024) {
      toast.error('Dung lượng file đề nói không được vượt quá 50MB')
      return
    }

    setIsUploadingSpeakingFile(true)
    try {
      const res = await mediaAdminService.uploadFile(file, 'quiz-audio')
      const uploadedUrl = res.file_url || res.url || res.public_url
      if (uploadedUrl) {
        onChange({
          ...formData,
          final_test_speaking_file_url: uploadedUrl,
        })
        toast.success(`Đã tải lên file đề thi Nói: ${file.name}`)
      } else {
        toast.error('Không nhận được đường dẫn file từ máy chủ.')
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Lỗi khi tải file đề nói.'
      toast.error(msg)
    } finally {
      setIsUploadingSpeakingFile(false)
      if (speakingFileInputRef.current) speakingFileInputRef.current.value = ''
    }
  }

  const handleWritingFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (file.size > 30 * 1024 * 1024) {
      toast.error('Dung lượng file đề viết không được vượt quá 30MB')
      return
    }

    setIsUploadingWritingFile(true)
    try {
      const res = await mediaAdminService.uploadFile(file, 'documents')
      const uploadedUrl = res.file_url || res.url || res.public_url
      if (uploadedUrl) {
        onChange({
          ...formData,
          final_test_writing_file_url: uploadedUrl,
        })
        toast.success(`Đã tải lên file đề thi Viết: ${file.name}`)
      } else {
        toast.error('Không nhận được đường dẫn file từ máy chủ.')
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Lỗi khi tải file đề viết.'
      toast.error(msg)
    } finally {
      setIsUploadingWritingFile(false)
      if (writingFileInputRef.current) writingFileInputRef.current.value = ''
    }
  }

  return (
    <div className="rounded-2xl border border-indigo-200/80 bg-indigo-50/20 dark:border-indigo-900/50 dark:bg-indigo-950/20 overflow-hidden">
      <div
        onClick={() => setIsExpanded((prev) => !prev)}
        className={`flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 p-4 sm:px-5 cursor-pointer select-none transition-colors hover:bg-indigo-50/50 dark:hover:bg-indigo-950/40 ${
          isExpanded ? 'border-b border-indigo-100 dark:border-indigo-900/50' : ''
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="p-1.5 rounded-xl bg-indigo-600 text-white shadow-xs shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider">
              Đề Thi & Tài Liệu Cho 2 Kỹ Năng Nói & Viết (Speaking & Writing)
            </h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Giáo viên có thể nhập đề bài hoặc tải lên file đề đính kèm (.pdf, .docx, audio, hình ảnh) để học viên đọc và làm bài.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Tag color="indigo" className="m-0 font-extrabold text-[11px] px-2.5 py-0.5">
            TOEIC 4 Kỹ Năng
          </Tag>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              setIsExpanded((prev) => !prev)
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/80 hover:bg-white dark:bg-slate-900/80 dark:hover:bg-slate-800 border border-indigo-200/70 dark:border-indigo-800/70 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors cursor-pointer"
          >
            <span className="hidden sm:inline">{isExpanded ? 'Thu gọn' : 'Mở rộng'}</span>
            {isExpanded ? <ChevronUp className="w-3.5 h-3.5 text-slate-500" /> : <ChevronDown className="w-3.5 h-3.5 text-slate-500" />}
          </button>
        </div>
      </div>

      {isExpanded && (
        <div className="p-4 sm:p-5 space-y-4">
          <CourseAssessmentConfigFields
            value={formData.assessment_config}
            onChange={(assessment_config) => onChange({ ...formData, assessment_config })}
          />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-xl border border-amber-200/80 bg-white dark:border-amber-900/40 dark:bg-slate-900 p-4 space-y-3.5 shadow-2xs">
          <div className="flex items-center justify-between border-b border-amber-100 dark:border-amber-900/30 pb-2">
            <label className="text-xs font-bold text-amber-700 dark:text-amber-300 flex items-center gap-1.5">
              <Mic className="w-4 h-4 text-amber-600" />
              <span>1. Đề thi Luyện Nói (Speaking Test):</span>
            </label>
            {formData.final_test_speaking_file_url ? (
              <Tag color="success" className="m-0 text-[10px] font-bold">
                ✓ Đã có file đề
              </Tag>
            ) : (
              <Tag color="warning" className="m-0 text-[10px] font-semibold">
                Chưa đính kèm file
              </Tag>
            )}
          </div>

          <div className="space-y-1">
            <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block">
              Nội dung câu hỏi / Chủ đề nói:
            </span>
            <TextArea
              autoSize={{ minRows: 3, maxRows: 6 }}
              value={formData.final_test_speaking_prompt || ''}
              onChange={(e) => onChange({ ...formData, final_test_speaking_prompt: e.target.value })}
              placeholder="Nhập câu hỏi hoặc chủ đề luyện nói cho học viên (ví dụ: Please introduce yourself and talk about your favorite vacation in 1-2 minutes)..."
              className="rounded-xl text-xs"
            />
          </div>

          <div className="space-y-1.5 pt-1">
            <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block">
              File đề bài / Audio mẫu kỹ năng Nói:
            </span>
            {formData.final_test_speaking_file_url ? (
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-amber-50/60 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-xs">
                <div className="flex items-center gap-2 truncate">
                  <FileDown className="w-4 h-4 text-amber-600 shrink-0" />
                  <a
                    href={resolveMediaUrl(formData.final_test_speaking_file_url)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-indigo-600 dark:text-indigo-400 font-semibold truncate hover:underline"
                  >
                    Xem file đề Nói đính kèm
                  </a>
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    size="small"
                    type="link"
                    onClick={() => speakingFileInputRef.current?.click()}
                    loading={isUploadingSpeakingFile}
                    className="text-xs font-bold text-slate-600 hover:text-indigo-600 dark:text-slate-300 p-0 h-auto"
                  >
                    Đổi file
                  </Button>
                  <Button
                    size="small"
                    type="text"
                    danger
                    icon={<Trash2 className="w-3.5 h-3.5" />}
                    onClick={() => onChange({ ...formData, final_test_speaking_file_url: '' })}
                    className="p-1 h-auto"
                    title="Gỡ file"
                  />
                </div>
              </div>
            ) : (
              <Button
                type="dashed"
                block
                icon={isUploadingSpeakingFile ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                onClick={() => speakingFileInputRef.current?.click()}
                loading={isUploadingSpeakingFile}
                className="rounded-xl border-amber-300 text-amber-800 hover:text-amber-700 hover:border-amber-400 bg-amber-50/40 text-xs font-bold h-9"
              >
                Tải lên file đề Nói (.pdf, .docx, .mp3, .wav)
              </Button>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-emerald-200/80 bg-white dark:border-emerald-900/40 dark:bg-slate-900 p-4 space-y-3.5 shadow-2xs">
          <div className="flex items-center justify-between border-b border-emerald-100 dark:border-emerald-900/30 pb-2">
            <label className="text-xs font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
              <PenTool className="w-4 h-4 text-emerald-600" />
              <span>2. Đề thi Viết Luận (Writing Test):</span>
            </label>
            {formData.final_test_writing_file_url ? (
              <Tag color="success" className="m-0 text-[10px] font-bold">
                ✓ Đã có file đề
              </Tag>
            ) : (
              <Tag color="warning" className="m-0 text-[10px] font-semibold">
                Chưa đính kèm file
              </Tag>
            )}
          </div>

          <div className="space-y-1">
            <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block">
              Nội dung đề bài luận:
            </span>
            <TextArea
              autoSize={{ minRows: 3, maxRows: 6 }}
              value={formData.final_test_writing_prompt || ''}
              onChange={(e) => onChange({ ...formData, final_test_writing_prompt: e.target.value })}
              placeholder="Nhập đề bài viết luận cho học viên (ví dụ: Write a paragraph of 100-150 words describing advantages and disadvantages of remote work)..."
              className="rounded-xl text-xs"
            />
          </div>

          <div className="space-y-1.5 pt-1">
            <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block">
              File đề bài / Tài liệu hướng dẫn Viết:
            </span>
            {formData.final_test_writing_file_url ? (
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 text-xs">
                <div className="flex items-center gap-2 truncate">
                  <FileDown className="w-4 h-4 text-emerald-600 shrink-0" />
                  <a
                    href={resolveMediaUrl(formData.final_test_writing_file_url)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-indigo-600 dark:text-indigo-400 font-semibold truncate hover:underline"
                  >
                    Xem file đề Viết đính kèm
                  </a>
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    size="small"
                    type="link"
                    onClick={() => writingFileInputRef.current?.click()}
                    loading={isUploadingWritingFile}
                    className="text-xs font-bold text-slate-600 hover:text-indigo-600 dark:text-slate-300 p-0 h-auto"
                  >
                    Đổi file
                  </Button>
                  <Button
                    size="small"
                    type="text"
                    danger
                    icon={<Trash2 className="w-3.5 h-3.5" />}
                    onClick={() => onChange({ ...formData, final_test_writing_file_url: '' })}
                    className="p-1 h-auto"
                    title="Gỡ file"
                  />
                </div>
              </div>
            ) : (
              <Button
                type="dashed"
                block
                icon={isUploadingWritingFile ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                onClick={() => writingFileInputRef.current?.click()}
                loading={isUploadingWritingFile}
                className="rounded-xl border-emerald-300 text-emerald-800 hover:text-emerald-700 hover:border-emerald-400 bg-emerald-50/40 text-xs font-bold h-9"
              >
                Tải lên file đề Viết (.pdf, .docx, .png, .jpg)
              </Button>
            )}
          </div>
        </div>
      </div>
        </div>
      )}

      <input
        ref={speakingFileInputRef}
        type="file"
        accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,.mp3,.wav,.m4a"
        onChange={handleSpeakingFileUpload}
        onClick={(e) => {
          ;(e.target as HTMLInputElement).value = ''
        }}
        className="hidden"
      />

      <input
        ref={writingFileInputRef}
        type="file"
        accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,.txt"
        onChange={handleWritingFileUpload}
        onClick={(e) => {
          ;(e.target as HTMLInputElement).value = ''
        }}
        className="hidden"
      />
    </div>
  )
}

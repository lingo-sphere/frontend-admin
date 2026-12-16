// Thẻ quản lý đề thi tốt nghiệp khóa học.

import { useState } from 'react'
import {
  FileSpreadsheet,
  Eye,
  Award,
  CheckCircle2,
  HelpCircle,
  ChevronDown,
  ChevronUp,
  Plus,
  Clock,
} from 'lucide-react'
import { NumberInput } from '@/components/number.input'
import { ExamQuestionStudioEditor } from '@/features/courses/components/exam.question.studio.editor'
import type { CourseFormData } from '@/features/courses/components/course.basic.info.tab'
import { CourseFinalTestSkillsSection } from '@/features/courses/components/course.final.test.skills.section'
import type { ExamQuestionItem } from '@/features/courses/hooks/use.exam.question.editor'

const SHOW_LEGACY_SPEAKING_WRITING_SECTION: boolean = false

interface CourseFinalTestCardProps {
  formData: CourseFormData
  onChange: (updated: Partial<CourseFormData>) => void
  isVi: boolean
}

export function CourseFinalTestCard({
  formData,
  onChange,
  isVi,
}: CourseFinalTestCardProps) {
  const [isStudioEditorOpen, setIsStudioEditorOpen] = useState(false)
  const [isExpanded, setIsExpanded] = useState(false)

  const finalQuestionsCount = formData.final_test_questions?.length || 0

  return (
    <div className="rounded-2xl border border-indigo-500/20 bg-white dark:bg-slate-900 shadow-xs overflow-clip">
      <div
        onClick={() => setIsExpanded((prev) => !prev)}
        className={`flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 p-5 sm:px-6 cursor-pointer select-none transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40 ${
          isExpanded ? 'border-b border-slate-200 dark:border-slate-800' : ''
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600/15 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-400 ring-1 ring-indigo-500/30">
            <Award className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              {isVi
                ? '2. Bài kiểm tra Tốt nghiệp Khóa học (Final Test)'
                : '2. Course Final Test (Graduation Test)'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {isVi
                ? 'Soạn ngân hàng câu hỏi đề thi tốt nghiệp thủ công trực tiếp từng câu kèm audio và hình ảnh.'
                : 'Author graduation exam questions manually with audio and images.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {finalQuestionsCount > 0 ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 text-[11px] font-extrabold border border-emerald-300/80 dark:border-emerald-700">
              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
              <span>
                {finalQuestionsCount} {isVi ? 'câu hỏi' : 'questions'}
              </span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300 text-[11px] font-semibold border border-amber-300/80 dark:border-amber-700">
              <HelpCircle className="w-3 h-3 text-amber-600" />
              <span>{isVi ? 'Chưa có câu hỏi' : 'Empty'}</span>
            </span>
          )}

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              setIsExpanded((prev) => !prev)
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors cursor-pointer"
          >
            <span className="hidden sm:inline">
              {isExpanded
                ? isVi
                  ? 'Thu gọn'
                  : 'Collapse'
                : isVi
                ? 'Mở rộng'
                : 'Expand'}
            </span>
            {isExpanded ? (
              <ChevronUp className="w-4 h-4 text-slate-500" />
            ) : (
              <ChevronDown className="w-4 h-4 text-slate-500" />
            )}
          </button>
        </div>
      </div>

      {isExpanded && (
        <div className="p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-indigo-200/80 bg-indigo-50/40 p-4 dark:border-indigo-800 dark:bg-indigo-950/20">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300"><Clock size={20} /></span>
              <div>
                <label htmlFor="final-test-duration" className="text-sm font-bold text-slate-900 dark:text-slate-100">{isVi ? 'Thời gian làm bài cuối khóa' : 'Final test duration'}</label>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{isVi ? 'Thời gian tổng cho toàn bộ bài thi, từ 1 đến 240 phút.' : 'Total time for the entire exam, from 1 to 240 minutes.'}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <NumberInput id="final-test-duration" min={1} max={240} step={1} fallbackValue={60}
                value={formData.assessment_config?.duration_minutes ?? formData.final_test_duration_minutes ?? 60}
                onChange={value => onChange({ final_test_duration_minutes: value,
                  ...(formData.assessment_config?.duration_minutes !== undefined ? { assessment_config: { ...formData.assessment_config, duration_minutes: value } } : {}),
                })}
                className="h-11 w-24 rounded-full border border-indigo-200 bg-white px-3 text-center text-base font-bold text-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 dark:border-indigo-700 dark:bg-slate-900 dark:text-indigo-300" />
              <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-300">{isVi ? 'phút' : 'minutes'}</span>
            </div>
          </div>
          <div className="rounded-xl border border-slate-200/80 bg-white/90 p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-900/90 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <FileSpreadsheet className="w-4 h-4 text-indigo-600" />
                  <span>
                    {isVi ? 'Ngân hàng câu hỏi Final Test' : 'Question Bank'}
                  </span>
                </span>
                {finalQuestionsCount > 0 ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 text-[11px] font-extrabold border border-emerald-300/80 dark:border-emerald-700">
                    <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                    <span>
                      {finalQuestionsCount} {isVi ? 'câu hỏi' : 'questions'}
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
                  ? 'Thêm câu hỏi thủ công bằng tay (kèm audio, hình ảnh, lời giải) và chỉnh sửa trực tiếp từng câu hỏi.'
                  : 'Add questions manually (with audio, images, explanations) with realtime editing.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setIsStudioEditorOpen(true)}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-all shadow-xs cursor-pointer"
              >
                {finalQuestionsCount > 0 ? (
                  <>
                    <Eye className="w-3.5 h-3.5" />
                    <span>
                      {isVi
                        ? `Soạn & Chỉnh sửa (${finalQuestionsCount} câu)`
                        : `Edit Questions (${finalQuestionsCount})`}
                    </span>
                  </>
                ) : (
                  <>
                    <Plus className="w-3.5 h-3.5" />
                    <span>
                      {isVi ? 'Thêm câu hỏi thủ công' : 'Add Manually'}
                    </span>
                  </>
                )}
              </button>
            </div>
          </div>

          {SHOW_LEGACY_SPEAKING_WRITING_SECTION && formData.category === 'TOEIC_4_SKILLS' && (
            <CourseFinalTestSkillsSection
              formData={formData}
              onChange={onChange}
            />
          )}
        </div>
      )}

      {isStudioEditorOpen && (
        <div className={isExpanded ? 'px-5 pb-5 sm:px-6 sm:pb-6' : 'hidden'}>
          <ExamQuestionStudioEditor
            isOpen={isStudioEditorOpen}
            onClose={() => setIsStudioEditorOpen(false)}
            title={`${
              isVi
                ? 'Soạn Đề Thi Tốt Nghiệp Final Test - '
                : 'Final Test Exam Editor - '
            }${formData.title || 'Khóa học'}`}
            subtitle={
              isVi
                ? 'Đề thi tốt nghiệp đánh giá toàn diện năng lực'
                : 'Comprehensive graduation exam'
            }
            is4Skills={formData.category === 'TOEIC_4_SKILLS'}
            testKind="FINAL"
            isVi={isVi}
            initialQuestions={
              (formData.final_test_questions || []) as ExamQuestionItem[]
            }
            initialGlobalAudioUrl={formData.final_test_audio_url || ''}
            onSave={(q, audioUrl) => {
              onChange({
                final_test_questions: q,
                final_test_audio_url: audioUrl || '',
              })
            }}
          />
        </div>
      )}
    </div>
  )
}

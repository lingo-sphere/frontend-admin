// Soạn ngân hàng câu hỏi trực tiếp trong trang khóa học và bài kiểm tra chương.

import { useEffect, useMemo, useRef, useState } from 'react'
import { Save, Plus, Headphones, BookOpen, Mic, PenTool } from 'lucide-react'
import {
  useExamQuestionEditor,
  type ExamQuestionItem,
} from '@/features/courses/hooks/use.exam.question.editor'
import { ExamQuestionCard } from '@/features/exams/components/exam.question.card'
import { CourseQuestionContext } from '@/features/courses/components/course.question.context'
import { ExamEditorHeader } from '@/features/courses/components/exam.editor.header'
import { ExamEditorGlobalAudio } from '@/features/courses/components/exam.editor.global.audio'
import { EmptyState } from '@/components/empty.state'
import { toast } from '@/store/toast.store'
import { CourseTestLimitBar } from '@/features/courses/components/course.test.limit.bar'
import {
  getAddQuestionBlockReason,
  getCourseTestLimits,
  type CourseTestKind,
  type CourseTestSkill,
} from '@/features/courses/data/course.test.limits'

export interface ExamQuestionStudioEditorProps {
  isOpen: boolean
  onClose: () => void
  title: string
  subtitle?: string
  is4Skills?: boolean
  isLessonMode?: boolean
  /** Loại đề để áp giới hạn số câu: cuối chương hoặc cuối khóa */
  testKind?: CourseTestKind
  isVi: boolean
  initialQuestions?: ExamQuestionItem[]
  initialGlobalAudioUrl?: string
  onSave: (
    questions: ExamQuestionItem[],
    globalAudioUrl: string,
  ) => Promise<void> | void
}

export function ExamQuestionStudioEditor(props: ExamQuestionStudioEditorProps) {
  const testLimits = useMemo(
    () => (props.testKind && !props.isLessonMode ? getCourseTestLimits(props.testKind, Boolean(props.is4Skills)) : null),
    [props.testKind, props.isLessonMode, props.is4Skills],
  )
  return <ExamQuestionStudioEditorInner {...props} testLimits={testLimits} />
}

function ExamQuestionStudioEditorInner({
  isOpen,
  onClose,
  title,
  subtitle,
  is4Skills = false,
  isLessonMode = false,
  testKind,
  isVi,
  initialQuestions = [],
  initialGlobalAudioUrl = '',
  onSave,
  testLimits,
}: ExamQuestionStudioEditorProps & { testLimits: ReturnType<typeof getCourseTestLimits> | null }) {

  const {
    questions,
    globalAudioUrl,
    searchQuery,
    setSearchQuery,
    isSaving,
    uploadingGlobalAudio,
    uploadingQuestionAudioIdx,
    uploadingQuestionImageIdx,
    globalAudioInputRef,
    questionAudioInputRef,
    questionImageInputRef,
    activeQuestionIdxRef,
    filteredQuestions,
    handleAddQuestion,
    handleUploadGlobalAudio,
    handleRemoveGlobalAudio,
    handleDuplicateQuestion,
    handleDeleteQuestion,
    handleUpdateQuestion,
    handleOptionChange,
    handleUploadQuestionAudio,
    handleUploadQuestionImage,
    handleSaveQuestions,
    cleanupSessionMedia,
    isDirty,
    skillCounts,
  } = useExamQuestionEditor({
    isOpen,
    exam: null,
    is4Skills,
    isLessonMode,
    testLimits,
    initialQuestions,
    initialGlobalAudioUrl,
    isVi,
    onSave,
    onClose,
  })

  const addBlockReason = (skill: CourseTestSkill) =>
    testLimits ? getAddQuestionBlockReason(testLimits, skillCounts, skill, isVi) : null

  const editorRef = useRef<HTMLDivElement>(null)
  const [showDiscardConfirm, setShowDiscardConfirm] = useState(false)
  const autoInitializedManualRef = useRef(false)

  useEffect(() => {
    if (!isOpen) {
      autoInitializedManualRef.current = false
      return
    }
    if (!autoInitializedManualRef.current && questions.length === 0) {
      autoInitializedManualRef.current = true
      handleAddQuestion('READING', { silent: true, resetSnapshot: true })
    }
  }, [isOpen, questions.length, handleAddQuestion])

  useEffect(() => {
    if (!isOpen) return
    editorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    const form = editorRef.current?.closest('form')
    const preventUnappliedSubmit = (event: Event) => {
      event.preventDefault()
      event.stopPropagation()
      toast.info(
        isVi
          ? 'Hãy áp dụng hoặc hủy phần câu hỏi đang soạn trước khi lưu khóa học.'
          : 'Apply or discard the question draft before saving the course.',
      )
      editorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
    form?.addEventListener('submit', preventUnappliedSubmit, true)
    return () =>
      form?.removeEventListener('submit', preventUnappliedSubmit, true)
  }, [isOpen, isVi])

  useEffect(() => {
    if (showDiscardConfirm) editorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [showDiscardConfirm])

  if (!isOpen) return null

  const handleSafeClose = async () => {
    await cleanupSessionMedia()
    onClose()
  }

  const handleRequestClose = () => {
    if (isDirty) {
      setShowDiscardConfirm(true)
    } else {
      handleSafeClose()
    }
  }

  return (
    <div ref={editorRef} className="w-full min-w-0 scroll-mt-24 space-y-3">
      {showDiscardConfirm && (
        <div
          role="alert"
          className="rounded-2xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900 dark:bg-amber-950/30 space-y-3"
        >
          <div>
            <p className="text-sm font-bold text-amber-900 dark:text-amber-200">
              {isVi ? 'Hủy các thay đổi câu hỏi?' : 'Discard question changes?'}
            </p>
            <p className="mt-1 text-xs text-amber-800 dark:text-amber-300">
              {isVi
                ? 'Các thay đổi chưa áp dụng và tệp vừa tải lên sẽ bị hủy.'
                : 'Unapplied changes and newly uploaded files will be discarded.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setShowDiscardConfirm(false)}
              className="rounded-xl border border-amber-300 px-4 py-2 text-xs font-bold text-amber-900 dark:text-amber-200 cursor-pointer"
            >
              {isVi ? 'Tiếp tục soạn' : 'Keep editing'}
            </button>
            <button
              type="button"
              onClick={() => {
                setShowDiscardConfirm(false)
                void handleSafeClose()
              }}
              className="rounded-xl bg-amber-700 px-4 py-2 text-xs font-bold text-white cursor-pointer"
            >
              {isVi ? 'Hủy thay đổi' : 'Discard changes'}
            </button>
          </div>
        </div>
      )}
      <div className="flex flex-col w-full min-w-0 bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-900 rounded-2xl shadow-xs overflow-clip">
        <ExamEditorHeader
          exam={{ title, course_title: subtitle }}
          isVi={isVi}
          is4Skills={is4Skills}
          isSystemPlacement={false}
          isLessonMode={isLessonMode}
          questionsCount={questions.length}
          searchQuery={searchQuery}
          uploadingGlobalAudio={uploadingGlobalAudio}
          globalAudioUrl={globalAudioUrl}
          onClose={handleRequestClose}
          onSearchChange={setSearchQuery}
          onOpenGlobalAudioPicker={() => globalAudioInputRef.current?.click()}
          onAddQuestion={handleAddQuestion}
        />

        {testLimits && testKind && (
          <div className="sticky top-[68px] z-20 px-4 sm:px-6 pt-3 pb-2 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm">
            <CourseTestLimitBar kind={testKind} limits={testLimits} counts={skillCounts} isVi={isVi} is4Skills={is4Skills} />
          </div>
        )}

        {!isLessonMode && (
          <ExamEditorGlobalAudio
            globalAudioUrl={globalAudioUrl}
            isVi={isVi}
            onRemove={handleRemoveGlobalAudio}
          />
        )}

        <div className="p-4 sm:p-6 space-y-4 bg-slate-50/50 dark:bg-slate-950/40">
          {questions.length === 0 ? (
            <EmptyState
              icon={BookOpen}
              title={
                isVi
                  ? 'Ngân hàng câu hỏi hiện đang trống'
                  : 'Question bank is currently empty'
              }
              description={
                isVi
                  ? 'Chọn loại kỹ năng bên dưới để thêm câu hỏi thủ công vào đề thi.'
                  : 'Choose a skill below to manually add a new question to this exam.'
              }
              action={
                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleAddQuestion('LISTENING')}
                    disabled={Boolean(addBlockReason('LISTENING'))}
                    title={addBlockReason('LISTENING') || undefined}
                    className="disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition cursor-pointer shadow-xs"
                  >
                    <Headphones className="w-3.5 h-3.5" />
                    <span>{isVi ? 'Thêm câu Nghe' : 'Add Listening'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddQuestion('READING')}
                    disabled={Boolean(addBlockReason('READING'))}
                    title={addBlockReason('READING') || undefined}
                    className="disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold transition cursor-pointer shadow-xs"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>{isVi ? 'Thêm câu Đọc' : 'Add Reading'}</span>
                  </button>
                  {is4Skills && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleAddQuestion('SPEAKING')}
                        disabled={Boolean(addBlockReason('SPEAKING'))}
                        title={addBlockReason('SPEAKING') || undefined}
                        className="disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold transition cursor-pointer shadow-xs"
                      >
                        <Mic className="w-3.5 h-3.5" />
                        <span>{isVi ? 'Thêm câu Nói' : 'Add Speaking'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAddQuestion('WRITING')}
                        disabled={Boolean(addBlockReason('WRITING'))}
                        title={addBlockReason('WRITING') || undefined}
                        className="disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition cursor-pointer shadow-xs"
                      >
                        <PenTool className="w-3.5 h-3.5" />
                        <span>{isVi ? 'Thêm câu Viết' : 'Add Writing'}</span>
                      </button>
                    </>
                  )}
                </div>
              }
            />
          ) : (
            <>
              {filteredQuestions.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-500 dark:text-slate-400 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
                  {isVi
                    ? 'Không tìm thấy câu hỏi phù hợp với từ khóa.'
                    : 'No questions match search filter.'}
                </div>
              ) : (
                filteredQuestions.map((q, filteredIdx) => {
                  const actualIdx = questions.findIndex(
                    (item) => item.id === q.id,
                  )
                  const qIndex = actualIdx !== -1 ? actualIdx : filteredIdx

                  return (
                    <div key={q.id || qIndex}>
                      <ExamQuestionCard
                        question={q}
                        index={qIndex}
                        isVi={isVi}
                        skillsMode={is4Skills ? '4SKILLS' : '2SKILLS'}
                        showContextSelector={false}
                        isUploadingAudio={uploadingQuestionAudioIdx === qIndex}
                        isUploadingImage={uploadingQuestionImageIdx === qIndex}
                        onUpdate={(updates) =>
                          handleUpdateQuestion(qIndex, updates)
                        }
                        onOptionChange={(optIdx, val) =>
                          handleOptionChange(qIndex, optIdx, val)
                        }
                        onDuplicate={() => handleDuplicateQuestion(qIndex)}
                        onDelete={() => handleDeleteQuestion(qIndex)}
                        onRequestUploadAudio={() => {
                          activeQuestionIdxRef.current = qIndex
                          questionAudioInputRef.current?.click()
                        }}
                        onRequestUploadImage={() => {
                          activeQuestionIdxRef.current = qIndex
                          questionImageInputRef.current?.click()
                        }}
                      />
                      <CourseQuestionContext
                        index={qIndex}
                        value={q.context_id}
                        grammar={q.grammar_knowledge_id}
                        isVi={isVi}
                        onChange={(value) =>
                          handleUpdateQuestion(qIndex, { context_id: value })
                        }
                        onGrammarChange={(value) =>
                          handleUpdateQuestion(qIndex, {
                            grammar_knowledge_id: value,
                          })
                        }
                      />
                    </div>
                  )
                })
              )}

              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => handleAddQuestion('LISTENING')}
                  disabled={Boolean(addBlockReason('LISTENING'))}
                  title={addBlockReason('LISTENING') || undefined}
                  className="disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl border-2 border-dashed border-indigo-300 dark:border-indigo-800 bg-indigo-50/50 hover:bg-indigo-100/70 dark:bg-indigo-950/20 text-indigo-700 dark:text-indigo-300 text-xs font-bold transition cursor-pointer"
                >
                  <Headphones className="w-3.5 h-3.5" />
                  <Plus className="w-3.5 h-3.5 -ml-0.5" />
                  <span>
                    {isVi
                      ? 'Thêm câu Nghe (Listening)'
                      : 'Add Listening Question'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleAddQuestion('READING')}
                  disabled={Boolean(addBlockReason('READING'))}
                  title={addBlockReason('READING') || undefined}
                  className="disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl border-2 border-dashed border-violet-300 dark:border-violet-800 bg-violet-50/50 hover:bg-violet-100/70 dark:bg-violet-950/20 text-violet-700 dark:text-violet-300 text-xs font-bold transition cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <Plus className="w-3.5 h-3.5 -ml-0.5" />
                  <span>
                    {isVi ? 'Thêm câu Đọc (Reading)' : 'Add Reading Question'}
                  </span>
                </button>

                {is4Skills && !isLessonMode && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleAddQuestion('SPEAKING')}
                      disabled={Boolean(addBlockReason('SPEAKING'))}
                      title={addBlockReason('SPEAKING') || undefined}
                      className="disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl border-2 border-dashed border-teal-300 dark:border-teal-800 bg-teal-50/50 hover:bg-teal-100/70 dark:bg-teal-950/20 text-teal-700 dark:text-teal-300 text-xs font-bold transition cursor-pointer"
                    >
                      <Mic className="w-3.5 h-3.5" />
                      <Plus className="w-3.5 h-3.5 -ml-0.5" />
                      <span>{isVi ? 'Thêm câu Nói' : 'Add Speaking'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleAddQuestion('WRITING')}
                      disabled={Boolean(addBlockReason('WRITING'))}
                      title={addBlockReason('WRITING') || undefined}
                      className="disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl border-2 border-dashed border-blue-300 dark:border-blue-800 bg-blue-50/50 hover:bg-blue-100/70 dark:bg-blue-950/20 text-blue-700 dark:text-blue-300 text-xs font-bold transition cursor-pointer"
                    >
                      <PenTool className="w-3.5 h-3.5" />
                      <Plus className="w-3.5 h-3.5 -ml-0.5" />
                      <span>{isVi ? 'Thêm câu Viết' : 'Add Writing'}</span>
                    </button>
                  </>
                )}
              </div>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          {testLimits && testKind ? (
            <CourseTestLimitBar kind={testKind} limits={testLimits} counts={skillCounts} isVi={isVi} variant="compact" />
          ) : (
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {questions.length}{' '}
              {isVi ? 'câu hỏi trong ngân hàng' : 'questions in bank'}
            </span>
          )}

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleRequestClose}
              disabled={isSaving}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
            >
              {isVi ? 'Hủy Bỏ' : 'Cancel'}
            </button>
            <button
              type="button"
              onClick={handleSaveQuestions}
              disabled={isSaving}
              className="flex items-center gap-2 px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-bold transition shadow-xs cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>
                {isSaving
                  ? isVi
                    ? 'Đang lưu...'
                    : 'Saving...'
                  : isVi
                  ? 'Áp Dụng Câu Hỏi'
                  : 'Apply Questions'}
              </span>
            </button>
          </div>
        </div>

        <input
          ref={globalAudioInputRef}
          type="file"
          accept="audio/*,.mp3,.wav,.m4a"
          onChange={handleUploadGlobalAudio}
          onClick={(e) => {
            ;(e.target as HTMLInputElement).value = ''
          }}
          className="hidden"
        />

        <input
          ref={questionAudioInputRef}
          type="file"
          accept="audio/*,.mp3,.wav,.m4a"
          onChange={handleUploadQuestionAudio}
          onClick={(e) => {
            ;(e.target as HTMLInputElement).value = ''
          }}
          className="hidden"
        />

        <input
          ref={questionImageInputRef}
          type="file"
          accept="image/*,.png,.jpg,.jpeg,.webp"
          onChange={handleUploadQuestionImage}
          onClick={(e) => {
            ;(e.target as HTMLInputElement).value = ''
          }}
          className="hidden"
        />
      </div>


    </div>
  )
}

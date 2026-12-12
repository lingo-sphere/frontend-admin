// Modal soan thao ngan hang cau hoi dung chung cho khoa hoc va de thi he thong.

import { useEffect, useRef, useState } from 'react'
import { Save, Plus, Headphones, BookOpen, Mic, PenTool } from 'lucide-react'
import { useExamQuestionEditor, type ExamQuestionItem } from '@/features/courses/hooks/use.exam.question.editor'
import { ExamQuestionCard } from '@/features/exams/components/exam.question.card'
import { CourseQuestionContext } from '@/features/courses/components/course.question.context'
import { ExamEditorHeader } from '@/features/courses/components/exam.editor.header'
import { ExamEditorGlobalAudio } from '@/features/courses/components/exam.editor.global.audio'
import { EmptyState } from '@/components/empty.state'
import { ConfirmModal } from '@/components/confirm.modal'
import type { ToeicExamItem } from '@/features/exams/services/exam.service'

export interface ExamQuestionStudioModalProps {
  isOpen: boolean
  onClose: () => void
  title: string
  subtitle?: string
  is4Skills?: boolean
  isLessonMode?: boolean
  isVi: boolean
  initialQuestions?: ExamQuestionItem[]
  initialGlobalAudioUrl?: string
  onSave: (
    questions: ExamQuestionItem[],
    globalAudioUrl: string
  ) => Promise<void> | void
}

export function ExamQuestionStudioModal({
  isOpen,
  onClose,
  title,
  subtitle,
  is4Skills = false,
  isLessonMode = false,
  isVi,
  initialQuestions = [],
  initialGlobalAudioUrl = '',
  onSave,
}: ExamQuestionStudioModalProps) {
  const syntheticExam: ToeicExamItem = {
    _id: 'studio_modal_temp',
    title,
    course_title: subtitle,
    type: 'DIAGNOSTIC_TEST',
    is_system_placement: false,
    skills_enabled: is4Skills ? 'ALL' : 'LR',
    duration_minutes: 60,
    passing_score: 70,
    is_published: false,
    questions: initialQuestions,
    audio_url: initialGlobalAudioUrl,
    total_questions: initialQuestions.length,
  }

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
  } = useExamQuestionEditor({
    isOpen,
    exam: null,
    is4Skills,
    isLessonMode,
    initialQuestions,
    initialGlobalAudioUrl,
    isVi,
    onSave,
    onClose,
  })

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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 dark:bg-black/60 backdrop-blur-xs p-2 sm:p-4 animate-in fade-in duration-150">
      <div className="flex flex-col w-full max-w-6xl max-h-[94vh] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150">
        <ExamEditorHeader
          exam={syntheticExam}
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

        {!isLessonMode && (
          <ExamEditorGlobalAudio
            globalAudioUrl={globalAudioUrl}
            isVi={isVi}
            onRemove={handleRemoveGlobalAudio}
          />
        )}

        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 bg-slate-50/50 dark:bg-slate-950/40 min-h-[350px]">
          {questions.length === 0 ? (
            <EmptyState
              icon={BookOpen}
              title={isVi ? 'Ngân hàng câu hỏi hiện đang trống' : 'Question bank is currently empty'}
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
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition cursor-pointer shadow-xs"
                  >
                    <Headphones className="w-3.5 h-3.5" />
                    <span>{isVi ? 'Thêm câu Nghe' : 'Add Listening'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddQuestion('READING')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold transition cursor-pointer shadow-xs"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>{isVi ? 'Thêm câu Đọc' : 'Add Reading'}</span>
                  </button>
                  {is4Skills && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleAddQuestion('SPEAKING')}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold transition cursor-pointer shadow-xs"
                      >
                        <Mic className="w-3.5 h-3.5" />
                        <span>{isVi ? 'Thêm câu Nói' : 'Add Speaking'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAddQuestion('WRITING')}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition cursor-pointer shadow-xs"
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
                  const actualIdx = questions.findIndex((item) => item.id === q.id)
                  const qIndex = actualIdx !== -1 ? actualIdx : filteredIdx

                  return (
                    <div key={q.id || qIndex}>
                    <ExamQuestionCard
                      question={q}
                      index={qIndex}
                      isVi={isVi}
                      skillsMode={is4Skills ? '4SKILLS' : '2SKILLS'}
                      isUploadingAudio={uploadingQuestionAudioIdx === qIndex}
                      isUploadingImage={uploadingQuestionImageIdx === qIndex}
                      onUpdate={(updates) => handleUpdateQuestion(qIndex, updates)}
                      onOptionChange={(optIdx, val) => handleOptionChange(qIndex, optIdx, val)}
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
                    <CourseQuestionContext index={qIndex} value={q.context_id} grammar={q.grammar_knowledge_id} isVi={isVi} onChange={(value) => handleUpdateQuestion(qIndex, { context_id: value })} onGrammarChange={(value) => handleUpdateQuestion(qIndex, { grammar_knowledge_id: value })} />
                    </div>
                  )
                })
              )}

              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => handleAddQuestion('LISTENING')}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl border-2 border-dashed border-indigo-300 dark:border-indigo-800 bg-indigo-50/50 hover:bg-indigo-100/70 dark:bg-indigo-950/20 text-indigo-700 dark:text-indigo-300 text-xs font-bold transition cursor-pointer"
                >
                  <Headphones className="w-3.5 h-3.5" />
                  <Plus className="w-3.5 h-3.5 -ml-0.5" />
                  <span>{isVi ? 'Thêm câu Nghe (Listening)' : 'Add Listening Question'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleAddQuestion('READING')}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl border-2 border-dashed border-violet-300 dark:border-violet-800 bg-violet-50/50 hover:bg-violet-100/70 dark:bg-violet-950/20 text-violet-700 dark:text-violet-300 text-xs font-bold transition cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <Plus className="w-3.5 h-3.5 -ml-0.5" />
                  <span>{isVi ? 'Thêm câu Đọc (Reading)' : 'Add Reading Question'}</span>
                </button>

                {is4Skills && !isLessonMode && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleAddQuestion('SPEAKING')}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl border-2 border-dashed border-teal-300 dark:border-teal-800 bg-teal-50/50 hover:bg-teal-100/70 dark:bg-teal-950/20 text-teal-700 dark:text-teal-300 text-xs font-bold transition cursor-pointer"
                    >
                      <Mic className="w-3.5 h-3.5" />
                      <Plus className="w-3.5 h-3.5 -ml-0.5" />
                      <span>{isVi ? 'Thêm câu Nói' : 'Add Speaking'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleAddQuestion('WRITING')}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl border-2 border-dashed border-blue-300 dark:border-blue-800 bg-blue-50/50 hover:bg-blue-100/70 dark:bg-blue-950/20 text-blue-700 dark:text-blue-300 text-xs font-bold transition cursor-pointer"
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

        <div className="flex items-center justify-between px-6 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            {questions.length} {isVi ? 'câu hỏi trong ngân hàng' : 'questions in bank'}
          </span>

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

      <ConfirmModal
        isOpen={showDiscardConfirm}
        onClose={() => setShowDiscardConfirm(false)}
        onConfirm={() => {
          setShowDiscardConfirm(false)
          handleSafeClose()
        }}
        variant="warning"
        icon="warning"
        title={isVi ? 'Cảnh báo dữ liệu chưa được lưu' : 'Unsaved Questions Warning'}
        message={
          isVi
            ? 'Bạn có chắc chắn muốn đóng cửa sổ? Dữ liệu câu hỏi đang biên soạn sẽ không được lưu và bị mất.'
            : 'Are you sure you want to close? All unsaved questions and media will be discarded.'
        }
        confirmText={isVi ? 'Đồng ý đóng & hủy' : 'Discard & Close'}
        cancelText={isVi ? 'Ở lại tiếp tục' : 'Stay'}
      />
    </div>
  )
}

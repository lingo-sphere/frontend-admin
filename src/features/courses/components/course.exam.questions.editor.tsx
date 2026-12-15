// Component biên soạn đề thi và ngân hàng câu hỏi tích hợp thanh tác vụ lưu biểu mẫu cố định.
import { useState, useMemo, useCallback } from 'react'
import type { ToeicExamItem } from '@/features/exams/services/exam.service'
import { storage, STORAGE_KEYS } from '@/lib/storage'
import { ExamEditorHeader } from '@/features/courses/components/exam.editor.header'
import { CourseTestLimitBar } from '@/features/courses/components/course.test.limit.bar'
import { getCourseTestKindFromExamId, getCourseTestLimits } from '@/features/courses/data/course.test.limits'
import { ExamEditorGlobalAudio } from '@/features/courses/components/exam.editor.global.audio'
import { ExamConfigForm } from '@/features/courses/components/exam.config.form'
import { CourseExamQuestionsList } from '@/features/courses/components/course.exam.questions.list'
import { StickyFormActionBar } from '@/components/sticky.form.action.bar'
import { ConfirmModal } from '@/components/confirm.modal'
import { useExamQuestionEditor } from '@/features/courses/hooks/use.exam.question.editor'
import { useCourseExamSave } from '@/features/courses/hooks/use.course.exam.save'
import { useAssessmentEditLock } from '@/hooks/use.assessment.edit.lock'
import { AssessmentEditLockBanner } from '@/components/assessment.edit.lock.banner'

export interface CourseExamQuestionsEditorProps {
  initialExam: ToeicExamItem
  isCreateMode: boolean
  existingExams: ToeicExamItem[]
  isVi: boolean
  onBack: () => void
  examContext?: 'TOEIC' | 'PLACEMENT' | 'COURSE'
}

export function CourseExamQuestionsEditor({
  initialExam,
  isCreateMode,
  existingExams,
  isVi,
  onBack,
  examContext,
}: CourseExamQuestionsEditorProps) {
  const [formTitle, setFormTitle] = useState<string>(initialExam.title || '')
  const [formPlacementSkills, setFormPlacementSkills] = useState<'2SKILLS' | '4SKILLS'>(
    (initialExam.placement_type as '2SKILLS' | '4SKILLS') ||
      (initialExam.skills_enabled === 'ALL' ? '4SKILLS' : '2SKILLS')
  )
  const is4Skills = formPlacementSkills === '4SKILLS'
  const courseTestKind = getCourseTestKindFromExamId(initialExam._id || initialExam.id)
  const courseTestLimits = useMemo(
    () => (courseTestKind ? getCourseTestLimits(courseTestKind, is4Skills) : null),
    [courseTestKind, is4Skills]
  )
  const [formDuration, setFormDuration] = useState<number>(initialExam.duration_minutes ?? 0)
  const [formPassingScore, setFormPassingScore] = useState<number>(initialExam.passing_score ?? 0)
  const [formDescription, setFormDescription] = useState<string>(initialExam.description || '')
  const [formIsPublished, setFormIsPublished] = useState<boolean>(initialExam.is_published ?? true)
  const [isConfigExpanded, setIsConfigExpanded] = useState<boolean>(() => {
    const savedCollapsed = storage.get<boolean>(STORAGE_KEYS.EXAM_CONFIG_COLLAPSED)
    if (savedCollapsed !== null && savedCollapsed !== undefined) {
      return !savedCollapsed
    }
    return isCreateMode
  })

  const handleSetConfigExpanded = useCallback((val: boolean | ((prev: boolean) => boolean)) => {
    setIsConfigExpanded((prev) => {
      const next = typeof val === 'function' ? val(prev) : val
      storage.set(STORAGE_KEYS.EXAM_CONFIG_COLLAPSED, !next)
      return next
    })
  }, [])

  const isPlacement = Boolean(
    examContext === 'PLACEMENT' ||
    initialExam.is_system_placement ||
    initialExam.type === 'DIAGNOSTIC_TEST'
  )
  const isToeic = Boolean(
    examContext === 'TOEIC' ||
    (!isPlacement && !initialExam.course_id && !initialExam.id?.startsWith('course_final_') && !initialExam.id?.startsWith('mod_challenge_'))
  )
  const isSystemPlacement = isPlacement

  const rawExamId = String(initialExam._id || initialExam.id || '')
  const isCourseFinalExam =
    rawExamId.startsWith('course_final_') ||
    (Boolean(initialExam.course_id) && !initialExam.module_id && initialExam.type === 'FULL_TEST')
  const isCourseModuleExam =
    rawExamId.startsWith('mod_challenge_') || Boolean(initialExam.module_id)
  const lockKind: 'EXAM' | 'COURSE_TEST' =
    isCourseFinalExam || isCourseModuleExam ? 'COURSE_TEST' : 'EXAM'
  const lockCourseId = initialExam.course_id || (rawExamId.startsWith('course_final_') ? rawExamId.replace('course_final_', '') : undefined)
  const lockScope = isCourseFinalExam
    ? 'final'
    : isCourseModuleExam
      ? `module:${initialExam.module_id || rawExamId.replace('mod_challenge_', '')}`
      : 'all'

  const editLock = useAssessmentEditLock({
    kind: lockKind,
    examId: lockKind === 'EXAM' ? rawExamId : undefined,
    courseId: lockKind === 'COURSE_TEST' ? lockCourseId : undefined,
    scope: lockScope,
    enabled: !isCreateMode && (lockKind === 'EXAM' ? Boolean(rawExamId && rawExamId !== 'new') : Boolean(lockCourseId)),
  })

  const currentEditingIds = useMemo(() => {
    return new Set([initialExam._id, initialExam.id, initialExam.code].filter(Boolean) as string[])
  }, [initialExam])

  const published2SkillsExam = useMemo(() => {
    if (!isSystemPlacement) return undefined
    return existingExams.find(
      (e) =>
        (e.is_system_placement || e.type === 'DIAGNOSTIC_TEST') &&
        (e.placement_type === '2SKILLS' || e.skills_enabled === 'LR') &&
        e.is_published &&
        (isCreateMode || (!currentEditingIds.has(e._id ?? '') && !currentEditingIds.has(e.id ?? '') && (!e.code || !currentEditingIds.has(e.code))))
    )
  }, [existingExams, currentEditingIds, isCreateMode, isSystemPlacement])

  const published4SkillsExam = useMemo(() => {
    if (!isSystemPlacement) return undefined
    return existingExams.find(
      (e) =>
        (e.is_system_placement || e.type === 'DIAGNOSTIC_TEST') &&
        (e.placement_type === '4SKILLS' || e.skills_enabled === 'ALL' || e.skills_enabled === 'FULL') &&
        e.is_published &&
        (isCreateMode || (!currentEditingIds.has(e._id ?? '') && !currentEditingIds.has(e.id ?? '') && (!e.code || !currentEditingIds.has(e.code))))
    )
  }, [existingExams, currentEditingIds, isCreateMode, isSystemPlacement])

  const currentActiveConflict = isSystemPlacement
    ? formPlacementSkills === '2SKILLS'
      ? published2SkillsExam
      : published4SkillsExam
    : undefined

  const activeExamConfig: ToeicExamItem = useMemo(() => {
    return {
      ...initialExam,
      title: formTitle,
      duration_minutes: formDuration,
      passing_score: formPassingScore,
      description: formDescription,
      is_published: formIsPublished,
      placement_type: formPlacementSkills,
      skills_enabled: formPlacementSkills === '4SKILLS' ? 'ALL' : 'LR',
    }
  }, [
    initialExam,
    formTitle,
    formDuration,
    formPassingScore,
    formDescription,
    formIsPublished,
    formPlacementSkills,
  ])

  const handleSkillsChange = (skills: '2SKILLS' | '4SKILLS') => {
    setFormPlacementSkills(skills)
    if (skills === '2SKILLS') {
      setFormDuration((prev) => (prev <= 0 || prev === 90 || prev === 140 ? 60 : prev))
      setFormPassingScore((prev) => (prev <= 0 || prev === 650 || prev === 70 ? 500 : prev))
      if (published2SkillsExam) setFormIsPublished(false)
    } else {
      setFormDuration((prev) => (prev <= 0 || prev === 60 || prev === 120 ? 140 : prev))
      setFormPassingScore((prev) => (prev <= 0 || prev === 500 ? 70 : prev))
      if (published4SkillsExam) setFormIsPublished(false)
    }
  }

  const {
    questions,
    globalAudioUrl,
    searchQuery,
    setSearchQuery,
    uploadingGlobalAudio,
    uploadingQuestionAudioIdx,
    uploadingQuestionImageIdx,
    globalAudioInputRef,
    questionAudioInputRef,
    questionImageInputRef,
    activeQuestionIdxRef,
    filteredQuestions,
    handleAddQuestion,
    handleRemoveGlobalAudio,
    handleDuplicateQuestion,
    handleDeleteQuestion,
    handleUpdateQuestion,
    handleOptionChange,
    handleUploadQuestionAudio,
    handleUploadQuestionImage,
    cleanupSessionMedia,
    sessionUploadedUrlsRef,
    isDirty,
    skillCounts,
    initialSkillCounts,
  } = useExamQuestionEditor({
    isOpen: true,
    exam: initialExam,
    is4Skills,
    testLimits: courseTestLimits,
    isVi,
    onExamUpdated: () => {},
    onClose: () => handleRequestCancel(),
  })

  const {
    isSavingAll,
    isCanceling,
    showDiscardConfirm,
    setShowDiscardConfirm,
    handleSaveUnifiedExam,
    handleCancelExam,
    handleRequestCancel,
  } = useCourseExamSave({
    initialExam,
    isCreateMode,
    isVi,
    isSystemPlacement,
    formTitle,
    formPlacementSkills,
    formDuration,
    formPassingScore,
    formDescription,
    formIsPublished,
    currentActiveConflict,
    questions,
    globalAudioUrl,
    sessionUploadedUrlsRef,
    cleanupSessionMedia,
    isDirty,
    testLimits: courseTestLimits,
    skillCounts,
    initialSkillCounts,
    setIsConfigExpanded: handleSetConfigExpanded,
    onBack,
  })

  return (
    <>
      <div className="flex-1 flex flex-col justify-between space-y-5">
        <input
          ref={globalAudioInputRef}
          type="file"
          accept="audio/*"
          className="hidden"
          onChange={handleUploadQuestionAudio}
        />
        <input
          ref={questionAudioInputRef}
          type="file"
          accept="audio/*"
          className="hidden"
          onChange={handleUploadQuestionAudio}
        />
        <input
          ref={questionImageInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleUploadQuestionImage}
        />

        <AssessmentEditLockBanner
          isVi={isVi}
          isChecking={editLock.isChecking}
          hasLock={editLock.hasLock}
          isLockedOut={editLock.isLockedOut}
          blockMessage={editLock.blockMessage}
          onRecheck={() => void editLock.recheck()}
        />

        <div className={editLock.isLockedOut ? 'space-y-5 pointer-events-none opacity-60 select-none' : 'space-y-5'}>
          <ExamConfigForm
            initialExam={initialExam}
            isCreateMode={isCreateMode}
            isVi={isVi}
            formTitle={formTitle}
            setFormTitle={setFormTitle}
            formPlacementSkills={formPlacementSkills}
            handleSkillsChange={handleSkillsChange}
            formDuration={formDuration}
            setFormDuration={setFormDuration}
            formPassingScore={formPassingScore}
            setFormPassingScore={setFormPassingScore}
            formDescription={formDescription}
            setFormDescription={setFormDescription}
            formIsPublished={formIsPublished}
            setFormIsPublished={setFormIsPublished}
            isConfigExpanded={isConfigExpanded}
            setIsConfigExpanded={handleSetConfigExpanded}
            currentActiveConflict={currentActiveConflict}
            isSystemPlacement={isSystemPlacement}
            isToeic={isToeic}
            onCancelExam={handleRequestCancel}
            isCanceling={isCanceling}
          />

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-clip">
            <ExamEditorHeader
              exam={activeExamConfig}
              isVi={isVi}
              is4Skills={is4Skills}
              isSystemPlacement={isSystemPlacement}
              isToeic={isToeic}
              questionsCount={questions.length}
              searchQuery={searchQuery}
              uploadingGlobalAudio={uploadingGlobalAudio}
              globalAudioUrl={globalAudioUrl}
              onClose={handleRequestCancel}
              onSearchChange={setSearchQuery}
              onOpenGlobalAudioPicker={() => globalAudioInputRef.current?.click()}
              onAddQuestion={handleAddQuestion}
            />

            <ExamEditorGlobalAudio
              globalAudioUrl={globalAudioUrl}
              isVi={isVi}
              onRemove={handleRemoveGlobalAudio}
            />

            {courseTestKind && courseTestLimits && (
              <div className="sticky top-[68px] z-20 px-4 sm:px-6 py-3 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm">
                <CourseTestLimitBar kind={courseTestKind} limits={courseTestLimits} counts={skillCounts} isVi={isVi} is4Skills={is4Skills} />
              </div>
            )}

            <CourseExamQuestionsList
              enableCourseClassification={!isSystemPlacement && !isToeic}
              questions={questions}
              filteredQuestions={filteredQuestions}
              isVi={isVi}
              is4Skills={is4Skills}
              formPlacementSkills={formPlacementSkills}
              uploadingQuestionAudioIdx={uploadingQuestionAudioIdx}
              uploadingQuestionImageIdx={uploadingQuestionImageIdx}
              onAddQuestion={handleAddQuestion}
              onUpdateQuestion={handleUpdateQuestion}
              onOptionChange={handleOptionChange}
              onDuplicateQuestion={handleDuplicateQuestion}
              onDeleteQuestion={handleDeleteQuestion}
              onRequestUploadAudio={(idx) => {
                activeQuestionIdxRef.current = idx
                questionAudioInputRef.current?.click()
              }}
              onRequestUploadImage={(idx) => {
                activeQuestionIdxRef.current = idx
                questionImageInputRef.current?.click()
              }}
            />
          </div>
        </div>

        <StickyFormActionBar
          title={formTitle.trim() || (isCreateMode ? (isVi ? 'Bài thi đánh giá mới' : 'New Placement Exam') : (isVi ? 'Bài thi' : 'Exam'))}
          statusText={isVi ? (isCreateMode ? 'Đang tạo bài thi:' : 'Đang chỉnh sửa:') : (isCreateMode ? 'Creating exam:' : 'Editing:')}
          badgeText={`${questions.length} ${isVi ? 'câu hỏi' : 'questions'} · ${formDuration} ${isVi ? 'phút' : 'min'}`}
          cancelText={isVi ? 'Hủy Bỏ' : 'Cancel'}
          saveText={
            isCreateMode
              ? isVi
                ? 'Tạo Bài Thi & Lưu Câu Hỏi'
                : 'Create Exam & Save Questions'
              : isVi
              ? 'Lưu Bài Thi & Ngân Hàng Câu Hỏi'
              : 'Save Exam & Question Bank'
          }
          savingText={isVi ? 'Đang lưu bài thi...' : 'Saving...'}
          isSubmitting={isSavingAll}
          disabled={editLock.isLockedOut}
          onCancel={() => {
            void editLock.releaseNow()
            handleRequestCancel()
          }}
          onSave={async () => {
            if (editLock.isLockedOut) return
            await handleSaveUnifiedExam()
          }}
          saveButtonType="button"
        />
      </div>

      <ConfirmModal
        isOpen={showDiscardConfirm}
        onClose={() => setShowDiscardConfirm(false)}
        onConfirm={() => {
          setShowDiscardConfirm(false)
          handleCancelExam()
        }}
        variant="warning"
        icon="warning"
        title={isVi ? 'Cảnh báo dữ liệu chưa được lưu' : 'Unsaved Changes Warning'}
        message={
          isVi
            ? 'Bạn có chắc chắn muốn thoát? Toàn bộ dữ liệu bài thi và câu hỏi đang biên soạn sẽ không được lưu và bị mất hoàn toàn.'
            : 'Are you sure you want to leave? All unsaved exam questions and data will be permanently lost.'
        }
        confirmText={isVi ? 'Đồng ý thoát & hủy' : 'Discard & Leave'}
        cancelText={isVi ? 'Ở lại tiếp tục' : 'Stay'}
      />
    </>
  )
}

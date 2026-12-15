// Trang quản trị tạo mới và chỉnh sửa khóa học.

import { useTranslation } from 'react-i18next'
import { CourseBasicInfoTab } from '@/features/courses/components/course.basic.info.tab'
import { CourseCurriculumManager } from '@/features/courses/components/course.curriculum.manager'
import { VideoPreviewModal } from '@/components/video.preview.modal'
import { useCourseForm } from '@/features/courses/hooks/use.course.form'
import { CourseFormHeader } from '@/features/courses/components/course.form.header'
import { StickyFormActionBar } from '@/components/sticky.form.action.bar'
import { useAssessmentEditLock } from '@/hooks/use.assessment.edit.lock'
import { AssessmentEditLockBanner } from '@/components/assessment.edit.lock.banner'

interface CourseFormPageProps {
  editCourseId?: string
}

export function CourseFormPage({ editCourseId }: CourseFormPageProps) {
  const { i18n } = useTranslation()
  const isVi = i18n.language === 'vi'

  const {
    formData,
    setFormData,
    isEditMode,
    isLoading,
    isSubmitting,
    submitStatusText,
    videoPreviewUrl,
    setVideoPreviewUrl,
    handleSubmit,
    totalLessons,
    totalDuration,
    courseFolder,
    setActiveNavItem,
  } = useCourseForm(editCourseId, isVi)

  const editLock = useAssessmentEditLock({
    kind: 'COURSE_TEST',
    courseId: editCourseId,
    scope: 'all',
    enabled: Boolean(isEditMode && editCourseId),
  })

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
      </div>
    )
  }

  return (
    <div className="flex-1 flex flex-col justify-between space-y-6 w-full">
      <CourseFormHeader
        isEditMode={isEditMode}
        isVi={isVi}
        modulesCount={formData.modules.length}
        totalLessons={totalLessons}
        totalDuration={totalDuration}
        onBack={() => setActiveNavItem('courses')}
      />

      <AssessmentEditLockBanner
        isVi={isVi}
        isChecking={editLock.isChecking}
        hasLock={editLock.hasLock}
        isLockedOut={editLock.isLockedOut}
        blockMessage={editLock.blockMessage}
        onRecheck={() => void editLock.recheck()}
      />

      <form
        onSubmit={(e) => {
          if (editLock.isLockedOut) {
            e.preventDefault()
            return
          }
          void handleSubmit(e)
        }}
        className="flex-1 flex flex-col justify-between space-y-6"
      >
        <div className={editLock.isLockedOut ? 'space-y-6 pointer-events-none opacity-60 select-none' : 'space-y-6'}>
          <CourseBasicInfoTab
            formData={formData}
            onChange={(updated) => setFormData((prev) => ({ ...prev, ...updated }))}
            isVi={isVi}
            courseFolder={courseFolder}
          />

          <CourseCurriculumManager
            modules={formData.modules}
            onChange={(modules) => setFormData((prev) => ({ ...prev, modules }))}
            onPreviewVideo={(url) => setVideoPreviewUrl(url)}
            isVi={isVi}
            is4Skills={formData.category === 'TOEIC_4_SKILLS'}
            courseFolder={courseFolder}
          />
        </div>

        <StickyFormActionBar
          title={formData.title || (isEditMode ? (isVi ? 'Khóa học' : 'Course') : (isVi ? 'Khóa học mới' : 'New course'))}
          statusText={isVi ? (isEditMode ? 'Đang chỉnh sửa:' : 'Đang tạo mới:') : (isEditMode ? 'Editing:' : 'Creating:')}
          badgeText={`${formData.modules.length} ${isVi ? 'chương' : 'chapters'} · ${totalLessons} ${isVi ? 'bài học' : 'lessons'}`}
          cancelText={isVi ? 'Hủy Bỏ' : 'Cancel'}
          saveText={
            isSubmitting
              ? submitStatusText || (isVi ? 'Đang lưu...' : 'Saving...')
              : isVi
              ? 'Lưu Khóa Học'
              : 'Save Course'
          }
          savingText={submitStatusText || (isVi ? 'Đang lưu...' : 'Saving...')}
          isSubmitting={isSubmitting}
          disabled={editLock.isLockedOut}
          onCancel={() => {
            void editLock.releaseNow()
            setActiveNavItem('courses')
          }}
        />
      </form>

      {videoPreviewUrl && (
        <VideoPreviewModal
          isOpen={!!videoPreviewUrl}
          onClose={() => setVideoPreviewUrl(null)}
          videoUrl={videoPreviewUrl}
          isVi={isVi}
        />
      )}
    </div>
  )
}


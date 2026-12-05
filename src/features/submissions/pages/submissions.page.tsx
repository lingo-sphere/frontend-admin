// Trang quản lý chấm điểm và phúc khảo bài kiểm tra khóa học.

import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router-dom'
import { CourseTestSessionsTab } from '@/features/submissions/components/course.test.sessions.tab'
import { useCourseLearnersData } from '@/features/courses/hooks/use.course.learners.data'

export function SubmissionsPage() {
  const { i18n } = useTranslation()
  const isVi = i18n.language === 'vi'
  const [searchParams, setSearchParams] = useSearchParams()

  const {
    courses,
    selectedCourseId,
    isLoadingCourses,
    coursesError,
  } = useCourseLearnersData({
    loadProgress: false,
    loadSubmissions: false,
    courseId: searchParams.get('courseId') || 'ALL',
  })

  const selectCourse = (courseId: string) => {
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous)
      if (courseId === 'ALL') next.delete('courseId')
      else next.set('courseId', courseId)
      return next
    })
  }

  return (
    <CourseTestSessionsTab
      key={selectedCourseId}
      title={isVi ? 'Chấm điểm & Phúc khảo — Bài kiểm tra khóa học' : 'Submission Grading & Review'}
      subtitle={
        isVi
          ? 'Xem các lượt kiểm tra khóa học, đối chiếu điểm hệ thống và xử lý chấm bài cho challenge, kiểm tra chương và kết khóa.'
          : 'Inspect course test attempts, answers and results for challenge tests, chapter reviews and final exams.'
      }
      courses={courses}
      selectedCourseId={selectedCourseId}
      onSelectCourseId={selectCourse}
      isLoadingCourses={isLoadingCourses}
      coursesError={coursesError}
    />
  )
}

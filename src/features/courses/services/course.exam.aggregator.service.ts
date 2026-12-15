// Dịch vụ tổng hợp dữ liệu bài kiểm tra khóa học, thống kê lượt thi và điểm trung bình theo cơ chế truy vấn gom lô song song.

import { examAdminService, type ToeicExamItem } from '@/features/exams/services/exam.service'
import { courseService, type CourseModule } from '@/features/courses/services/course.service'
import { progressService, type CourseExamStatsSummary } from '@/features/progress/services/progress.service'
import type { CourseSelectItem } from '@/features/courses/components/course.exam.header.actions'
import type { Course } from '@/features/courses/schemas/course.schema'
import { tUi } from '@/i18n/ui.text'

interface FetchAggregatedParams {
  isTeacher: boolean
  currentUserId: string
}

interface AggregatedCourseExamsResult {
  allowedCourses: CourseSelectItem[]
  exams: ToeicExamItem[]
}

function toCourseSelectItems(list: Course[]): CourseSelectItem[] {
  return list.map((c) => ({
    id: c._id,
    title: c.title,
    author_id: c.author_id ?? undefined,
    students_count: c.students_count || 0,
  }))
}

class CourseExamAggregatorService {
  private async fetchAllowedCourses(
    isTeacher: boolean,
    currentUserId: string,
  ): Promise<{ rawCourses: Course[]; allowedCourses: CourseSelectItem[] }> {
    if (isTeacher) {
      try {
        const teacherRes = await courseService.getTeacherCourses()
        if (Array.isArray(teacherRes) && teacherRes.length > 0) {
          return {
            rawCourses: teacherRes,
            allowedCourses: toCourseSelectItems(teacherRes),
          }
        }
      } catch {
        void 0
      }

      const allRes = await courseService.getAllCourses({ pageSize: 100 })
      const rawCourses = allRes.result || []
      const myCourses = rawCourses.filter((c) => c.author_id === currentUserId)
      const targetList = myCourses.length > 0 ? myCourses : rawCourses
      return {
        rawCourses: targetList,
        allowedCourses: toCourseSelectItems(targetList),
      }
    }

    const allRes = await courseService.getAllCourses({ pageSize: 100 })
    const rawCourses = allRes.result || []
    return {
      rawCourses,
      allowedCourses: toCourseSelectItems(rawCourses),
    }
  }

  async fetchAggregatedCourseExams({
    isTeacher,
    currentUserId,
  }: FetchAggregatedParams): Promise<AggregatedCourseExamsResult> {
    const [{ rawCourses, allowedCourses }, apiExams] = await Promise.all([
      this.fetchAllowedCourses(isTeacher, currentUserId),
      examAdminService.getExams({ isSystemPlacement: false }).catch(() => [] as ToeicExamItem[]),
    ])

    const courseIds = allowedCourses.map((c) => c.id).filter(Boolean)
    const [allModules, examStatsMap, activeLocksRes] = await Promise.all([
      courseService.getModulesBatch(courseIds).catch(() => [] as CourseModule[]),
      progressService.getCoursesExamStats(courseIds).catch(() => ({} as Record<string, CourseExamStatsSummary>)),
      courseService.getBatchCourseTestLockStatus(courseIds).catch(() => ({ by_course: {} })),
    ])
    const activeByCourse: Record<
      string,
      { total_active: number; final_active: number; modules: Record<string, number> }
    > = activeLocksRes?.by_course || {}

    const rawCourseMap = new Map<string, Course>(rawCourses.map((rc) => [rc._id, rc]))
    const modulesByCourse = new Map<string, CourseModule[]>()
    for (const mod of allModules) {
      const cid = mod.course_id
      if (!cid) continue
      const existing = modulesByCourse.get(cid)
      if (existing) {
        existing.push(mod)
      } else {
        modulesByCourse.set(cid, [mod])
      }
    }

    const courseExamsList: ToeicExamItem[] = []

    for (const c of allowedCourses) {
      const rawCourse = rawCourseMap.get(c.id)
      const courseStats = examStatsMap[c.id]

      if (
        rawCourse?.final_test_questions &&
        Array.isArray(rawCourse.final_test_questions) &&
        rawCourse.final_test_questions.length > 0
      ) {
        courseExamsList.push({
          id: rawCourse.final_test_exam_id || `course_final_${c.id}`,
          _id: rawCourse.final_test_exam_id || `course_final_${c.id}`,
          title: `Bài Thi Tốt Nghiệp: ${c.title}`,
          course_id: c.id,
          course_title: c.title,
          type: 'FULL_TEST',
          skills_enabled: rawCourse.category === 'TOEIC_4_SKILLS' ? 'ALL' : 'LR',
          total_questions: rawCourse.final_test_questions.length,
          duration_minutes: typeof rawCourse.assessment_config?.duration_minutes === 'number' ? rawCourse.assessment_config.duration_minutes : rawCourse.final_test_duration_minutes ?? 60,
          passing_score: rawCourse.final_test_passing_score || 70,
          is_published: rawCourse.is_published ?? true,
          total_attempts: courseStats?.final_test_attempts ?? 0,
          avg_score: courseStats?.final_test_avg_score ?? 0,
          active_learner_count: activeByCourse[c.id]?.final_active ?? 0,
          questions: rawCourse.final_test_questions,
          audio_url: rawCourse.final_test_audio_url || '',
          author_id: c.author_id,
        })
      }

      const modulesList = modulesByCourse.get(c.id) || []
      const moduleStatsList = courseStats?.modules || []

      for (const mod of modulesList) {
        const qList =
          mod.challenge_questions && Array.isArray(mod.challenge_questions) && mod.challenge_questions.length > 0
            ? mod.challenge_questions
            : []

        if (qList.length > 0) {
          const targetModId = mod._id
          const matchedModStats = moduleStatsList.find(
            (ms) =>
              ms.module_id === targetModId ||
              (typeof ms.order_index === 'number' && ms.order_index === mod.order_index)
          )

          courseExamsList.push({
            id: mod.challenge_test_exam_id || `mod_challenge_${targetModId}`,
            _id: mod.challenge_test_exam_id || `mod_challenge_${targetModId}`,
            title: `Challenge Test: ${mod.title}`,
            course_id: c.id,
            course_title: c.title,
            module_id: targetModId,
            module_title: mod.title,
            type: 'CHALLENGE_TEST',
            skills_enabled: rawCourse?.category === 'TOEIC_4_SKILLS' ? 'ALL' : 'LR',
            total_questions: qList.length,
            duration_minutes: typeof mod.assessment_config?.duration_minutes === 'number' ? mod.assessment_config.duration_minutes : mod.challenge_duration_minutes ?? 15,
            passing_score: mod.challenge_passing_score || 80,
            is_published: true,
            total_attempts: matchedModStats?.challenge_attempts ?? 0,
            avg_score: matchedModStats?.challenge_avg_score ?? 0,
            active_learner_count: activeByCourse[c.id]?.modules?.[targetModId] ?? 0,
            questions: qList,
            audio_url: mod.challenge_audio_url || mod.audio_url || '',
            author_id: c.author_id,
          })
        }
      }
    }

    const seenIds = new Set<string>()
    const combined: ToeicExamItem[] = []
    const allowedCourseMap = new Map<string, CourseSelectItem>(allowedCourses.map((c) => [c.id, c]))

    apiExams.forEach((e) => {
      const eid = e._id
      if (eid && !seenIds.has(eid)) {
        const rawExam = e as Record<string, unknown>
        const resolvedType =
          (rawExam.exam_type as string) ||
          e.type ||
          (e.is_system_placement ? 'DIAGNOSTIC_TEST' : 'FULL_TEST')

        const isSystemPlacement = Boolean(
          e.is_system_placement ||
          rawExam.is_system_placement ||
          resolvedType === 'DIAGNOSTIC_TEST'
        )

        if (isSystemPlacement || !e.course_id) {
          return
        }

        const matched = allowedCourseMap.get(e.course_id)

        if (isTeacher && !matched) {
          return
        }

        seenIds.add(eid)
        const courseTitle = matched?.title || e.course_title || tUi('Khóa học')

        const qCount =
          Array.isArray(e.questions) && e.questions.length > 0
            ? e.questions.length
            : (e.total_questions || (resolvedType === 'FULL_TEST' ? 200 : 30))

        const duration =
          e.duration_minutes ||
          (typeof rawExam.listening_duration_minutes === 'number' &&
          typeof rawExam.reading_duration_minutes === 'number'
            ? rawExam.listening_duration_minutes + rawExam.reading_duration_minutes
            : resolvedType === 'FULL_TEST'
            ? 120
            : 45)

        combined.push({
          ...e,
          id: eid,
          _id: eid,
          type: resolvedType,
          course_title: courseTitle,
          total_questions: qCount,
          duration_minutes: duration,
          total_attempts: typeof e.total_attempts === 'number' ? e.total_attempts : 0,
          avg_score: typeof e.avg_score === 'number' ? e.avg_score : 0,
        })
      }
    })

    courseExamsList.forEach((e) => {
      const eid = e._id
      if (eid && !seenIds.has(eid)) {
        seenIds.add(eid)
        combined.push(e)
      }
    })

    return {
      allowedCourses,
      exams: combined,
    }
  }
}

export const courseExamAggregatorService = new CourseExamAggregatorService()

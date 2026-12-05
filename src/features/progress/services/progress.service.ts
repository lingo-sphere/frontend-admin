// Service xử lý các yêu cầu API tiến độ học tập, bài kiểm tra khóa học và thống kê cho giáo viên và quản trị viên.
import type { TeacherGrading } from '@/features/submissions/helpers/teacher.grading'

import { api } from '@/services/api.client'
import { API_CONFIG } from '@/config/api.config'
import {
  type StudentModuleProgress,
  type StudentProgressItem,
  type CourseStudentsProgressResponse,
  type SkillSubmissionItem,
  type BetterStackMonitoringData,
  type PostHogAnalyticsData,
  type LearnerStudySchedule,
  type LearnerLockState,
  CourseStudentsProgressResponseSchema,
  SkillSubmissionListSchema,
  SkillSubmissionItemSchema,
  BetterStackMonitoringDataSchema,
  PostHogAnalyticsDataSchema,
  CourseTestSessionSchema,
  CourseTestSessionListSchema,
  type CourseTestSession,
} from '@/features/progress/schemas/progress.schema'

export type {
  CourseTestSession,
  StudentModuleProgress,
  StudentProgressItem,
  CourseStudentsProgressResponse,
  SkillSubmissionItem,
  BetterStackMonitoringData,
  PostHogAnalyticsData,
  LearnerStudySchedule,
  LearnerLockState,
}

export interface CourseModuleExamStat {
  module_id: string
  order_index?: number
  challenge_attempts: number
  challenge_avg_score: number
}

export interface CourseExamStatsSummary {
  course_id: string
  final_test_attempts: number
  final_test_avg_score: number
  modules: CourseModuleExamStat[]
}

export const progressService = {
  async getCoursesExamStats(courseIds: string[]): Promise<Record<string, CourseExamStatsSummary>> {
    const cleanIds = Array.from(new Set(courseIds.map((id) => id.trim()).filter(Boolean)))
    if (cleanIds.length === 0) return {}
    return api.get<Record<string, CourseExamStatsSummary>>(
      API_CONFIG.ENDPOINTS.PROGRESS.COURSES_EXAM_STATS,
      { courseIds: cleanIds.join(',') }
    )
  },

  gradingQueue(courseId: string): Promise<SkillSubmissionItem[]> {
    return api.get(`/progress/teacher/courses/${encodeURIComponent(courseId)}/grading-queue`, undefined, SkillSubmissionListSchema)
  },
  claimSubmission(id: string, release = false, expectedRevision?: number): Promise<SkillSubmissionItem> {
    return api.post(`/progress/teacher/submissions/${encodeURIComponent(id)}/claim`, { release, expected_revision: expectedRevision }, SkillSubmissionItemSchema)
  },
  getCourseTestSessions(courseId: string): Promise<CourseTestSession[]> {
    return api.get(`/progress/teacher/courses/${courseId}/test-sessions`, undefined, CourseTestSessionListSchema)
  },

  getCourseTestSession(courseId: string, sessionId: string): Promise<CourseTestSession> {
    return api.get(`/progress/teacher/courses/${courseId}/test-sessions/${sessionId}`, undefined, CourseTestSessionSchema)
  },

  reviewCourseTestSession(
    courseId: string,
    sessionId: string,
    payload: {
      score?: number
      teacher_feedback?: string
      question_reviews?: Array<{
        question_index: number
        is_correct?: boolean
        score?: number
        feedback?: string
      }>
    }
  ): Promise<CourseTestSession> {
    return api.post<CourseTestSession>(
      `/progress/teacher/courses/${encodeURIComponent(courseId)}/test-sessions/${encodeURIComponent(sessionId)}/review`,
      payload,
      CourseTestSessionSchema
    )
  },
  async getCourseStudentsProgress(courseId: string): Promise<CourseStudentsProgressResponse> {
    return api.get<CourseStudentsProgressResponse>(
      API_CONFIG.ENDPOINTS.PROGRESS.STUDENTS(courseId),
      undefined,
      CourseStudentsProgressResponseSchema
    )
  },

  async getGrowthChart(courseId: string): Promise<unknown> {
    return api.get(API_CONFIG.ENDPOINTS.PROGRESS.GROWTH_CHART(courseId))
  },

  async getMyProgress(): Promise<unknown[]> {
    return api.get<unknown[]>(API_CONFIG.ENDPOINTS.PROGRESS.MY_COURSES)
  },

  async getStudentCourseProgressDetail(courseId: string, userId: string): Promise<{
    course_progress: {
      user_id: string
      course_id: string
      progress_percentage: number
      completed_lessons_count: number
      total_lessons_count: number
      completed_modules_count: number
      total_modules_count: number
      baseline_score?: number
      baseline_source?: string
      final_test_score?: number
      measurement_summary?: { internal_delta: number | null; comparable: boolean; baseline_internal: number | null; latest_internal: number | null }
      total_score_growth?: number | null
      status?: string
    } | null
    modules_progress: StudentModuleProgress[]
    completed_lesson_ids: string[]
  }> {
    return api.get(`/progress/teacher/courses/${courseId}/students/${userId}/detail`)
  },

  async getCourseSubmissions(courseId: string, moduleId?: string, userId?: string): Promise<SkillSubmissionItem[]> {
    const params = new URLSearchParams()
    if (moduleId) params.append('moduleId', moduleId)
    if (userId) params.append('userId', userId)
    const qs = params.toString() ? `?${params.toString()}` : ''
    return api.get<SkillSubmissionItem[]>(
      `/progress/teacher/courses/${courseId}/submissions${qs}`,
      undefined,
      SkillSubmissionListSchema
    )
  },

  async reviewSubmission(
    submissionId: string,
    data: { teacher_score: number; teacher_feedback?: string; expected_revision: number; teacher_grading?: TeacherGrading; decision?: 'KEEP_AI' | 'ADJUST' }
  ): Promise<SkillSubmissionItem> {
    return api.post<SkillSubmissionItem>(
      `/progress/teacher/submissions/${submissionId}/review`,
      data,
      SkillSubmissionItemSchema
    )
  },

  async getBetterStackMonitoring(params?: {
    page?: number
    limit?: number
    search?: string
    level?: string
  }): Promise<BetterStackMonitoringData> {
    const query = new URLSearchParams()
    if (params?.page) query.set('page', String(params.page))
    if (params?.limit) query.set('limit', String(params.limit))
    if (params?.search) query.set('search', params.search)
    if (params?.level) query.set('level', params.level)
    const qs = query.toString()
    const endpoint = qs
      ? `${API_CONFIG.ENDPOINTS.PROGRESS.MONITORING_BETTERSTACK}?${qs}`
      : API_CONFIG.ENDPOINTS.PROGRESS.MONITORING_BETTERSTACK
    return api.get<BetterStackMonitoringData>(endpoint, undefined, BetterStackMonitoringDataSchema)
  },

  async getPostHogAnalytics(params?: {
    page?: number
    limit?: number
    search?: string
  }): Promise<PostHogAnalyticsData> {
    const query = new URLSearchParams()
    if (params?.page) query.set('page', String(params.page))
    if (params?.limit) query.set('limit', String(params.limit))
    if (params?.search) query.set('search', params.search)
    const qs = query.toString()
    const endpoint = qs
      ? `${API_CONFIG.ENDPOINTS.PROGRESS.ANALYTICS_POSTHOG}?${qs}`
      : API_CONFIG.ENDPOINTS.PROGRESS.ANALYTICS_POSTHOG
    return api.get<PostHogAnalyticsData>(endpoint, undefined, PostHogAnalyticsDataSchema)
  },

  async manualUnlockChapter(courseId: string, userId: string): Promise<{ message: string; lock_state: LearnerLockState }> {
    return api.post(API_CONFIG.ENDPOINTS.PROGRESS.MANUAL_UNLOCK(courseId, userId), {})
  },
}

// Service xử lý các yêu cầu API quản lý khóa học và chương trình học cho quản trị viên.

import { api } from '@/services/api.client'
import { API_CONFIG } from '@/config/api.config'
import type { PaginatedResult } from '@/types/api.types'
import {
  type Course,
  type CourseModule,
  type Lesson,
  CourseSchema,
  CourseListSchema,
  PaginatedCoursesSchema,
  CourseModuleSchema,
  LessonSchema,
} from '@/features/courses/schemas/course.schema'
import { z } from 'zod'

export type { Course, CourseModule, Lesson }

export interface CourseFilterParams {
  category?: string
  targetScore?: number
  approvalStatus?: string
  search?: string
}

export const courseService = {

  async getAllCourses(params?: CourseFilterParams & { current?: number; pageSize?: number; limit?: number; page?: number }): Promise<PaginatedResult<Course>> {
    return api.get<PaginatedResult<Course>>(
      API_CONFIG.ENDPOINTS.COURSES.LIST,
      params as Record<string, unknown>,
      PaginatedCoursesSchema as unknown as z.ZodType<PaginatedResult<Course>>
    )
  },

  async getTeacherCourses(): Promise<Course[]> {
    return api.get<Course[]>(API_CONFIG.ENDPOINTS.COURSES.TEACHER_COURSES, undefined, CourseListSchema)
  },

  async getCourseById(id: string): Promise<Course> {
    return api.get<Course>(`${API_CONFIG.ENDPOINTS.COURSES.BY_ID(id)}?sanitize=false`, undefined, CourseSchema)
  },

  async getCourseCurriculum(id: string): Promise<Course> {
    return api.get<Course>(`${API_CONFIG.ENDPOINTS.COURSES.CURRICULUM(id)}?sanitize=false`, undefined, CourseSchema)
  },

  async createCourse(payload: Partial<Course>): Promise<Course> {
    return api.post<Course>(API_CONFIG.ENDPOINTS.COURSES.LIST, payload, CourseSchema)
  },

  async updateCourse(id: string, payload: Partial<Course>): Promise<Course> {
    return api.put<Course>(API_CONFIG.ENDPOINTS.COURSES.BY_ID(id), payload, CourseSchema)
  },

  async deleteCourse(id: string): Promise<{ message: string }> {
    return api.delete<{ message: string }>(API_CONFIG.ENDPOINTS.COURSES.BY_ID(id))
  },

  async updateApprovalStatus(id: string, approvalStatus: string, rejectionReason?: string): Promise<{ message: string; course: Course }> {
    return api.patch<{ message: string; course: Course }>(API_CONFIG.ENDPOINTS.COURSES.APPROVAL_STATUS(id), {
      approval_status: approvalStatus,
      rejection_reason: rejectionReason,
    })
  },

  async getModules(courseId: string): Promise<CourseModule[]> {
    return api.get<CourseModule[]>(
      API_CONFIG.ENDPOINTS.COURSES.MODULES(courseId),
      undefined,
      z.array(CourseModuleSchema)
    )
  },

  async getModulesBatch(courseIds: string[]): Promise<CourseModule[]> {
    const cleanIds = Array.from(new Set(courseIds.map((id) => id.trim()).filter(Boolean)))
    if (cleanIds.length === 0) return []
    return api.get<CourseModule[]>(
      API_CONFIG.ENDPOINTS.COURSES.MODULES_BATCH,
      { courseIds: cleanIds.join(',') },
      z.array(CourseModuleSchema)
    )
  },

  async createModule(courseId: string, payload: { title: string; order_index?: number; module_order?: number; description?: string; is_free_preview?: boolean }): Promise<CourseModule> {
    return api.post<CourseModule>(API_CONFIG.ENDPOINTS.COURSES.MODULES(courseId), payload, CourseModuleSchema)
  },

  async deleteModule(moduleId: string): Promise<{ message: string }> {
    return api.delete<{ message: string }>(API_CONFIG.ENDPOINTS.COURSES.DELETE_MODULE(moduleId))
  },

  async updateModule(moduleId: string, payload: Partial<CourseModule> & Record<string, unknown>): Promise<CourseModule> {
    return api.put<CourseModule>(`/courses/modules/${moduleId}`, payload, CourseModuleSchema)
  },

  async getLessons(courseId: string, moduleId: string): Promise<Lesson[]> {
    return api.get<Lesson[]>(
      API_CONFIG.ENDPOINTS.COURSES.LESSONS(courseId, moduleId),
      undefined,
      z.array(LessonSchema)
    )
  },

  async getLessonById(lessonId: string): Promise<Lesson> {
    return api.get<Lesson>(API_CONFIG.ENDPOINTS.COURSES.LESSON_BY_ID(lessonId), undefined, LessonSchema)
  },

  async createLesson(courseId: string, moduleId: string, payload: Partial<Lesson>): Promise<Lesson> {
    return api.post<Lesson>(API_CONFIG.ENDPOINTS.COURSES.LESSONS(courseId, moduleId), payload, LessonSchema)
  },

  async updateLesson(lessonId: string, payload: Partial<Lesson>): Promise<Lesson> {
    return api.put<Lesson>(API_CONFIG.ENDPOINTS.COURSES.LESSON_BY_ID(lessonId), payload, LessonSchema)
  },

  async deleteLesson(lessonId: string): Promise<{ message: string }> {
    return api.delete<{ message: string }>(API_CONFIG.ENDPOINTS.COURSES.LESSON_BY_ID(lessonId))
  },

  async getCourseTestLockStatus(
    courseId: string,
    scope?: string,
  ): Promise<{
    course_id: string
    scope: string
    is_being_edited: boolean
    active_learner_count: number
    can_edit: boolean
    can_start: boolean
    edit_lock?: Record<string, unknown> | null
  }> {
    return api.get(
      `/courses/${encodeURIComponent(courseId)}/test-lock-status`,
      scope ? { scope } : undefined,
    )
  },

  async getBatchCourseTestLockStatus(
    courseIds: string[],
  ): Promise<{
    by_course: Record<
      string,
      { total_active: number; final_active: number; modules: Record<string, number> }
    >
  }> {
    const cleanIds = Array.from(new Set(courseIds.map((id) => id.trim()).filter(Boolean)))
    if (cleanIds.length === 0) return { by_course: {} }
    return api.get('/courses/test-lock-status/batch', { courseIds: cleanIds.join(',') })
  },

  async acquireCourseTestEditLock(
    courseId: string,
    scope: string,
  ): Promise<{
    course_id: string
    scope: string
    locked: boolean
    active_learner_count: number
    edit_lock?: Record<string, unknown> | null
  }> {
    return api.post(`/courses/${encodeURIComponent(courseId)}/test-edit-lock`, { scope })
  },

  async releaseCourseTestEditLock(
    courseId: string,
    scope: string,
  ): Promise<{ released: boolean }> {
    return api.delete(
      `/courses/${encodeURIComponent(courseId)}/test-edit-lock?scope=${encodeURIComponent(scope)}`,
    )
  },
}


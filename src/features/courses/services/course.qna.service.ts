// Service gọi API quản lý và giải đáp Hỏi & Đáp (Q&A) khóa học cho Admin và Giảng viên.

import { api } from '@/services/api.client'
import { API_CONFIG } from '@/config/api.config'

export interface AdminCourseQnAAnswer {
  id: string
  user_id?: string
  author: string
  author_role?: string
  author_avatar?: string
  body: string
  upvotes?: number
  created_at?: string
}

export interface AdminCourseQnAItem {
  _id: string
  course_id: string
  course_title: string
  course_slug?: string
  course_thumbnail?: string
  user_id?: string
  lesson_id?: string
  lesson_title?: string
  author_name: string
  author_avatar?: string
  is_anonymous?: boolean
  title: string
  body?: string
  upvotes: number
  is_answered: boolean
  answers: AdminCourseQnAAnswer[]
  created_at: string
  updated_at?: string
}

export interface AdminCourseQnACourseOption {
  _id: string
  title: string
}

export interface AdminCourseQnAResponse {
  items: AdminCourseQnAItem[]
  pagination: {
    page: number
    limit: number
    total: number
    total_pages: number
  }
  stats: {
    total: number
    pending: number
    answered: number
  }
  courses: AdminCourseQnACourseOption[]
}

export interface AdminCourseQnAQuery {
  course_id?: string
  status?: 'ALL' | 'PENDING' | 'ANSWERED'
  search?: string
  page?: number
  limit?: number
}

export const courseQnAService = {
  async getAdminQnA(params?: AdminCourseQnAQuery): Promise<AdminCourseQnAResponse> {
    return api.get<AdminCourseQnAResponse>(
      API_CONFIG.ENDPOINTS.COURSES.ADMIN_QNA,
      params as Record<string, unknown>,
    )
  },

  async addAnswer(
    qnaId: string,
    payload: {
      author?: string
      author_role?: string
      author_avatar?: string
      body: string
    },
  ): Promise<AdminCourseQnAItem> {
    return api.post<AdminCourseQnAItem>(
      API_CONFIG.ENDPOINTS.COURSES.QNA_ANSWERS(qnaId),
      payload,
    )
  },

  async deleteQnA(qnaId: string): Promise<{ success: boolean; message: string }> {
    return api.delete<{ success: boolean; message: string }>(
      API_CONFIG.ENDPOINTS.COURSES.QNA_BY_ID(qnaId),
    )
  },
}

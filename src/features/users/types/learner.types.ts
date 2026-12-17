// Khai báo các định nghĩa kiểu dữ liệu cho thực thể học viên và thống kê người học trong quản trị.
export interface User {
  user_id: string
  email: string
  full_name: string
  avatar_url?: string
  phone_number?: string
  gender: 'MALE' | 'FEMALE' | 'OTHER'
  target_toeic_score: number
  target_toeic_2skills_score?: number
  target_toeic_4skills_score?: number
  target_toeic_4skills_sw_score?: number
  current_estimated_score: number
  placement_test_score?: number
  placement_listening_score?: number
  placement_reading_score?: number
  placement_speaking_score?: number
  placement_writing_score?: number
  placement_2skills_test_score?: number
  placement_2skills_listening_score?: number
  placement_2skills_reading_score?: number
  placement_4skills_test_score?: number
  placement_4skills_listening_score?: number
  placement_4skills_reading_score?: number
  placement_4skills_speaking_score?: number
  placement_4skills_writing_score?: number
  placement_skills_type?: string
  placement_tested_at?: string
  learning_goal_minutes_per_day: number
  bio?: string
  status: 'ACTIVE' | 'INACTIVE' | 'BANNED' | 'DELETED'
  is_premium: boolean
  current_plan_slug?: string
  created_at: string
  current_streak: number
  longest_streak: number

  lessons_completed: number
  vocabulary_reviewed: number
  practice_sessions: number
  exams_completed: number
}

export interface UserStats {
  total: number
  active: number
  inactive: number
  premium: number
  free: number
  avgStreak: number
  avgLevel: number
}

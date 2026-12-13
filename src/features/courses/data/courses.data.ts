/**
 * @file courses.data.ts
 * @description Mã nguồn thành phần courses-data.ts
 */

export interface Course {
  id: string
  title: string
  slug: string
  description: string
  thumbnail_url?: string
  target_score: number
  category: 'TOEIC_2_SKILLS' | 'TOEIC_4_SKILLS'
  total_modules: number
  total_lessons: number
  price: number
  discount_price?: number
  is_published: boolean
  author_id: string
  author_name: string
  created_at: string

  enrollments: number
  completed_count: number
  avg_progress: number
  modules?: CourseModule[]
}

export interface CourseModule {
  id: string
  course_id: string
  title: string
  description?: string
  order_index: number
  is_free_preview: boolean
  total_lessons: number
}

export const categoryLabels: Record<string, { vi: string; en: string }> = {
  TOEIC_2_SKILLS: { vi: 'TOEIC 2 Kỹ Năng', en: 'TOEIC 2 Skills' },
  TOEIC_4_SKILLS: { vi: 'TOEIC 4 Kỹ Năng', en: 'TOEIC 4 Skills' },
}

export interface CourseTargetScoreOption {
  /** Điểm mục tiêu lưu vào target_score (thang L&R 990) */
  score: number
  /** Điểm S&W đi kèm (thang 400), chỉ có ở khóa 4 kỹ năng */
  swScore?: number
  vi: string
  en: string
}

// Mốc điểm mục tiêu khóa TOEIC 2 kỹ năng (Listening & Reading)
export const COURSE_TARGET_SCORES_2_SKILLS: CourseTargetScoreOption[] = [
  { score: 300, vi: 'Mất gốc / Nhập môn', en: 'Beginner' },
  { score: 450, vi: 'Nền tảng', en: 'Foundation' },
  { score: 550, vi: 'Trung cấp', en: 'Intermediate' },
  { score: 650, vi: 'Khá', en: 'Upper-Intermediate' },
  { score: 750, vi: 'Giỏi', en: 'Advanced' },
  { score: 850, vi: 'Xuất sắc', en: 'Excellent' },
  { score: 900, vi: 'Chuyên sâu luyện đề', en: 'Mastery' },
]

// Mốc điểm mục tiêu khóa TOEIC 4 kỹ năng (L&R + S&W), khớp mốc mục tiêu ở app học viên
export const COURSE_TARGET_SCORES_4_SKILLS: CourseTargetScoreOption[] = [
  { score: 500, swScore: 180, vi: 'Nền tảng 4 kỹ năng', en: 'Foundation 4 Skills' },
  { score: 600, swScore: 220, vi: 'Trung cấp toàn diện', en: 'Intermediate 4 Skills' },
  { score: 700, swScore: 260, vi: 'Khá giỏi 4 kỹ năng', en: 'Upper-Intermediate' },
  { score: 800, swScore: 310, vi: 'Chuyên nghiệp', en: 'Professional' },
  { score: 880, swScore: 350, vi: 'Thành thạo cao cấp', en: 'Advanced Mastery' },
  { score: 950, swScore: 380, vi: 'Xuất sắc', en: 'Excellence' },
]

export function getCourseTargetScoreOptions(category?: string): CourseTargetScoreOption[] {
  return category === 'TOEIC_4_SKILLS' ? COURSE_TARGET_SCORES_4_SKILLS : COURSE_TARGET_SCORES_2_SKILLS
}

/** Mốc gần nhất với điểm hiện tại, dùng khi đổi danh mục khóa học */
export function snapCourseTargetScore(category: string | undefined, score: number): number {
  const options = getCourseTargetScoreOptions(category)
  return options.reduce((best, opt) =>
    Math.abs(opt.score - score) < Math.abs(best.score - score) ? opt : best
  ).score
}

export const categoryColors: Record<string, { bg: string; text: string }> = {
  TOEIC_2_SKILLS: { bg: 'var(--info-soft)', text: 'var(--info)' },
  TOEIC_4_SKILLS: { bg: 'var(--success-soft)', text: 'var(--success)' },
}

export const statusLabels: Record<string, { vi: string; en: string }> = {
  PUBLISHED: { vi: 'Đã xuất bản', en: 'Published' },
  DRAFT: { vi: 'Bản nháp', en: 'Draft' },
  ARCHIVED: { vi: 'Đã lưu trữ', en: 'Archived' },
}

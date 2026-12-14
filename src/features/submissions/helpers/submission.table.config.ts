import { tUi } from '@/i18n/ui.text'
// Cấu hình tên cột và độ rộng dùng chung cho toàn bộ bảng trong mục Chấm điểm & Phúc khảo.

export const SUBMISSION_COLUMN_TITLES = {
  get student() { return tUi('Học viên') },
  get title() { return tUi('Bài làm') },
  type: 'Loại bài',
  get aiScore() { return tUi('Điểm AI gốc') },
  get teacherAssessment() { return tUi('Giáo viên chấm') },
  status: 'Trạng thái',
  get submittedAt() { return tUi('Nộp bài') },
  get reviewedAt() { return tUi('Kiểm tra lúc') },
  get actions() { return tUi('Thao tác') },
} as const

export const SUBMISSION_COLUMN_WIDTHS = {
  student: 185,
  title: 190,
  type: 120,
  aiScore: 95,
  teacherAssessment: 150,
  status: 135,
  submittedAt: 100,
  reviewedAt: 100,
  actions: 110,
} as const

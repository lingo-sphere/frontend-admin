// Cấu hình tên cột và độ rộng dùng chung cho toàn bộ bảng trong mục Chấm điểm & Phúc khảo.

export const SUBMISSION_COLUMN_TITLES = {
  student: 'Học viên',
  title: 'Bài làm',
  type: 'Loại bài',
  aiScore: 'Điểm AI gốc',
  teacherAssessment: 'Giáo viên chấm',
  status: 'Trạng thái',
  submittedAt: 'Nộp bài',
  reviewedAt: 'Kiểm tra lúc',
  actions: 'Thao tác',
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

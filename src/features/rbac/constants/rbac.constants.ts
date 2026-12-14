import { tUi } from '@/i18n/ui.text'
// Danh mục phân hệ module và nhãn hiển thị trực quan cho hệ thống phân quyền RBAC.

export const RBAC_MODULES = [
  'AUTH',
  'USERS',
  'COURSES',
  'EXAMS',
  'PRACTICE',
  'PRACTICE_LISTENING',
  'PRACTICE_READING',
  'PRACTICE_SPEAKING',
  'PRACTICE_WRITING',
  'PRACTICE_GRAMMAR',
  'PRACTICE_IPA',
  'VOCABULARY_ADMIN',
  'VOCABULARY',
  'AI',
  'AI_MANAGEMENT',
  'COMMUNITY',
  'NOTIFICATIONS',
  'MEDIA',
  'PROGRESS',
  'ROLES',
  'PERMISSIONS',
] as const

export type RbacModuleType = typeof RBAC_MODULES[number]

export const RBAC_MODULE_LABELS: Record<string, string> = {
  get AUTH() { return tUi('Xác thực & Tài khoản (AUTH)') },
  get USERS() { return tUi('Người dùng & Học viên (USERS)') },
  get COURSES() { return tUi('Khóa học & Bài giảng (COURSES)') },
  get EXAMS() { return tUi('Khảo thí & Đề thi TOEIC (EXAMS)') },
  get PRACTICE() { return tUi('Luyện tập & Chấm bài (PRACTICE)') },
  get PRACTICE_LISTENING() { return tUi('Luyện Nghe (PRACTICE_LISTENING)') },
  get PRACTICE_READING() { return tUi('Luyện Đọc (PRACTICE_READING)') },
  get PRACTICE_SPEAKING() { return tUi('Luyện Nói (PRACTICE_SPEAKING)') },
  get PRACTICE_WRITING() { return tUi('Luyện Viết (PRACTICE_WRITING)') },
  get PRACTICE_GRAMMAR() { return tUi('Ngữ pháp (PRACTICE_GRAMMAR)') },
  get PRACTICE_IPA() { return tUi('Ngữ âm & IPA (PRACTICE_IPA)') },
  get VOCABULARY_ADMIN() { return tUi('Quản trị Từ vựng & Flashcard (VOCABULARY_ADMIN)') },
  get VOCABULARY() { return tUi('Từ vựng học viên (VOCABULARY)') },
  get AI() { return tUi('Trợ lý AI & Sinh câu hỏi (AI)') },
  get AI_MANAGEMENT() { return tUi('Quản trị AI & Quota [Chỉ Admin] (AI_MANAGEMENT)') },
  get COMMUNITY() { return tUi('Cộng đồng & Kiểm duyệt (COMMUNITY)') },
  get NOTIFICATIONS() { return tUi('Thông báo & Nhắc học (NOTIFICATIONS)') },
  get MEDIA() { return tUi('Đa phương tiện (MEDIA)') },
  get PROGRESS() { return tUi('Tiến độ & Chấm bài khóa học (PROGRESS)') },
  get ROLES() { return tUi('Vai trò người dùng [Chỉ Admin] (ROLES)') },
  get PERMISSIONS() { return tUi('Quyền hạn API [Chỉ Admin] (PERMISSIONS)') },
}

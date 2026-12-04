// Kiểu dữ liệu và bộ lọc dùng chung cho màn hình quản lý tài khoản quản trị và giảng viên.

export interface AdminUser {
  id: string
  name: string
  email: string
  role: string
  is_active: boolean
  avatar?: string
  created_at: string
  last_active: string
  phone?: string
}

export type FilterRole = string
export type FilterStatus = 'ALL' | 'ACTIVE' | 'INACTIVE'

export interface AdminUserStats {
  total: number
  admins: number
  teachers: number
  active: number
}

import { tUi } from '@/i18n/ui.text'
// Tiện ích định kiểu màu sắc huy hiệu vai trò và chữ viết tắt đại diện cho thành viên RBAC.

export interface RoleVisualStyle {
  badge: string
  avatarBg: string
  avatarRing: string
  iconBox: string
  accentDot: string
  selectedBorder: string
  label: string
}

const ADMIN_STYLE: RoleVisualStyle = {
  badge:
    'bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-200/80 dark:border-rose-500/30',
  avatarBg:
    'bg-gradient-to-br from-rose-500 to-orange-500 text-white',
  avatarRing: 'ring-rose-200 dark:ring-rose-500/30',
  iconBox:
    'bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-200/70 dark:border-rose-500/30',
  accentDot: 'bg-rose-500',
  selectedBorder: 'border-rose-500 bg-rose-50/60 dark:bg-rose-500/10 ring-rose-500/15',
  get label() { return tUi('Quản trị hệ thống') },
}

const INSTRUCTOR_STYLE: RoleVisualStyle = {
  badge:
    'bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-200/80 dark:border-indigo-500/30',
  avatarBg:
    'bg-gradient-to-br from-indigo-500 to-blue-600 text-white',
  avatarRing: 'ring-indigo-200 dark:ring-indigo-500/30',
  iconBox:
    'bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border-indigo-200/70 dark:border-indigo-500/30',
  accentDot: 'bg-indigo-500',
  selectedBorder: 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-500/15 ring-indigo-500/15',
  get label() { return tUi('Giảng viên') },
}

const STUDENT_STYLE: RoleVisualStyle = {
  badge:
    'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-500/30',
  avatarBg:
    'bg-gradient-to-br from-emerald-500 to-teal-600 text-white',
  avatarRing: 'ring-emerald-200 dark:ring-emerald-500/30',
  iconBox:
    'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-200/70 dark:border-emerald-500/30',
  accentDot: 'bg-emerald-500',
  selectedBorder: 'border-emerald-500 bg-emerald-50/60 dark:bg-emerald-500/10 ring-emerald-500/15',
  get label() { return tUi('Học viên') },
}

const CUSTOM_ROLE_STYLE: RoleVisualStyle = {
  badge:
    'bg-violet-50 dark:bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-200/80 dark:border-violet-500/30',
  avatarBg:
    'bg-gradient-to-br from-violet-500 to-purple-600 text-white',
  avatarRing: 'ring-violet-200 dark:ring-violet-500/30',
  iconBox:
    'bg-violet-50 dark:bg-violet-500/15 text-violet-600 dark:text-violet-400 border-violet-200/70 dark:border-violet-500/30',
  accentDot: 'bg-violet-500',
  selectedBorder: 'border-violet-500 bg-violet-50/70 dark:bg-violet-500/15 ring-violet-500/15',
  get label() { return tUi('Vai trò tùy chỉnh') },
}

export function getRoleVisualStyle(role?: string | null): RoleVisualStyle {
  const normalized = (role ?? '').trim().toUpperCase()
  if (normalized === 'ADMIN') return ADMIN_STYLE
  if (normalized === 'INSTRUCTOR') return INSTRUCTOR_STYLE
  if (normalized === 'STUDENT') return STUDENT_STYLE
  return CUSTOM_ROLE_STYLE
}

export function getMemberInitials(fullName?: string | null, email?: string | null): string {
  const source = (fullName ?? '').trim()
  if (source) {
    const words = source.split(/\s+/).filter(Boolean)
    if (words.length >= 2) {
      return `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase()
    }
    return source.slice(0, 2).toUpperCase()
  }
  const emailPrefix = (email ?? '').split('@')[0]?.trim()
  return emailPrefix ? emailPrefix.slice(0, 2).toUpperCase() : 'US'
}

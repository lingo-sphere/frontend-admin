// Danh mục metadata trực quan (nhóm nghiệp vụ, icon, màu nhấn, nhãn ngắn) cho từng phân hệ RBAC.

import type { LucideIcon } from 'lucide-react'
import {
  Sparkles,
  Cpu,
  KeyRound,
  Users,
  BookOpen,
  GraduationCap,
  Layers,
  Headphones,
  BookText,
  Mic,
  PenTool,
  SpellCheck,
  AudioLines,
  Library,
  BookmarkCheck,
  MessageSquare,
  Bell,
  Image,
  TrendingUp,
  ShieldCheck,
  Lock,
  Boxes,
} from 'lucide-react'
import { RBAC_MODULE_LABELS } from '@/features/rbac/constants/rbac.constants'
import { tUi } from '@/i18n/ui.text'

export interface RbacModuleVisualMeta {
  shortLabel: string
  domainId: string
  icon: LucideIcon
  iconBgClass: string
  iconTextClass: string
}

export interface RbacDomainGroup {
  id: string
  label: string
  modules: string[]
}

export const RBAC_DOMAIN_GROUPS: RbacDomainGroup[] = [
  {
    id: 'teaching',
    get label() { return tUi('Giảng dạy & Nội dung') },
    modules: ['COURSES', 'EXAMS', 'VOCABULARY_ADMIN', 'VOCABULARY'],
  },
  {
    id: 'practice',
    get label() { return tUi('Luyện tập 4 Kỹ năng') },
    modules: [
      'PRACTICE',
      'PRACTICE_LISTENING',
      'PRACTICE_READING',
      'PRACTICE_SPEAKING',
      'PRACTICE_WRITING',
      'PRACTICE_GRAMMAR',
      'PRACTICE_IPA',
    ],
  },
  {
    id: 'ai_learning',
    get label() { return tUi('AI, Tiến độ & Học liệu') },
    modules: ['AI', 'AI_MANAGEMENT', 'PROGRESS', 'MEDIA'],
  },
  {
    id: 'operations',
    get label() { return tUi('Vận hành & Hệ thống') },
    modules: ['USERS', 'COMMUNITY', 'NOTIFICATIONS', 'AUTH', 'ROLES', 'PERMISSIONS'],
  },
]

const MODULE_META_MAP: Record<string, RbacModuleVisualMeta> = {
  COURSES: {
    get shortLabel() { return tUi('Khóa học & Bài giảng') },
    domainId: 'teaching',
    icon: BookOpen,
    iconBgClass: 'bg-indigo-50 dark:bg-indigo-500/15',
    iconTextClass: 'text-indigo-600 dark:text-indigo-400',
  },
  EXAMS: {
    get shortLabel() { return tUi('Khảo thí & Đề TOEIC') },
    domainId: 'teaching',
    icon: GraduationCap,
    iconBgClass: 'bg-violet-50 dark:bg-violet-500/15',
    iconTextClass: 'text-violet-600 dark:text-violet-400',
  },
  VOCABULARY_ADMIN: {
    get shortLabel() { return tUi('Quản trị Từ vựng') },
    domainId: 'teaching',
    icon: Library,
    iconBgClass: 'bg-teal-50 dark:bg-teal-500/15',
    iconTextClass: 'text-teal-600 dark:text-teal-400',
  },
  VOCABULARY: {
    get shortLabel() { return tUi('Từ vựng học viên') },
    domainId: 'teaching',
    icon: BookmarkCheck,
    iconBgClass: 'bg-cyan-50 dark:bg-cyan-500/15',
    iconTextClass: 'text-cyan-600 dark:text-cyan-400',
  },
  PRACTICE: {
    get shortLabel() { return tUi('Luyện tập & Chấm bài') },
    domainId: 'practice',
    icon: Layers,
    iconBgClass: 'bg-blue-50 dark:bg-blue-500/15',
    iconTextClass: 'text-blue-600 dark:text-blue-400',
  },
  PRACTICE_LISTENING: {
    get shortLabel() { return tUi('Luyện Nghe') },
    domainId: 'practice',
    icon: Headphones,
    iconBgClass: 'bg-sky-50 dark:bg-sky-500/15',
    iconTextClass: 'text-sky-600 dark:text-sky-400',
  },
  PRACTICE_READING: {
    get shortLabel() { return tUi('Luyện Đọc') },
    domainId: 'practice',
    icon: BookText,
    iconBgClass: 'bg-emerald-50 dark:bg-emerald-500/15',
    iconTextClass: 'text-emerald-600 dark:text-emerald-400',
  },
  PRACTICE_SPEAKING: {
    get shortLabel() { return tUi('Luyện Nói') },
    domainId: 'practice',
    icon: Mic,
    iconBgClass: 'bg-rose-50 dark:bg-rose-500/15',
    iconTextClass: 'text-rose-600 dark:text-rose-400',
  },
  PRACTICE_WRITING: {
    get shortLabel() { return tUi('Luyện Viết') },
    domainId: 'practice',
    icon: PenTool,
    iconBgClass: 'bg-amber-50 dark:bg-amber-500/15',
    iconTextClass: 'text-amber-600 dark:text-amber-400',
  },
  PRACTICE_GRAMMAR: {
    get shortLabel() { return tUi('Ngữ pháp') },
    domainId: 'practice',
    icon: SpellCheck,
    iconBgClass: 'bg-purple-50 dark:bg-purple-500/15',
    iconTextClass: 'text-purple-600 dark:text-purple-400',
  },
  PRACTICE_IPA: {
    get shortLabel() { return tUi('Ngữ âm & IPA') },
    domainId: 'practice',
    icon: AudioLines,
    iconBgClass: 'bg-fuchsia-50 dark:bg-fuchsia-500/15',
    iconTextClass: 'text-fuchsia-600 dark:text-fuchsia-400',
  },
  AI: {
    get shortLabel() { return tUi('Trợ lý AI & Sinh đề') },
    domainId: 'ai_learning',
    icon: Sparkles,
    iconBgClass: 'bg-violet-50 dark:bg-violet-500/15',
    iconTextClass: 'text-violet-600 dark:text-violet-400',
  },
  AI_MANAGEMENT: {
    get shortLabel() { return tUi('Quản trị AI & Quota') },
    domainId: 'ai_learning',
    icon: Cpu,
    iconBgClass: 'bg-rose-50 dark:bg-rose-500/15',
    iconTextClass: 'text-rose-600 dark:text-rose-400',
  },
  PROGRESS: {
    get shortLabel() { return tUi('Tiến độ & Chấm khóa học') },
    domainId: 'ai_learning',
    icon: TrendingUp,
    iconBgClass: 'bg-emerald-50 dark:bg-emerald-500/15',
    iconTextClass: 'text-emerald-600 dark:text-emerald-400',
  },
  MEDIA: {
    get shortLabel() { return tUi('Đa phương tiện') },
    domainId: 'ai_learning',
    icon: Image,
    iconBgClass: 'bg-orange-50 dark:bg-orange-500/15',
    iconTextClass: 'text-orange-600 dark:text-orange-400',
  },
  USERS: {
    get shortLabel() { return tUi('Người dùng & Học viên') },
    domainId: 'operations',
    icon: Users,
    iconBgClass: 'bg-blue-50 dark:bg-blue-500/15',
    iconTextClass: 'text-blue-600 dark:text-blue-400',
  },
  COMMUNITY: {
    get shortLabel() { return tUi('Cộng đồng & Kiểm duyệt') },
    domainId: 'operations',
    icon: MessageSquare,
    iconBgClass: 'bg-teal-50 dark:bg-teal-500/15',
    iconTextClass: 'text-teal-600 dark:text-teal-400',
  },
  NOTIFICATIONS: {
    get shortLabel() { return tUi('Thông báo & Nhắc học') },
    domainId: 'operations',
    icon: Bell,
    iconBgClass: 'bg-amber-50 dark:bg-amber-500/15',
    iconTextClass: 'text-amber-600 dark:text-amber-400',
  },
  AUTH: {
    get shortLabel() { return tUi('Xác thực & Tài khoản') },
    domainId: 'operations',
    icon: KeyRound,
    iconBgClass: 'bg-slate-100 dark:bg-slate-800',
    iconTextClass: 'text-slate-600 dark:text-slate-300',
  },
  ROLES: {
    get shortLabel() { return tUi('Vai trò phân quyền') },
    domainId: 'operations',
    icon: ShieldCheck,
    iconBgClass: 'bg-indigo-50 dark:bg-indigo-500/15',
    iconTextClass: 'text-indigo-600 dark:text-indigo-400',
  },
  PERMISSIONS: {
    get shortLabel() { return tUi('Danh mục Quyền API') },
    domainId: 'operations',
    icon: Lock,
    iconBgClass: 'bg-rose-50 dark:bg-rose-500/15',
    iconTextClass: 'text-rose-600 dark:text-rose-400',
  },
}

export function getRbacModuleMeta(moduleName: string): RbacModuleVisualMeta {
  const key = (moduleName || '').toUpperCase()
  const matched = MODULE_META_MAP[key]
  if (matched) return matched

  const fallbackLabel = (RBAC_MODULE_LABELS[key] || moduleName)
    .replace(/\s*\([^)]+\)\s*$/, '')
    .trim()

  return {
    shortLabel: fallbackLabel,
    domainId: 'other',
    icon: Boxes,
    iconBgClass: 'bg-slate-100 dark:bg-slate-800',
    iconTextClass: 'text-slate-600 dark:text-slate-300',
  }
}

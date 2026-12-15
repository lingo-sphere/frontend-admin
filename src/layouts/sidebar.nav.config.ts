// Cấu hình danh mục nhóm và các mục điều hướng thanh bên Admin.
import React from 'react'
import type { IconSvgElement } from '@hugeicons/react'
import {
  UserMultiple02Icon,
  Shield01Icon,
  Book02Icon,
  UserGroupIcon,
  FileEditIcon,
  Layers01Icon,
  HeadphonesIcon,
  BookOpen01Icon,
  Mic01Icon,
  PencilEdit02Icon,
  TextFontIcon,
  AudioWave01Icon,
  Rocket01Icon,
  AiBrain01Icon,
  BubbleChatQuestionIcon,
} from '@hugeicons/core-free-icons'
import {
  LayoutDashboard,
  Users,
  Library,
  BookOpen,
  Activity,
  BarChart3,
  MessageCircle,
  Bell,
  Settings2,
  Shield,
  KeyRound,
  FileCheck2,
} from 'lucide-react'
import { tUi } from '@/i18n/ui.text'

export interface NavSubItem {
  id: string
  label: string
  icon?: React.ReactNode | IconSvgElement
}

export interface NavItem {
  id: string
  icon: React.ComponentType<{ className?: string }>
  label: string
  kicker?: string
  children?: NavSubItem[]
}

export interface NavGroup {
  id: string
  label: string
  items: NavItem[]
}

export const navGroups: NavGroup[] = [
  {
    id: 'home',
    get label() { return tUi('TRANG CHỦ') },
    items: [{ id: 'dashboard', icon: LayoutDashboard, get label() { return tUi('Tổng quan') } }],
  },
  {
    id: 'users_management',
    get label() { return tUi('QUẢN LÝ NGƯỜI DÙNG') },
    items: [
      {
        id: 'users',
        icon: Users,
        get label() { return tUi('Người dùng') },
        children: [
          { id: 'users-list', get label() { return tUi('Học viên') }, icon: UserMultiple02Icon },
          { id: 'admins', get label() { return tUi('Quản trị viên') }, icon: Shield01Icon },
        ],
      },
    ],
  },
  {
    id: 'access_control',
    get label() { return tUi('QUẢN LÝ PHÂN QUYỀN') },
    items: [
      { id: 'roles', icon: Shield, get label() { return tUi('Vai trò') } },
      { id: 'permissions', icon: KeyRound, get label() { return tUi('Quyền hạn') } },
    ],
  },
  {
    id: 'learning',
    get label() { return tUi('GIẢNG DẠY & HỌC TẬP') },
    items: [
      {
        id: 'courses',
        icon: Library,
        get label() { return tUi('Khóa học') },
        children: [
          { id: 'courses-list', get label() { return tUi('Quản lý khóa học') }, icon: Book02Icon },
          { id: 'course-learners', get label() { return tUi('Quản lý học viên') }, icon: UserGroupIcon },
          { id: 'course-qna', get label() { return tUi('Hỏi đáp khóa học') }, icon: BubbleChatQuestionIcon },
          { id: 'course-exams', get label() { return tUi('Quản lý bài thi') }, icon: FileEditIcon },
          { id: 'placement-tests', get label() { return tUi('Đề thi đầu vào') }, icon: Rocket01Icon },
        ],
      },
      {
        id: 'submissions', icon: FileCheck2, get label() { return tUi('Chấm điểm & Phúc khảo') },
        children: [
          { id: 'practice-speaking-submissions', get label() { return tUi('Bài luyện Speaking') } },
          { id: 'practice-writing-submissions', get label() { return tUi('Bài luyện Writing') } },
          { id: 'course-submissions', get label() { return tUi('Bài kiểm tra khóa học') } },
        ],
      },
      { id: 'vocabulary', icon: BookOpen, get label() { return tUi('Từ vựng') } },
      {
        id: 'practice',
        icon: Activity,
        get label() { return tUi('Luyện tập kỹ năng') },
        children: [
          { id: 'practice-contexts', get label() { return tUi('Quản lý ngữ cảnh') }, icon: Layers01Icon },
          { id: 'practice-listening', get label() { return tUi('Luyện nghe') }, icon: HeadphonesIcon },
          { id: 'practice-reading', get label() { return tUi('Luyện đọc') }, icon: BookOpen01Icon },
          { id: 'practice-speaking', get label() { return tUi('Luyện nói') }, icon: Mic01Icon },
          { id: 'practice-writing', get label() { return tUi('Luyện viết') }, icon: PencilEdit02Icon },
          { id: 'practice-grammar', get label() { return tUi('Ngữ pháp') }, icon: TextFontIcon },
          { id: 'practice-ipa', get label() { return tUi('Ngữ âm & IPA') }, icon: AudioWave01Icon },
        ],
      },
    ],
  },
  {
    id: 'community',
    get label() { return tUi('CỘNG ĐỒNG') },
    items: [
      { id: 'community', icon: MessageCircle, get label() { return tUi('Cộng đồng') } },
    ],
  },
  {
    id: 'insights',
    get label() { return tUi('THỐNG KÊ & BÁO CÁO') },
    items: [
      {
        id: 'analytics',
        icon: BarChart3,
        get label() { return tUi('Thống kê dữ liệu') },
        children: [
          { id: 'analytics-posthog', get label() { return tUi('Phân tích Web') } },
          { id: 'monitoring-betterstack', get label() { return tUi('Giám sát hệ thống') } },
        ],
      },
    ],
  },
  {
    id: 'system',
    get label() { return tUi('HỆ THỐNG') },
    items: [
      { id: 'notifications', icon: Bell, get label() { return tUi('Thông báo') } },
      {
        id: 'settings',
        icon: Settings2,
        get label() { return tUi('Cài đặt') },
        children: [
          { id: 'settings-plans', get label() { return tUi('Gói dịch vụ') }, icon: Rocket01Icon },
          { id: 'settings-ai', get label() { return tUi('AI & Mô hình') }, icon: AiBrain01Icon },
        ],
      },
    ],
  },
]

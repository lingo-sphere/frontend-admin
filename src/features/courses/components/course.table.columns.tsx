// Component cấu hình cột bảng dữ liệu danh sách khóa học cho Quản trị Admin.

import { BookOpen, Target, Layers, Users, Headphones, GraduationCap } from 'lucide-react'
import { Button, Tooltip } from 'antd'
import type { Course } from '@/features/courses/data/courses.data'
import { categoryLabels } from '@/features/courses/data/courses.data'
import type { DataTableColumn } from '@/components/data.table'
import { TableRowActions } from '@/components/table.row.actions'
import { getCategoryBadgeClass } from '@/features/courses/helpers/course.helper'
import { formatCurrency, formatNumber } from '@/lib/format'
import { resolveMediaUrl } from '@/lib/media.utils'
import { stripHtmlTags } from '@/lib/html.utils'
import { tUi } from '@/i18n/ui.text'

interface GetCourseColumnsOptions {
  isVi: boolean
  canEdit: boolean
  canDelete: boolean
  onEdit: (courseId: string) => void
  onDelete: (courseId: string) => Promise<void> | void
  onViewSubmissions?: (course: Course) => void
  onViewStudentScores?: (course: Course) => void
}

export function getCourseColumns({
  isVi,
  canEdit,
  canDelete,
  onEdit,
  onDelete,
  onViewSubmissions,
  onViewStudentScores,
}: GetCourseColumnsOptions): DataTableColumn<Course>[] {
  return [
    {
      key: 'info',
      title: isVi ? 'Thông tin khóa học' : 'Course Info',
      width: 280,
      minWidth: 240,
      sortable: true,
      render: (course) => (
        <div className="flex items-center gap-3 py-1 max-w-[270px]">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-indigo-500/10 to-violet-500/10 dark:bg-slate-950 overflow-hidden shrink-0 border border-slate-200/80 dark:border-slate-800/80 shadow-xs relative group">
            {course.thumbnail_url ? (
              <img
                src={resolveMediaUrl(course.thumbnail_url)}
                alt=""
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-indigo-500/80 bg-indigo-50/50 dark:bg-indigo-950/30">
                <BookOpen className="w-5 h-5" />
              </div>
            )}
          </div>
          <div className="min-w-0 flex-1 max-w-[205px]">
            <p
              className={`font-bold text-xs text-slate-900 dark:text-slate-100 truncate ${
                canEdit ? 'hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors cursor-pointer' : ''
              }`}
              title={course.title}
              onClick={canEdit ? () => onEdit(course.id) : undefined}
            >
              {course.title}
            </p>
            <p
              className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5"
              title={stripHtmlTags(course.description) || undefined}
            >
              {stripHtmlTags(course.description)}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'category',
      title: isVi ? 'Danh mục' : 'Category',
      width: 125,
      align: 'center',
      sortable: true,
      render: (course) => (
        <span
          className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold border whitespace-nowrap shadow-2xs ${getCategoryBadgeClass(course.category)}`}
        >
          {categoryLabels[course.category]?.[isVi ? 'vi' : 'en'] || course.category}
        </span>
      ),
    },
    {
      key: 'target_score',
      title: isVi ? 'Mục tiêu điểm' : 'Target Score',
      width: 125,
      align: 'center',
      sortable: true,
      render: (course) => (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold border whitespace-nowrap shadow-2xs bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300 border-teal-200/60 dark:border-teal-800/60">
          <Target className="w-3.5 h-3.5 text-teal-500 shrink-0" />
          <span>{course.target_score ? tUi('{{v0}}+ Điểm', { v0: course.target_score }) : tUi('Chưa đặt')}</span>
        </span>
      ),
    },
    {
      key: 'stats',
      sortable: true,
      title: isVi ? 'Số bài & Học viên' : 'Lessons & Learners',
      width: 155,
      render: (course) => (
        <div className="space-y-1 py-1">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-750 dark:text-slate-200 whitespace-nowrap">
            <Layers className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
            <span>
              {isVi
                ? `${course.total_modules} chương · ${course.total_lessons} bài`
                : `${course.total_modules} modules · ${course.total_lessons} lessons`}
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
            <Users className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
            <span>
              {formatNumber(course.enrollments)}{' '}
              {isVi ? 'học viên' : 'learners'}
            </span>
          </div>
        </div>
      ),
    },
    {
      key: 'price',
      title: isVi ? 'Học phí' : 'Price',
      width: 120,
      align: 'center',
      sortable: true,
      render: (course) => {
        const rawPrice = Number(course.price ?? 0)
        const rawDiscount = Number(course.discount_price ?? 0)

        let effectivePrice = rawPrice
        let originalPrice = 0
        let hasDiscount = false

        if (rawDiscount > 0 && rawPrice > 0 && rawDiscount !== rawPrice) {
          effectivePrice = Math.min(rawPrice, rawDiscount)
          originalPrice = Math.max(rawPrice, rawDiscount)
          hasDiscount = true
        } else if (rawDiscount > 0 && rawPrice === 0) {
          effectivePrice = rawDiscount
        } else if (rawPrice > 0 && rawDiscount === 0) {
          effectivePrice = rawPrice
        }

        const discountPercent = hasDiscount && originalPrice > 0
          ? Math.round((1 - effectivePrice / originalPrice) * 100)
          : 0

        return (
          <div className="whitespace-nowrap py-1">
            {effectivePrice > 0 ? (
              <div className="flex flex-col gap-0.5">
                <div className="flex items-center gap-1.5">
                  <span className="inline-flex items-center font-extrabold text-xs px-2.5 py-1 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border border-indigo-200/60 dark:border-indigo-800/40">
                    {formatCurrency(effectivePrice)}
                  </span>
                  {hasDiscount && (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200/60 dark:border-rose-800/40">
                      -{discountPercent}%
                    </span>
                  )}
                </div>
                {hasDiscount && originalPrice > 0 && (
                  <span className="text-[11px] text-slate-400 dark:text-slate-500 line-through font-medium pl-1">
                    {formatCurrency(originalPrice)}
                  </span>
                )}
              </div>
            ) : (
              <span className="inline-flex items-center font-extrabold text-xs px-2.5 py-1 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800/40">
                {isVi ? 'Miễn phí' : 'Free'}
              </span>
            )}
          </div>
        )
      },
    },
    {
      key: 'enrollments',
      title: isVi ? 'Học viên' : 'Students',
      width: 125,
      align: 'center',
      sortable: true,
      render: (course) => (
        <div className="whitespace-nowrap py-1">
          {onViewStudentScores ? (
            <button
              onClick={() => onViewStudentScores(course)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-indigo-50 dark:bg-slate-800 dark:hover:bg-indigo-950/40 text-slate-700 hover:text-indigo-600 dark:text-slate-300 dark:hover:text-indigo-400 border border-slate-200 hover:border-indigo-300 dark:border-slate-700 dark:hover:border-indigo-700 font-bold text-xs transition-all cursor-pointer shadow-2xs group"
              title={isVi ? 'Xem bảng điểm & tiến độ học viên của khóa này' : 'View student scores & progress'}
              type="button"
            >
              <Users className="w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-500 transition-colors" />
              <span>{formatNumber(course.enrollments || 0)} {isVi ? 'học viên' : 'learners'}</span>
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 font-bold text-xs">
              <Users className="w-3.5 h-3.5 text-slate-400" />
              <span>{formatNumber(course.enrollments || 0)} {isVi ? 'học viên' : 'learners'}</span>
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'status',
      sortable: true,
      title: isVi ? 'Trạng thái' : 'Status',
      width: 115,
      align: 'center',
      render: (course) => (
        <div className="whitespace-nowrap py-1">
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${
              course.is_published
                ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${course.is_published ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`}
            />
            {course.is_published
              ? (isVi ? 'Đã xuất bản' : 'Published')
              : (isVi ? 'Bản nháp' : 'Draft')}
          </span>
        </div>
      ),
    },
    {
      key: 'actions',
      title: isVi ? 'Thao tác' : 'Actions',
      width: 140,
      align: 'center',
      fixed: false,
      render: (course) => (
        <TableRowActions
          isVi={isVi}
          onEdit={canEdit ? () => onEdit(course.id) : undefined}
          onDelete={canDelete ? () => onDelete(course.id) : undefined}
          deleteTitle={isVi ? 'Xóa khóa học này?' : 'Delete this course?'}
          deleteDescription={isVi ? 'Hành động này không thể hoàn tác.' : 'This action cannot be undone.'}
          extraActions={
            <>
              {onViewStudentScores && (
                <Tooltip title={isVi ? 'Xem bảng điểm & tiến độ học viên' : 'View student scores & progress'}>
                  <Button
                    size="small"
                    icon={<GraduationCap size={14} />}
                    onClick={() => onViewStudentScores(course)}
                    className="!text-emerald-600 !border-emerald-200/80 !bg-emerald-50/80 hover:!bg-emerald-100 hover:!border-emerald-300 dark:!bg-emerald-950/60 dark:!border-emerald-800 dark:!text-emerald-400 dark:hover:!bg-emerald-900/60 shadow-2xs"
                  />
                </Tooltip>
              )}
              {onViewSubmissions && (
                <Tooltip title={isVi ? 'Xem bài nộp Speaking & Writing' : 'View submissions'}>
                  <Button
                    size="small"
                    icon={<Headphones size={14} />}
                    onClick={() => onViewSubmissions(course)}
                    className="!text-purple-600 !border-purple-200/80 !bg-purple-50/80 hover:!bg-purple-100 hover:!border-purple-300 dark:!bg-purple-950/60 dark:!border-purple-800 dark:!text-purple-400 dark:hover:!bg-purple-900/60 shadow-2xs"
                  />
                </Tooltip>
              )}
            </>
          }
        />
      ),
    },
  ]
}

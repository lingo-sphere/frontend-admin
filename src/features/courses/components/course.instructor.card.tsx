// Thẻ hiển thị thông tin Giảng viên phụ trách khóa học với xem ảnh đại diện bằng Ant Design Image.

import { Image } from 'antd'
import { Eye, UserCheck } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '@/features/auth/store/auth.store'
import type { CourseFormData } from '@/features/courses/components/course.basic.info.tab'
import { resolveMediaUrl } from '@/lib/media.utils'

interface CourseInstructorCardProps {
  formData: CourseFormData
  isVi: boolean
}

export function CourseInstructorCard({ formData, isVi }: CourseInstructorCardProps) {
  const navigate = useNavigate()
  const currentUserId = useAuthStore((state) => state.user?.user_id || state.profile?.user_id)
  const isCurrentAuthor = Boolean(currentUserId && (!formData.author_id || formData.author_id === currentUserId))
  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/60 space-y-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-200">
            <UserCheck className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <span>{isVi ? 'Thông tin người tạo / Giảng viên phụ trách' : 'Instructor & Creator Information'}</span>
          </div>
          <span className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 bg-slate-200/60 dark:bg-slate-800 px-2 py-0.5 rounded-md">
            {isVi ? 'Chỉ xem' : 'Read-only'}
          </span>
        </div>

        <div className="flex items-center gap-3.5 pt-1">
          <div className="shrink-0">
            {formData.author_avatar ? (
              <div className="h-16 w-16 overflow-hidden rounded-2xl border border-slate-200 shadow-xs dark:border-slate-800 bg-slate-100 dark:bg-slate-900 leading-none">
                <Image
                  src={resolveMediaUrl(formData.author_avatar)}
                  alt={formData.author_name || 'Avatar'}
                  width={64}
                  height={64}
                  className="h-16 w-16 rounded-2xl object-cover"
                  preview={{
                    cover: (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-white">
                        <Eye className="w-3 h-3" />
                        <span>{isVi ? 'Xem' : 'View'}</span>
                      </span>
                    ),
                  }}
                />
              </div>
            ) : (
              <div className="h-16 w-16 rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-400 flex items-center justify-center font-bold text-lg border border-indigo-100 dark:border-indigo-900/40">
                {formData.author_name ? formData.author_name.charAt(0).toUpperCase() : 'U'}
              </div>
            )}
          </div>

          <div className="flex-1 min-w-0 space-y-1.5">
            <div>
              <span className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 block uppercase tracking-wider">
                {isVi ? 'Họ tên Giảng viên' : 'Instructor Name'}
              </span>
              <p className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                {formData.author_name || (isVi ? 'Chưa cập nhật' : 'Not set')}
              </p>
            </div>

            <div>
              <span className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 block uppercase tracking-wider">
                {isVi ? 'Chức danh / Học vị' : 'Academic Title'}
              </span>
              {formData.author_title ? (
                <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 truncate">
                  {formData.author_title}
                </p>
              ) : (
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-medium text-slate-400 dark:text-slate-500">
                    {isVi ? 'Chưa cập nhật' : 'Not set'}
                  </span>
                  {isCurrentAuthor && (
                    <button
                      type="button"
                      onClick={() => navigate('/profile')}
                      className="text-[11px] font-bold text-indigo-600 hover:underline dark:text-indigo-400 cursor-pointer"
                    >
                      {isVi ? 'Cập nhật tại Hồ sơ →' : 'Update in Profile →'}
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {formData.author_email && (
          <div className="pt-2.5 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between text-xs">
            <span className="text-[11px] font-medium text-slate-400">
              {isVi ? 'Email liên hệ:' : 'Email:'}
            </span>
            <span className="text-xs font-mono font-semibold text-slate-700 dark:text-slate-300 truncate max-w-[240px]">
              {formData.author_email}
            </span>
          </div>
        )}
    </div>
  )
}

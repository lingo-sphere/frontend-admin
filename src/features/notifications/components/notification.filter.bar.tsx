// Component thanh bộ lọc thông báo đa chọn cho khu vực Quản trị Admin.

import { useMemo } from 'react'
import { Search, X } from 'lucide-react'
import { categoryLabels } from '@/features/notifications/data/notifications.data'
import { CustomSelect } from '@/components/custom.select'

interface NotificationFilterBarProps {
  searchTerm: string
  selectedCategories: string[]
  selectedPriorities: string[]
  selectedStatuses: string[]
  isVietnamese: boolean
  onSearchChange: (val: string) => void
  onCategoriesChange: (vals: string[]) => void
  onPrioritiesChange: (vals: string[]) => void
  onStatusesChange: (vals: string[]) => void
}

export function NotificationFilterBar({
  searchTerm,
  selectedCategories,
  selectedPriorities,
  selectedStatuses,
  isVietnamese,
  onSearchChange,
  onCategoriesChange,
  onPrioritiesChange,
  onStatusesChange,
}: NotificationFilterBarProps) {
  const categoryOptions = useMemo(() =>
    Object.entries(categoryLabels).map(([key, label]) => ({
      value: key,
      label: isVietnamese ? label.vi : label.en,
    })), [isVietnamese])

  const priorityOptions = useMemo(() => [
    { value: 'LOW', label: isVietnamese ? 'Thấp' : 'Low' },
    { value: 'NORMAL', label: isVietnamese ? 'Bình thường' : 'Normal' },
    { value: 'HIGH', label: isVietnamese ? 'Quan trọng' : 'High' },
    { value: 'URGENT', label: isVietnamese ? 'Khẩn cấp' : 'Urgent' },
    { value: 'CRITICAL', label: isVietnamese ? 'Nghiêm trọng' : 'Critical' },
  ], [isVietnamese])

  const statusOptions = useMemo(() => [
    { value: 'UNREAD', label: isVietnamese ? 'Chưa đọc' : 'Unread' },
    { value: 'READ', label: isVietnamese ? 'Đã đọc' : 'Read' },
    { value: 'PINNED', label: isVietnamese ? 'Đã ghim' : 'Pinned' },
  ], [isVietnamese])

  return (
    <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col md:flex-row gap-3 items-center justify-between">
      <div className="relative w-full md:w-80">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={
            isVietnamese
              ? 'Tìm thông báo theo tiêu đề, nội dung...'
              : 'Search notifications...'
          }
          className="w-full h-10 pl-10 pr-8 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500"
        />
        {searchTerm && (
          <button
            onClick={() => onSearchChange('')}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
        <CustomSelect<string[]>
          mode="multiple"
          allowClear
          value={selectedCategories}
          onChange={onCategoriesChange}
          placeholder={isVietnamese ? 'Danh mục' : 'Categories'}
          options={categoryOptions}
          className="w-48"
        />

        <CustomSelect<string[]>
          mode="multiple"
          allowClear
          value={selectedPriorities}
          onChange={onPrioritiesChange}
          placeholder={isVietnamese ? 'Mức độ' : 'Priority'}
          options={priorityOptions}
          className="w-44"
        />

        <CustomSelect<string[]>
          mode="multiple"
          allowClear
          value={selectedStatuses}
          onChange={onStatusesChange}
          placeholder={isVietnamese ? 'Trạng thái' : 'Status'}
          options={statusOptions}
          className="w-44"
        />
      </div>
    </div>
  )
}

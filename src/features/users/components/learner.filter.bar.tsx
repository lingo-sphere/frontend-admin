// Component thanh bộ lọc học viên đa chọn theo trạng thái và gói học cho Quản trị Admin.

import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Search, X } from 'lucide-react'
import { CustomSelect } from '@/components/custom.select'

interface LearnerFilterBarProps {
  searchTerm?: string
  searchQuery?: string
  onSearchChange: (val: string) => void
  selectedStatuses: string[]
  onStatusesChange: (vals: string[]) => void
  selectedPlans: string[]
  onPlansChange: (vals: string[]) => void
}

export function LearnerFilterBar({
  searchTerm,
  searchQuery,
  onSearchChange,
  selectedStatuses,
  onStatusesChange,
  selectedPlans,
  onPlansChange,
}: LearnerFilterBarProps) {
  const { i18n } = useTranslation()
  const isVi = i18n.language === 'vi'
  const currentSearch = searchTerm !== undefined ? searchTerm : (searchQuery || '')

  const statusOptions = useMemo(() => [
    { value: 'ACTIVE', label: isVi ? 'Đang hoạt động' : 'Active' },
    { value: 'INACTIVE', label: isVi ? 'Chưa kích hoạt' : 'Inactive' },
    { value: 'BANNED', label: isVi ? 'Đã bị khóa' : 'Banned' },
    { value: 'DELETED', label: isVi ? 'Đã tự xóa tài khoản' : 'Self-deleted' },
  ], [isVi])

  const planOptions = useMemo(() => [
    { value: 'free', label: isVi ? 'Gói Miễn Phí' : 'Free Plan' },
    { value: 'premium', label: isVi ? 'Gói Trả Phí (VIP)' : 'Premium Plan (VIP)' },
  ], [isVi])

  return (
    <>
      <div className="flex items-center gap-2 w-full sm:w-72 h-10 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 text-xs text-slate-800 dark:text-slate-200 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20 transition-all">
        <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0" />
        <input
          type="text"
          value={currentSearch}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={isVi ? 'Tìm tên, email học viên...' : 'Search learner by name, email...'}
          className="w-full bg-transparent border-0 outline-none placeholder:text-slate-400 dark:placeholder:text-slate-500 p-0 text-xs focus:ring-0"
        />
        {currentSearch && (
          <button
            onClick={() => onSearchChange('')}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      <CustomSelect<string[]>
        mode="multiple"
        allowClear
        value={selectedStatuses}
        onChange={onStatusesChange}
        placeholder={isVi ? 'Trạng thái' : 'Status'}
        options={statusOptions}
        className="w-44"
      />

      <CustomSelect<string[]>
        mode="multiple"
        allowClear
        value={selectedPlans}
        onChange={onPlansChange}
        placeholder={isVi ? 'Gói học' : 'Plans'}
        options={planOptions}
        className="w-44"
      />
    </>
  )
}

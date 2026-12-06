// Thanh bộ lọc tài khoản quản trị đa chọn theo từ khóa, vai trò động từ RBAC và trạng thái.

import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Search, X } from 'lucide-react'
import { CustomSelect } from '@/components/custom.select'

interface AdminUserFilterBarProps {
  searchTerm: string
  onSearchChange: (val: string) => void
  selectedRoles: string[]
  onRolesChange: (vals: string[]) => void
  selectedStatuses: string[]
  onStatusesChange: (vals: string[]) => void
  availableRoles?: string[]
}

export function AdminUserFilterBar({
  searchTerm,
  onSearchChange,
  selectedRoles,
  onRolesChange,
  selectedStatuses,
  onStatusesChange,
  availableRoles = ['ADMIN', 'INSTRUCTOR'],
}: AdminUserFilterBarProps) {
  const { i18n } = useTranslation()
  const isVi = i18n.language === 'vi'

  const roleOptions = useMemo(() => {
    const uniqueRoles = Array.from(new Set(['ADMIN', 'INSTRUCTOR', ...availableRoles]))
    return uniqueRoles.map((roleName) => ({
      value: roleName,
      label:
        roleName === 'ADMIN'
          ? isVi
            ? 'Quản trị viên (ADMIN)'
            : 'Administrator (ADMIN)'
          : roleName === 'INSTRUCTOR'
            ? isVi
              ? 'Giảng viên (INSTRUCTOR)'
              : 'Instructor (INSTRUCTOR)'
            : roleName,
    }))
  }, [isVi, availableRoles])

  const statusOptions = useMemo(
    () => [
      { value: 'ACTIVE', label: isVi ? 'Đang hoạt động' : 'Active' },
      { value: 'INACTIVE', label: isVi ? 'Đã bị khóa' : 'Blocked' },
    ],
    [isVi],
  )

  return (
    <>
      <div className="flex items-center gap-2 w-full sm:w-72 h-10 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 text-xs text-slate-800 dark:text-slate-200 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20 transition-all">
        <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={isVi ? 'Tìm tên hoặc email...' : 'Search by name, email...'}
          className="w-full bg-transparent border-0 outline-none placeholder:text-slate-400 dark:placeholder:text-slate-500 p-0 text-xs focus:ring-0"
        />
        {searchTerm && (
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
        value={selectedRoles}
        onChange={onRolesChange}
        placeholder={isVi ? 'Vai trò' : 'Roles'}
        options={roleOptions}
        className="w-52"
      />

      <CustomSelect<string[]>
        mode="multiple"
        allowClear
        value={selectedStatuses}
        onChange={onStatusesChange}
        placeholder={isVi ? 'Trạng thái' : 'Status'}
        options={statusOptions}
        className="w-44"
      />
    </>
  )
}

// Thanh bộ lọc tài khoản quản trị theo từ khóa, vai trò động từ RBAC và trạng thái.

import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Search, X } from 'lucide-react'
import type { FilterRole, FilterStatus } from '@/features/users/helpers/admin.user.helper'
import { CustomSelect } from '@/components/custom.select'

interface AdminUserFilterBarProps {
  searchTerm: string
  onSearchChange: (val: string) => void
  selectedRole: FilterRole
  onRoleChange: (val: FilterRole) => void
  selectedStatus: FilterStatus
  onStatusChange: (val: FilterStatus) => void
  availableRoles?: string[]
}

export function AdminUserFilterBar({
  searchTerm,
  onSearchChange,
  selectedRole,
  onRoleChange,
  selectedStatus,
  onStatusChange,
  availableRoles = ['ADMIN', 'INSTRUCTOR'],
}: AdminUserFilterBarProps) {
  const { i18n } = useTranslation()
  const isVi = i18n.language === 'vi'

  const roleOptions = useMemo(() => {
    const uniqueRoles = Array.from(new Set(['ADMIN', 'INSTRUCTOR', ...availableRoles]))
    return [
      { value: 'ALL', label: isVi ? 'Tất cả vai trò' : 'All Roles' },
      ...uniqueRoles.map((roleName) => ({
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
      })),
    ]
  }, [isVi, availableRoles])

  const statusOptions = useMemo(
    () => [
      { value: 'ALL', label: isVi ? 'Tất cả trạng thái' : 'All Status' },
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

      <CustomSelect
        value={selectedRole}
        onChange={(val) => onRoleChange(val as FilterRole)}
        options={roleOptions}
        className="w-52"
      />

      <CustomSelect
        value={selectedStatus}
        onChange={(val) => onStatusChange(val as FilterStatus)}
        options={statusOptions}
        className="w-44"
      />
    </>
  )
}

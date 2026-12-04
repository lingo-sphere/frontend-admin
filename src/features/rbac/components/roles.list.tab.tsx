// Component giao diện danh sách vai trò phục vụ quản trị phân quyền.
import { useState, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Shield, Search, Users } from 'lucide-react'
import type { Role } from '@/types/api.types'
import { DataTable, type DataTableColumn } from '@/components/data.table'
import { TableRowActions, renderTableDate } from '@/components/table.row.actions'
import { useRolesQuery } from '@/features/rbac/hooks/use.rbac.query'
import { useDebounce } from '@/hooks/use.debounce'
import { toast } from '@/store/toast.store'
import { SYSTEM_ROLE_NAMES } from '@/features/rbac/utils/rbac.access'

interface RolesListTabProps {
  onOpenEditRole: (role: Role) => void
  onDeleteRole: (roleId: string) => Promise<void> | void
  isLoading?: boolean
}

export function RolesListTab({
  onOpenEditRole,
  onDeleteRole,
  isLoading = false,
}: RolesListTabProps) {
  const { i18n } = useTranslation()
  const isVi = i18n.language === 'vi'

  const [filterName, setFilterName] = useState('')
  const debouncedName = useDebounce(filterName, 300)
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [sortKey, setSortKey] = useState<string | null>(null)
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc' | null>(null)

  const queryParams = useMemo(() => {
    return {
      current: currentPage,
      pageSize,
      search: debouncedName.trim() || undefined,
    }
  }, [currentPage, pageSize, debouncedName])

  const { data, isLoading: isQueryLoading, refetch } = useRolesQuery(queryParams)

  const handleSearch = (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    setCurrentPage(1)
  }

  const handleResetFilters = async () => {
    setFilterName('')
    setSortKey(null)
    setSortOrder(null)
    setCurrentPage(1)
    await refetch()
    toast.success(isVi ? 'Đã đặt lại bộ lọc vai trò' : 'Role filters reset')
  }

  const sortedRoles = useMemo(() => {
    const list = data?.items || []
    if (!sortKey || !sortOrder) return list
    return [...list].sort((a, b) => {
      if (sortKey === 'name') {
        const comp = (a.name || '').localeCompare(b.name || '')
        return sortOrder === 'asc' ? comp : -comp
      }
      if (sortKey === 'permissions_count') {
        const countA = Array.isArray(a.permissions) ? a.permissions.length : 0
        const countB = Array.isArray(b.permissions) ? b.permissions.length : 0
        return sortOrder === 'asc' ? countA - countB : countB - countA
      }
      if (sortKey === 'user_count') {
        const countA = a.user_count ?? 0
        const countB = b.user_count ?? 0
        return sortOrder === 'asc' ? countA - countB : countB - countA
      }
      if (sortKey === 'created_at') {
        const timeA = new Date(a.created_at || '').getTime()
        const timeB = new Date(b.created_at || '').getTime()
        return sortOrder === 'asc' ? timeA - timeB : timeB - timeA
      }
      if (sortKey === 'updated_at') {
        const timeA = new Date(a.updated_at || '').getTime()
        const timeB = new Date(b.updated_at || '').getTime()
        return sortOrder === 'asc' ? timeA - timeB : timeB - timeA
      }
      return 0
    })
  }, [data?.items, sortKey, sortOrder])

  const columns: DataTableColumn<Role>[] = [
    {
      key: 'name',
      title: isVi ? 'Tên Vai Trò (Role)' : 'Role Name',
      minWidth: 220,
      sortable: true,
      render: (role) => (
        <button
          type="button"
          onClick={() => onOpenEditRole(role)}
          className="flex items-center gap-3 text-left group cursor-pointer"
        >
          <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center border border-blue-200 dark:border-blue-500/20 group-hover:bg-blue-600 group-hover:text-white transition-colors shrink-0">
            <Shield className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-900 dark:text-slate-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                {role.name}
              </span>
              {SYSTEM_ROLE_NAMES.has(role.name) && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-500/20">
                  {isVi ? 'Hệ thống' : 'System'}
                </span>
              )}
              {role.is_active ? (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/20">
                  {isVi ? 'Hoạt động' : 'Active'}
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-500 border border-slate-200 dark:border-slate-700">
                  {isVi ? 'Tắt' : 'Disabled'}
                </span>
              )}
            </div>
            {role.description && (
              <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1 mt-0.5" title={role.description}>
                {role.description}
              </p>
            )}
          </div>
        </button>
      ),
    },
    {
      key: 'user_count',
      title: isVi ? 'Số Tài Khoản' : 'Users',
      width: '150px',
      align: 'center',
      sortable: true,
      render: (role) => {
        const count = role.user_count ?? 0
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/20">
            <Users className="w-3.5 h-3.5" />
            <span>
              {count} {isVi ? 'tài khoản' : 'users'}
            </span>
          </span>
        )
      },
    },
    {
      key: 'permissions_count',
      title: isVi ? 'Quyền Hạn (Permissions)' : 'Permissions',
      width: '180px',
      align: 'center',
      sortable: true,
      render: (role) => {
        const count = Array.isArray(role.permissions) ? role.permissions.length : 0
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-500/20">
            {count} {isVi ? 'quyền hạn' : 'permissions'}
          </span>
        )
      },
    },
    {
      key: 'created_at',
      title: isVi ? 'Ngày Tạo' : 'Created At',
      align: 'center',
      width: 150,
      minWidth: 150,
      sortable: true,
      render: (role) => renderTableDate(role.created_at),
    },
    {
      key: 'updated_at',
      title: isVi ? 'Ngày Cập Nhật' : 'Updated At',
      align: 'center',
      width: 170,
      minWidth: 170,
      sortable: true,
      render: (role) => renderTableDate(role.updated_at),
    },
    {
      key: 'actions',
      title: isVi ? 'Thao Tác' : 'Actions',
      width: '100px',
      align: 'center',
      render: (role) => (
        <TableRowActions
          onEdit={() => onOpenEditRole(role)}
          onDelete={
            SYSTEM_ROLE_NAMES.has(role.name) || (role.user_count ?? 0) > 0
              ? undefined
              : () => onDeleteRole(role._id)
          }
          deleteTitle={isVi ? 'Xóa vai trò này?' : 'Delete this role?'}
          deleteDescription={
            isVi
              ? 'Hành động này không thể hoàn tác.'
              : 'This action cannot be undone.'
          }
        />
      ),
    },
  ]

  const filterSlot = (
    <form onSubmit={handleSearch} className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
      <div className="relative flex-1 sm:w-72">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={filterName}
          onChange={(e) => setFilterName(e.target.value)}
          placeholder={isVi ? 'Tìm kiếm vai trò theo tên...' : 'Search roles by name...'}
          className="w-full h-9 pl-9 pr-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 transition-all"
        />
      </div>
      <button
        type="submit"
        className="h-9 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition-colors cursor-pointer"
      >
        {isVi ? 'Tìm kiếm' : 'Search'}
      </button>
    </form>
  )

  return (
    <DataTable<Role>
      columns={columns}
      data={sortedRoles}
      rowKey={(r) => r._id}
      isLoading={isLoading || isQueryLoading}
      emptyText={isVi ? 'Không tìm thấy vai trò nào phù hợp' : 'No matching roles found'}
      sortKey={sortKey}
      sortOrder={sortOrder}
      onSortChange={(k, o) => {
        setSortKey(k)
        setSortOrder(o)
        setCurrentPage(1)
      }}
      filterSlot={filterSlot}
      onResetFilters={handleResetFilters}
      pagination={{
        currentPage,
        pageSize,
        totalItems: data?.total || 0,
        onPageChange: setCurrentPage,
        onPageSizeChange: (size) => {
          setPageSize(size)
          setCurrentPage(1)
        },
      }}
    />
  )
}

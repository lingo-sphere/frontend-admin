// Component tổng hợp tab gán vai trò cho thành viên gồm thống kê trực tiếp, danh sách tài khoản và bảng phân quyền.

import { useMemo } from 'react'
import { KeyRound, ShieldCheck, Users } from 'lucide-react'
import type { Role, UserProfile } from '@/types/api.types'
import { StatCard } from '@/components/stat.card'
import { isStaffRole } from '@/features/rbac/utils/rbac.access'
import { AssignRoleMemberList } from '@/features/rbac/components/assign.role.member.list'
import { AssignRolePanel } from '@/features/rbac/components/assign.role.panel'

interface AssignRoleTabProps {
  users: UserProfile[]
  userSearch: string
  onUserSearchChange: (val: string) => void
  selectedUser: UserProfile | null
  onSelectUser: (user: UserProfile) => void
  onClearSelection: () => void
  roles: Role[]
  assignRoleName: string
  onRoleNameChange: (role: string) => void
  onAssignRole: (e: React.FormEvent) => void
  isAssigning: boolean
  isUsersLoading?: boolean
  isRolesLoading?: boolean
}

export function AssignRoleTab({
  users,
  userSearch,
  onUserSearchChange,
  selectedUser,
  onSelectUser,
  onClearSelection,
  roles,
  assignRoleName,
  onRoleNameChange,
  onAssignRole,
  isAssigning,
  isUsersLoading = false,
  isRolesLoading = false,
}: AssignRoleTabProps) {
  const stats = useMemo(() => {
    const staffCount = users.filter((u) => isStaffRole(u.role)).length
    const activeRolesCount = roles.filter((r) => r.is_active !== false).length
    const learnerCount = Math.max(0, users.length - staffCount)
    return {
      totalUsers: users.length,
      staffCount,
      learnerCount,
      activeRolesCount,
      totalRolesCount: roles.length,
    }
  }, [users, roles])

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          title="Thành viên hiển thị"
          value={stats.totalUsers}
          subtitle={
            userSearch.trim()
              ? `Khớp với từ khóa "${userSearch.trim()}"`
              : `${stats.learnerCount} học viên · ${stats.staffCount} nhân sự`
          }
          icon={Users}
          color="indigo"
          loading={isUsersLoading && users.length === 0}
        />

        <StatCard
          title="Nhân sự quản trị & giảng dạy"
          value={stats.staffCount}
          subtitle="Tài khoản giữ vai trò nội bộ & giảng viên"
          icon={ShieldCheck}
          color="blue"
          loading={isUsersLoading && users.length === 0}
        />

        <StatCard
          title="Vai trò đang hoạt động"
          value={stats.activeRolesCount}
          subtitle={`Trên tổng số ${stats.totalRolesCount} vai trò đã cấu hình`}
          icon={KeyRound}
          color="emerald"
          loading={isRolesLoading && roles.length === 0}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7">
          <AssignRoleMemberList
            users={users}
            roles={roles}
            userSearch={userSearch}
            onUserSearchChange={onUserSearchChange}
            selectedUser={selectedUser}
            onSelectUser={onSelectUser}
            isLoading={isUsersLoading}
          />
        </div>

        <div className="lg:col-span-5">
          <AssignRolePanel
            selectedUser={selectedUser}
            onClearSelection={onClearSelection}
            roles={roles}
            assignRoleName={assignRoleName}
            onRoleNameChange={onRoleNameChange}
            onAssignRole={onAssignRole}
            isAssigning={isAssigning}
            isRolesLoading={isRolesLoading}
          />
        </div>
      </div>
    </div>
  )
}

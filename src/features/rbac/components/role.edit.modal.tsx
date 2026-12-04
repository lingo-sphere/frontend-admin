// Modal tạo mới và chỉnh sửa vai trò người dùng cùng phân quyền hạn tập trung theo Role.

import { useState, useMemo, useEffect } from 'react'
import { X, Search, ShieldCheck, AlertTriangle, Users } from 'lucide-react'
import type { Role, Permission } from '@/types/api.types'
import { RoleModulePermissionGroup } from '@/features/rbac/components/role.module.permission.group'
import {
  isAdminOnlyPermission,
  isEssentialAdminPermission,
  SYSTEM_ROLE_NAMES,
} from '@/features/rbac/utils/rbac.access'

interface RoleEditModalProps {
  isOpen: boolean
  onClose: () => void
  editingRole: Role | null
  allPermissions: Permission[]
  onSave: (payload: {
    name: string
    description: string
    permissions: string[]
    is_active: boolean
  }) => Promise<void>
  isSubmitting: boolean
}

export function RoleEditModal({
  isOpen,
  onClose,
  editingRole,
  allPermissions,
  onSave,
  isSubmitting,
}: RoleEditModalProps) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [isActive, setIsActive] = useState(true)
  const [selectedPermIds, setSelectedPermIds] = useState<string[]>([])
  const [initialPermIds, setInitialPermIds] = useState<string[]>([])
  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>({})
  const [permFilter, setPermFilter] = useState('')

  const isAdminRole = name.trim().toUpperCase() === 'ADMIN'
  const isSystemRole = Boolean(editingRole && SYSTEM_ROLE_NAMES.has(editingRole.name))
  const affectedUserCount = editingRole?.user_count ?? 0

  const assignablePermissions = useMemo(() => {
    const activePerms = allPermissions.filter((p) => p.is_active !== false)
    if (isAdminRole) return activePerms
    return activePerms.filter((p) => !isAdminOnlyPermission(p.method, p.api_path))
  }, [allPermissions, isAdminRole])

  const assignableIdSet = useMemo(
    () => new Set(assignablePermissions.map((p) => p._id)),
    [assignablePermissions],
  )

  useEffect(() => {
    if (editingRole) {
      setName(editingRole.name || '')
      setDescription(editingRole.description || '')
      setIsActive(editingRole.is_active !== false)
      const ids = Array.from(
        new Set(
          (editingRole.permissions || [])
            .map((p) => (typeof p === 'string' ? p : p._id))
            .filter(Boolean),
        ),
      )
      setSelectedPermIds(ids)
      setInitialPermIds(ids)
    } else {
      setName('')
      setDescription('')
      setIsActive(true)
      setSelectedPermIds([])
      setInitialPermIds([])
    }
    setPermFilter('')
  }, [editingRole, isOpen])

  const groupedPermissions = useMemo(() => {
    const map: Record<string, Permission[]> = {}
    for (const perm of assignablePermissions) {
      const mod = (perm.module || 'GENERAL').toUpperCase()
      if (!map[mod]) map[mod] = []
      map[mod].push(perm)
    }
    return map
  }, [assignablePermissions])

  const moduleNames = useMemo(
    () => Object.keys(groupedPermissions).sort(),
    [groupedPermissions],
  )

  useEffect(() => {
    if (isOpen) {
      const initialExpanded: Record<string, boolean> = {}
      moduleNames.forEach((mod) => {
        initialExpanded[mod] = true
      })
      setExpandedModules(initialExpanded)
    }
  }, [isOpen, moduleNames])

  const visibleSelectedIds = useMemo(
    () => selectedPermIds.filter((id) => assignableIdSet.has(id)),
    [selectedPermIds, assignableIdSet],
  )

  const changeStats = useMemo(() => {
    const initialSet = new Set(initialPermIds.filter((id) => assignableIdSet.has(id)))
    const currentSet = new Set(visibleSelectedIds)
    let added = 0
    let removed = 0
    for (const id of currentSet) {
      if (!initialSet.has(id)) added++
    }
    for (const id of initialSet) {
      if (!currentSet.has(id)) removed++
    }
    const metaChanged = editingRole
      ? name.trim().toUpperCase() !== (editingRole.name || '').trim().toUpperCase() ||
        description.trim() !== (editingRole.description || '').trim() ||
        isActive !== (editingRole.is_active !== false)
      : Boolean(name.trim() || description.trim() || visibleSelectedIds.length > 0)

    return {
      added,
      removed,
      hasUnsavedChanges: metaChanged || added > 0 || removed > 0,
    }
  }, [initialPermIds, visibleSelectedIds, assignableIdSet, editingRole, name, description, isActive])

  if (!isOpen) return null

  const toggleModuleExpand = (mod: string) => {
    setExpandedModules((prev) => ({ ...prev, [mod]: !prev[mod] }))
  }

  const handleTogglePerm = (permId: string) => {
    const targetPerm = assignablePermissions.find((p) => p._id === permId)
    if (!targetPerm) return
    if (isAdminRole && isEssentialAdminPermission(targetPerm.method, targetPerm.api_path)) {
      return
    }
    setSelectedPermIds((prev) =>
      prev.includes(permId) ? prev.filter((id) => id !== permId) : [...prev, permId],
    )
  }

  const handleToggleModuleAll = (mod: string, currentChecked: boolean) => {
    const modPerms = (groupedPermissions[mod] || []).filter(
      (p) => !(isAdminRole && isEssentialAdminPermission(p.method, p.api_path)),
    )
    const modPermIds = modPerms.map((p) => p._id)

    if (currentChecked) {
      setSelectedPermIds((prev) => prev.filter((id) => !modPermIds.includes(id)))
    } else {
      setSelectedPermIds((prev) => Array.from(new Set([...prev, ...modPermIds])))
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const allowedPermIds = Array.from(new Set(visibleSelectedIds))
    await onSave({
      name: name.trim().toUpperCase(),
      description: description.trim(),
      permissions: allowedPermIds,
      is_active: isActive,
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 animate-modal-backdrop">
      <div
        className="w-full max-w-4xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden my-auto flex flex-col h-[85vh] max-h-[850px] animate-modal-content"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  {editingRole ? `Cập nhật Role: ${editingRole.name}` : 'Tạo mới Role'}
                </h3>
                {changeStats.hasUnsavedChanges && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300 border border-amber-300/70 dark:border-amber-500/30">
                    Có thay đổi chưa lưu
                    {(changeStats.added > 0 || changeStats.removed > 0) && (
                      <span>
                        ({changeStats.added > 0 ? `+${changeStats.added}` : ''}
                        {changeStats.added > 0 && changeStats.removed > 0 ? ' / ' : ''}
                        {changeStats.removed > 0 ? `-${changeStats.removed}` : ''})
                      </span>
                    )}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Cấu hình quyền tập trung theo Role — mọi tài khoản thuộc Role này sẽ tự động kế thừa
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0 overflow-hidden">
          <div className="flex-1 overflow-y-auto p-6 space-y-5">
            {editingRole && (
              <div className="flex items-start gap-3 p-3.5 rounded-xl bg-amber-50/90 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 text-amber-900 dark:text-amber-200 text-xs">
                <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <p className="font-bold flex items-center gap-1.5">
                    <span>Ảnh hưởng phạm vi toàn Role</span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.2 rounded-full bg-amber-200/70 dark:bg-amber-500/20 text-[10px] font-bold">
                      <Users className="w-3 h-3" />
                      {affectedUserCount} tài khoản
                    </span>
                  </p>
                  <p className="text-[11px] opacity-90 leading-relaxed">
                    Mọi thay đổi Permission của vai trò <strong>{editingRole.name}</strong> sẽ có hiệu lực ngay lập tức đối với tất cả {affectedUserCount} tài khoản thuộc vai trò này ở cả Backend và giao diện sau khi lưu.
                  </p>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                  <span className="text-rose-500">*</span> Tên Role
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={name}
                    readOnly={isSystemRole}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="VD: CONTENT_EDITOR, TEACHING_ASSISTANT"
                    required
                    className={`w-full h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold uppercase focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all placeholder:text-slate-400 placeholder:normal-case ${
                      isSystemRole
                        ? 'bg-slate-100 dark:bg-slate-800/70 text-slate-500 dark:text-slate-400 cursor-not-allowed'
                        : 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100'
                    }`}
                  />
                  {name && !isSystemRole && (
                    <button
                      type="button"
                      onClick={() => setName('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-1.5 flex flex-col justify-between">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Trạng thái
                </label>
                <div className="flex items-center gap-3 h-10">
                  <button
                    type="button"
                    onClick={() => setIsActive(!isActive)}
                    disabled={editingRole?.name === 'ADMIN'}
                    className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      editingRole?.name === 'ADMIN' ? 'cursor-not-allowed opacity-70' : 'cursor-pointer'
                    } ${isActive ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-700'}`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                        isActive ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                      isActive
                        ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/20'
                        : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400 border border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {isActive ? 'ACTIVE' : 'INACTIVE'}
                  </span>
                </div>
              </div>

              <div className="md:col-span-2 space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                  <span className="text-rose-500">*</span> Miêu tả
                </label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="VD: Quản lý khóa học, bài tập luyện tập và chấm điểm học viên"
                  required
                  className="w-full h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all placeholder:text-slate-400"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    Danh mục Quyền hạn{' '}
                    <span className="text-xs font-normal text-slate-500">
                      {isAdminRole
                        ? 'Toàn bộ quyền hệ thống (quyền quản trị RBAC thiết yếu được bảo vệ)'
                        : 'Chỉ hiển thị các quyền nghiệp vụ hợp lệ được phép cấp cho vai trò này'}
                    </span>
                  </h4>
                  <p className="text-xs text-blue-600 dark:text-blue-400 font-semibold">
                    Đã chọn {visibleSelectedIds.length} / {assignablePermissions.length} quyền khả dụng
                  </p>
                </div>

                <div className="relative w-full sm:w-64">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={permFilter}
                    onChange={(e) => setPermFilter(e.target.value)}
                    placeholder="Lọc nhanh quyền / API..."
                    className="w-full h-8 pl-8 pr-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="space-y-3 rounded-xl border border-slate-200 dark:border-slate-800 p-2 bg-slate-50/50 dark:bg-slate-950/40">
                {moduleNames.map((mod) => (
                  <RoleModulePermissionGroup
                    key={mod}
                    moduleName={mod}
                    modulePermissions={groupedPermissions[mod] || []}
                    selectedPermIds={visibleSelectedIds}
                    isExpanded={expandedModules[mod] !== false}
                    permFilter={permFilter}
                    isAdminRole={isAdminRole}
                    onToggleExpand={() => toggleModuleExpand(mod)}
                    onToggleModuleAll={(currentChecked) =>
                      handleToggleModuleAll(mod, currentChecked)
                    }
                    onTogglePerm={handleTogglePerm}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/90 backdrop-blur-xs shrink-0 gap-3 flex-wrap">
            <div className="flex items-center gap-2.5 text-xs text-slate-500 dark:text-slate-400">
              <span>
                Đã chọn <strong className="text-blue-600 dark:text-blue-400">{visibleSelectedIds.length}</strong> /{' '}
                {assignablePermissions.length} quyền
              </span>
              {changeStats.hasUnsavedChanges && (
                <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                  • Thay đổi chưa được lưu
                </span>
              )}
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="h-9.5 px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={isSubmitting || (Boolean(editingRole) && !changeStats.hasUnsavedChanges)}
                className="h-9.5 px-5 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-bold text-white shadow-md shadow-blue-600/30 transition-all flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {isSubmitting ? 'Đang lưu...' : editingRole ? 'Lưu cấu hình Role' : 'Tạo mới Role'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}

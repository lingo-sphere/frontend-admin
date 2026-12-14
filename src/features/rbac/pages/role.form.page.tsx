// Trang toàn màn hình tạo mới và cập nhật vai trò cùng ma trận phân quyền tập trung theo phân hệ.

import { useState, useMemo, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronLeft, ShieldAlert, Shield } from 'lucide-react'
import type { Permission } from '@/types/api.types'
import { toast } from '@/store/toast.store'
import { StickyFormActionBar } from '@/components/sticky.form.action.bar'
import { RoleInfoPanel, type RoleMethodBreakdown } from '@/features/rbac/components/role.info.panel'
import { RoleModuleSidebar } from '@/features/rbac/components/role.module.sidebar'
import { RoleModuleFilterBar } from '@/features/rbac/components/role.module.filter.bar'
import {
  RoleModulePermissionGroup,
  type PermissionSelectionFilter,
} from '@/features/rbac/components/role.module.permission.group'
import {
  useAllPermissionsQuery,
  useRoleByIdQuery,
  useCreateRoleMutation,
  useUpdateRoleMutation,
} from '@/features/rbac/hooks/use.rbac.query'
import {
  isAdminOnlyPermission,
  isEssentialAdminPermission,
  SYSTEM_ROLE_NAMES,
} from '@/features/rbac/utils/rbac.access'
import { RBAC_MODULE_LABELS } from '@/features/rbac/constants/rbac.constants'
import { getRbacModuleMeta } from '@/features/rbac/constants/rbac.module.meta'
import { tUi, useUiLanguage } from '@/i18n/ui.text'

interface RoleFormPageProps {
  editRoleId?: string
}

export function RoleFormPage({ editRoleId }: RoleFormPageProps) {
  useUiLanguage()
  const navigate = useNavigate()
  const isEditing = Boolean(editRoleId)

  const {
    data: editingRole,
    isLoading: isRoleLoading,
    isError: isRoleError,
  } = useRoleByIdQuery(editRoleId)
  const { data: allPermissions = [], isLoading: isPermsLoading } = useAllPermissionsQuery(true)

  const createRoleMutation = useCreateRoleMutation()
  const updateRoleMutation = useUpdateRoleMutation()
  const isSubmitting = createRoleMutation.isPending || updateRoleMutation.isPending

  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [isActive, setIsActive] = useState(true)
  const [selectedPermIds, setSelectedPermIds] = useState<string[]>([])
  const [initialPermIds, setInitialPermIds] = useState<string[]>([])
  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>({})
  const [permFilter, setPermFilter] = useState('')
  const [methodFilter, setMethodFilter] = useState<string>('ALL')
  const [selectionFilter, setSelectionFilter] = useState<PermissionSelectionFilter>('ALL')
  const [activeModuleFilter, setActiveModuleFilter] = useState<string>('ALL')

  const isAdminRole = name.trim().toUpperCase() === 'ADMIN'
  const isSystemRole = Boolean(editingRole && SYSTEM_ROLE_NAMES.has(editingRole.name))
  const affectedUserCount = editingRole?.user_count ?? 0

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
    } else if (!isEditing) {
      setName('')
      setDescription('')
      setIsActive(true)
      setSelectedPermIds([])
      setInitialPermIds([])
    }
  }, [editingRole, isEditing])

  const assignablePermissions = useMemo(() => {
    const activePerms = allPermissions.filter((p) => p.is_active !== false)
    if (isAdminRole) return activePerms
    return activePerms.filter((p) => !isAdminOnlyPermission(p.method, p.api_path))
  }, [allPermissions, isAdminRole])

  const assignableIdSet = useMemo(
    () => new Set(assignablePermissions.map((p) => p._id)),
    [assignablePermissions],
  )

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

  const effectiveSelectedIds = useMemo(() => {
    const filtered = selectedPermIds.filter((id) => assignableIdSet.has(id))
    if (!isAdminRole) return filtered
    const essentialIds = assignablePermissions
      .filter((p) => isEssentialAdminPermission(p.method, p.api_path))
      .map((p) => p._id)
    return Array.from(new Set([...filtered, ...essentialIds]))
  }, [selectedPermIds, assignableIdSet, isAdminRole, assignablePermissions])

  const effectiveSelectedSet = useMemo(
    () => new Set(effectiveSelectedIds),
    [effectiveSelectedIds],
  )

  const moduleSummaries = useMemo(
    () =>
      moduleNames.map((mod) => {
        const list = groupedPermissions[mod] || []
        const selectedCount = list.filter((p) => effectiveSelectedSet.has(p._id)).length
        return {
          moduleName: mod,
          selectedCount,
          totalCount: list.length,
        }
      }),
    [moduleNames, groupedPermissions, effectiveSelectedSet],
  )

  const grantedModuleCount = useMemo(
    () => moduleSummaries.filter((m) => m.selectedCount > 0).length,
    [moduleSummaries],
  )

  const methodBreakdown = useMemo<RoleMethodBreakdown>(() => {
    const breakdown: RoleMethodBreakdown = { GET: 0, POST: 0, PUT_PATCH: 0, DELETE: 0 }
    for (const perm of assignablePermissions) {
      if (!effectiveSelectedSet.has(perm._id)) continue
      const method = (perm.method || 'GET').toUpperCase()
      if (method === 'POST') breakdown.POST++
      else if (method === 'PUT' || method === 'PATCH') breakdown.PUT_PATCH++
      else if (method === 'DELETE') breakdown.DELETE++
      else breakdown.GET++
    }
    return breakdown
  }, [assignablePermissions, effectiveSelectedSet])

  const displayedModuleNames = useMemo(
    () =>
      activeModuleFilter === 'ALL'
        ? moduleNames
        : moduleNames.filter((mod) => mod === activeModuleFilter),
    [moduleNames, activeModuleFilter],
  )

  const matchedPermissionCount = useMemo(() => {
    const q = permFilter.trim().toLowerCase()
    let count = 0
    for (const mod of displayedModuleNames) {
      const modLabel = (RBAC_MODULE_LABELS[mod] || '').toLowerCase()
      const shortLabel = getRbacModuleMeta(mod).shortLabel.toLowerCase()
      const modLower = mod.toLowerCase()
      for (const p of groupedPermissions[mod] || []) {
        const isChecked = effectiveSelectedSet.has(p._id)
        if (methodFilter !== 'ALL' && (p.method || 'GET').toUpperCase() !== methodFilter) continue
        if (selectionFilter === 'SELECTED' && !isChecked) continue
        if (selectionFilter === 'UNSELECTED' && isChecked) continue
        if (q) {
          const matchesQuery =
            p.name.toLowerCase().includes(q) ||
            (p.api_path || '').toLowerCase().includes(q) ||
            (p.description || '').toLowerCase().includes(q) ||
            modLower.includes(q) ||
            shortLabel.includes(q) ||
            modLabel.includes(q)
          if (!matchesQuery) continue
        }
        count++
      }
    }
    return count
  }, [
    displayedModuleNames,
    groupedPermissions,
    effectiveSelectedSet,
    methodFilter,
    selectionFilter,
    permFilter,
  ])

  const changeStats = useMemo(() => {
    const initialSet = new Set(initialPermIds.filter((id) => assignableIdSet.has(id)))
    if (isAdminRole) {
      for (const p of assignablePermissions) {
        if (isEssentialAdminPermission(p.method, p.api_path)) {
          initialSet.add(p._id)
        }
      }
    }
    const currentSet = new Set(effectiveSelectedIds)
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
      : Boolean(name.trim() || description.trim() || effectiveSelectedIds.length > 0)

    return {
      added,
      removed,
      hasUnsavedChanges: metaChanged || added > 0 || removed > 0,
    }
  }, [
    initialPermIds,
    effectiveSelectedIds,
    assignableIdSet,
    assignablePermissions,
    isAdminRole,
    editingRole,
    name,
    description,
    isActive,
  ])

  const handleModuleSelect = (mod: string) => {
    setActiveModuleFilter(mod)
    if (mod !== 'ALL') {
      setExpandedModules((prev) => ({ ...prev, [mod]: true }))
    }
  }

  const toggleModuleExpand = (mod: string) => {
    setExpandedModules((prev) => ({
      ...prev,
      [mod]: prev[mod] === undefined ? false : !prev[mod],
    }))
  }

  const handleExpandAll = (expand: boolean) => {
    const next: Record<string, boolean> = {}
    for (const mod of moduleNames) {
      next[mod] = expand
    }
    setExpandedModules(next)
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

  const handleToggleModuleReadOnly = (mod: string) => {
    const getPermIds = (groupedPermissions[mod] || [])
      .filter(
        (p) =>
          (p.method || 'GET').toUpperCase() === 'GET' &&
          !(isAdminRole && isEssentialAdminPermission(p.method, p.api_path)),
      )
      .map((p) => p._id)

    if (getPermIds.length === 0) return

    const allGetChecked = getPermIds.every((id) => effectiveSelectedSet.has(id))
    if (allGetChecked) {
      setSelectedPermIds((prev) => prev.filter((id) => !getPermIds.includes(id)))
    } else {
      setSelectedPermIds((prev) => Array.from(new Set([...prev, ...getPermIds])))
    }
  }

  const handleResetChanges = () => {
    if (!editingRole) return
    setName(editingRole.name || '')
    setDescription(editingRole.description || '')
    setIsActive(editingRole.is_active !== false)
    setSelectedPermIds(initialPermIds)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const cleanName = name.trim().toUpperCase()
    if (!cleanName) {
      toast.error(tUi('Vui lòng nhập tên vai trò'))
      return
    }
    if (!description.trim()) {
      toast.error(tUi('Vui lòng nhập miêu tả cho vai trò'))
      return
    }

    const payload = {
      name: cleanName,
      description: description.trim(),
      permissions: Array.from(new Set(effectiveSelectedIds)),
      is_active: isActive,
    }

    try {
      if (isEditing && editRoleId) {
        await updateRoleMutation.mutateAsync({ id: editRoleId, payload })
        toast.success(tUi('Đã cập nhật vai trò {{v0}} thành công!', { v0: cleanName }))
      } else {
        await createRoleMutation.mutateAsync(payload)
        toast.success(tUi('Đã tạo vai trò {{v0}} mới thành công!', { v0: cleanName }))
      }
      navigate('/roles')
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : tUi('Lưu vai trò thất bại')
      toast.error(msg)
    }
  }

  if ((isEditing && isRoleLoading) || isPermsLoading) {
    return (
      <div className="space-y-5 animate-pulse">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-slate-200 dark:bg-slate-800" />
          <div className="space-y-2">
            <div className="h-6 w-64 rounded-lg bg-slate-200 dark:bg-slate-800" />
            <div className="h-3.5 w-96 rounded bg-slate-200 dark:bg-slate-800" />
          </div>
        </div>
        <div className="h-44 rounded-3xl bg-slate-200/70 dark:bg-slate-800/70" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-4 xl:col-span-3 h-[480px] rounded-3xl bg-slate-200/70 dark:bg-slate-800/70" />
          <div className="lg:col-span-8 xl:col-span-9 h-[480px] rounded-3xl bg-slate-200/70 dark:bg-slate-800/70" />
        </div>
      </div>
    )
  }

  if (isEditing && (isRoleError || !editingRole)) {
    return (
      <div className="max-w-xl mx-auto py-16 text-center space-y-4">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center">
          <ShieldAlert className="w-7 h-7" />
        </div>
        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
          {tUi('Không tìm thấy vai trò cần chỉnh sửa')}
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {tUi('Vai trò này có thể đã bị xóa hoặc mã định danh không hợp lệ.')}
        </p>
        <button
          type="button"
          onClick={() => navigate('/roles')}
          className="inline-flex items-center gap-2 h-10 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>{tUi('Quay lại danh sách Vai trò')}</span>
        </button>
      </div>
    )
  }

  const allExpanded = moduleNames.every((mod) => expandedModules[mod] !== false)
  const isFocusedMode = activeModuleFilter !== 'ALL'

  return (
    <div className="w-full space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <button
            type="button"
            onClick={() => navigate('/roles')}
            className="p-2.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer shadow-xs"
            title={tUi('Quay lại danh sách Vai trò')}
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-indigo-600 to-violet-500 text-white flex items-center justify-center shadow-md shadow-indigo-500/25 shrink-0">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
                {isEditing ? tUi('Cấu Hình Vai Trò: {{v0}}', { v0: editingRole?.name }) : tUi('Tạo Vai Trò Mới')}
              </h1>
              {changeStats.hasUnsavedChanges && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300 border border-amber-300/70 dark:border-amber-500/30">
                  {tUi('Có thay đổi chưa lưu')}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {isAdminRole
                ? tUi('Toàn bộ quyền hệ thống — các quyền quản trị RBAC thiết yếu được khóa bảo vệ cho ADMIN')
                : tUi('Phân quyền tập trung theo phân hệ nghiệp vụ — chọn phân hệ bên trái để cấu hình nhanh từng nhóm API')}
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <RoleInfoPanel
          name={name}
          description={description}
          isActive={isActive}
          isEditing={isEditing}
          isSystemRole={isSystemRole}
          isAdminRole={isAdminRole}
          affectedUserCount={affectedUserCount}
          selectedCount={effectiveSelectedIds.length}
          totalAssignableCount={assignablePermissions.length}
          grantedModuleCount={grantedModuleCount}
          totalModuleCount={moduleSummaries.length}
          methodBreakdown={methodBreakdown}
          addedCount={changeStats.added}
          removedCount={changeStats.removed}
          hasUnsavedChanges={changeStats.hasUnsavedChanges}
          onNameChange={setName}
          onDescriptionChange={setDescription}
          onToggleActive={() => setIsActive((prev) => !prev)}
          onResetChanges={handleResetChanges}
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-4 xl:col-span-3 lg:sticky lg:top-[84px]">
            <RoleModuleSidebar
              activeModuleFilter={activeModuleFilter}
              selectedCount={effectiveSelectedIds.length}
              totalAssignableCount={assignablePermissions.length}
              moduleSummaries={moduleSummaries}
              onModuleFilterChange={handleModuleSelect}
            />
          </div>

          <div className="lg:col-span-8 xl:col-span-9 space-y-4">
            <RoleModuleFilterBar
              permFilter={permFilter}
              methodFilter={methodFilter}
              selectionFilter={selectionFilter}
              showExpandToggle={!isFocusedMode}
              allExpanded={allExpanded}
              matchedCount={matchedPermissionCount}
              onPermFilterChange={setPermFilter}
              onMethodFilterChange={setMethodFilter}
              onSelectionFilterChange={setSelectionFilter}
              onToggleExpandAll={() => handleExpandAll(!allExpanded)}
            />

            <div className="space-y-3.5">
              {matchedPermissionCount === 0 ? (
                <div className="p-12 rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-center space-y-3">
                  <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                    {tUi('Không có quyền nào khớp với bộ lọc hiện tại')}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {tUi('Thử xóa từ khóa tìm kiếm, đổi HTTP Method hoặc chuyển về chế độ Tất cả phân hệ.')}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setPermFilter('')
                      setMethodFilter('ALL')
                      setSelectionFilter('ALL')
                      setActiveModuleFilter('ALL')
                    }}
                    className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white cursor-pointer"
                  >
                    {tUi('Đặt lại bộ lọc')}
                  </button>
                </div>
              ) : (
                displayedModuleNames.map((mod) => (
                  <RoleModulePermissionGroup
                    key={mod}
                    moduleName={mod}
                    modulePermissions={groupedPermissions[mod] || []}
                    selectedPermIds={effectiveSelectedIds}
                    isExpanded={expandedModules[mod] !== false}
                    isFocusedMode={isFocusedMode}
                    permFilter={permFilter}
                    methodFilter={methodFilter}
                    selectionFilter={selectionFilter}
                    isAdminRole={isAdminRole}
                    onToggleExpand={() => toggleModuleExpand(mod)}
                    onToggleModuleAll={(currentChecked) =>
                      handleToggleModuleAll(mod, currentChecked)
                    }
                    onToggleModuleReadOnly={() => handleToggleModuleReadOnly(mod)}
                    onTogglePerm={handleTogglePerm}
                  />
                ))
              )}
            </div>
          </div>
        </div>

        <StickyFormActionBar
          title={name.trim().toUpperCase() || (isEditing ? editingRole?.name : tUi('Vai trò mới'))}
          statusText={isEditing ? tUi('Đang cấu hình vai trò:') : tUi('Đang tạo vai trò:')}
          badgeText={tUi('{{v0}} / {{v1}} quyền', { v0: effectiveSelectedIds.length, v1: assignablePermissions.length })}
          cancelText={tUi('Quay Lại')}
          saveText={isEditing ? tUi('Lưu Cấu Hình Role') : tUi('Tạo Vai Trò Mới')}
          savingText={tUi('Đang lưu...')}
          isSubmitting={isSubmitting}
          disabled={isEditing && !changeStats.hasUnsavedChanges}
          onCancel={() => navigate('/roles')}
        />
      </form>
    </div>
  )
}

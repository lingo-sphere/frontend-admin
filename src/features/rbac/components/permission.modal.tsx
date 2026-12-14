// Modal cập nhật thông tin hiển thị và trạng thái quyền hạn RBAC (khóa contract method và api_path từ Backend).

import { useState, useEffect, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { X, KeyRound, Lock } from 'lucide-react'
import type { Permission } from '@/types/api.types'
import { CustomSelect } from '@/components/custom.select'
import { RBAC_MODULES, RBAC_MODULE_LABELS } from '@/features/rbac/constants/rbac.constants'
import { isEssentialAdminPermission } from '@/features/rbac/utils/rbac.access'
import type { UpdatePermissionPayload } from '@/features/rbac/services/role.service'
import { tUi, useUiLanguage } from '@/i18n/ui.text'
import { ViewportOverlay } from '@/components/viewport.overlay'

interface PermissionModalProps {
  isOpen: boolean
  onClose: () => void
  editingPerm: Permission | null
  onSave: (payload: UpdatePermissionPayload) => Promise<void>
  isSubmitting: boolean
  availableModules: readonly string[]
}

const getMethodBadgeClass = (method?: string) => {
  switch (method?.toUpperCase()) {
    case 'POST':
      return 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/20'
    case 'PUT':
    case 'PATCH':
      return 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/20'
    case 'DELETE':
      return 'text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-500/10 border-rose-200 dark:border-rose-500/20'
    case 'GET':
    default:
      return 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-500/10 border-blue-200 dark:border-blue-500/20'
  }
}

export function PermissionModal({
  isOpen,
  onClose,
  editingPerm,
  onSave,
  isSubmitting,
  availableModules,
}: PermissionModalProps) {
  useUiLanguage()
  const { i18n } = useTranslation()
  const isVi = i18n.language === 'vi'

  const [name, setName] = useState('')
  const [module, setModule] = useState('COURSES')
  const [description, setDescription] = useState('')
  const [isActive, setIsActive] = useState(true)

  const isEssentialLocked = Boolean(
    editingPerm && isEssentialAdminPermission(editingPerm.method, editingPerm.api_path),
  )

  const moduleOptions = useMemo(() => {
    const list = Array.from(
      new Set([...RBAC_MODULES, ...availableModules, editingPerm?.module || '']),
    )
      .filter(Boolean)
      .sort()
    return list.map((m) => ({
      value: m,
      label: isVi ? (RBAC_MODULE_LABELS[m] || `Phân hệ ${m}`) : `Module ${m}`,
    }))
  }, [availableModules, editingPerm?.module, isVi])

  useEffect(() => {
    if (editingPerm) {
      setName(editingPerm.name || '')
      setModule(editingPerm.module || 'COURSES')
      setDescription(editingPerm.description || '')
      setIsActive(editingPerm.is_active !== false)
    }
  }, [editingPerm, isOpen])

  if (!isOpen || !editingPerm) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    await onSave({
      name: name.trim(),
      module: module.trim().toUpperCase(),
      description: description.trim(),
      is_active: isEssentialLocked ? true : isActive,
    })
  }

  return (
    <ViewportOverlay
      className="fixed inset-0 z-[150] flex items-center justify-center p-4 animate-modal-backdrop"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col animate-modal-content"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                {isVi ? 'Cập nhật thông tin Permission' : 'Update Permission Metadata'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isVi
                  ? 'Chỉnh sửa tên hiển thị, phân hệ, mô tả và trạng thái hiệu lực'
                  : 'Edit display label, module, description, and active status'}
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

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-indigo-500" />
                <span>{isVi ? 'Contract Endpoint Backend (Chỉ đọc)' : 'Backend Endpoint Contract (Read-only)'}</span>
              </span>
              <span
                className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-black border ${getMethodBadgeClass(
                  editingPerm.method,
                )}`}
              >
                {editingPerm.method || 'GET'}
              </span>
            </div>
            <div className="font-mono text-xs text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-900 px-3 py-2 rounded-lg border border-slate-200/80 dark:border-slate-800 break-all">
              {editingPerm.api_path || '/'}
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
              {isVi
                ? 'Method và Đường dẫn API gắn trực tiếp với Controller Backend để đảm bảo khớp phân quyền. Dùng nút "Đồng bộ từ Backend" khi có endpoint mới.'
                : 'Method and API path are bound to Backend controllers. Use "Sync from Backend" whenever new endpoints are added.'}
            </p>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
              <span className="text-rose-500">*</span> {isVi ? 'Tên quyền hạn (Name)' : 'Permission Name'}
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={tUi('VD: Quản lý danh sách khóa học')}
              required
              className="w-full h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all placeholder:text-slate-400"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
              <span className="text-rose-500">*</span> {isVi ? 'Phân hệ (Module)' : 'Module'}
            </label>
            <CustomSelect
              value={module}
              onChange={(val) => setModule(val)}
              options={moduleOptions}
              showSearch={true}
              searchPlaceholder={isVi ? 'Tìm kiếm module...' : 'Search module...'}
              className="w-full"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
              {isVi ? 'Miêu tả chi tiết' : 'Description'}
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={isVi ? 'Miêu tả mục đích và phạm vi của API này' : 'Describe this endpoint purpose'}
              className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500 transition-all resize-none placeholder:text-slate-400"
            />
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
            <div>
              <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                {isVi ? 'Trạng thái hiệu lực' : 'Active Status'}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {isEssentialLocked
                  ? isVi
                    ? 'Quyền RBAC thiết yếu — luôn được giữ ở trạng thái hoạt động'
                    : 'Essential RBAC permission — always kept active'
                  : isVi
                    ? 'Tắt quyền sẽ tạm ngưng hiệu lực trên mọi Role đang gán quyền này'
                    : 'Disabling pauses this permission across all roles'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isEssentialLocked}
                onClick={() => setIsActive((prev) => !prev)}
                className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                  isEssentialLocked ? 'cursor-not-allowed opacity-70' : 'cursor-pointer'
                } ${isActive ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-700'}`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                    isActive ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  isActive
                    ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/20'
                    : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400 border border-slate-200 dark:border-slate-700'
                }`}
              >
                {isActive ? 'ACTIVE' : 'INACTIVE'}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
            >
              {isVi ? 'Hủy' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="h-9 px-5 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-bold text-white shadow-md shadow-blue-600/30 transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {isSubmitting ? (isVi ? 'Đang lưu...' : 'Saving...') : (isVi ? 'Lưu thay đổi' : 'Save Changes')}
            </button>
          </div>
        </form>
      </div>
    </ViewportOverlay>
  )
}

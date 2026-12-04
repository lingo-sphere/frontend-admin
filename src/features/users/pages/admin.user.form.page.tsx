// Trang quản trị tạo mới và cập nhật tài khoản quản trị viên, giảng viên hoặc vai trò vận hành.
import { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronLeft } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { userService } from '@/features/users/services/user.service'
import { toast } from '@/store/toast.store'
import { AdminUserAccountForm } from '@/features/users/components/admin.user.account.form'
import { AdminUserRoleSelector } from '@/features/users/components/admin.user.role.selector'
import { AdminUserPreviewCard } from '@/features/users/components/admin.user.preview.card'
import { StickyFormActionBar } from '@/components/sticky.form.action.bar'
import { queryClient } from '@/config/query.config'
import { adminUserKeys } from '@/features/users/keys/admin.user.keys'
import { rbacKeys } from '@/features/rbac/keys/rbac.keys'
import { useAllRolesQuery } from '@/features/rbac/hooks/use.rbac.query'
import { isStaffRole } from '@/features/rbac/utils/rbac.access'

interface AdminUserFormData {
  email: string
  password: string
  full_name: string
  role: string
  status: 'ACTIVE' | 'BLOCKED'
}

interface AdminUserFormPageProps {
  editUserId?: string
}

export function AdminUserFormPage({ editUserId }: AdminUserFormPageProps) {
  const navigate = useNavigate()
  const { i18n } = useTranslation()
  const isVi = i18n.language === 'vi'
  const isEditing = !!editUserId

  const { data: allRoles = [] } = useAllRolesQuery(true)
  const assignableStaffRoles = useMemo(
    () => allRoles.filter((r) => r.is_active !== false && isStaffRole(r.name)),
    [allRoles],
  )

  const [formData, setFormData] = useState<AdminUserFormData>({
    email: '',
    password: '',
    full_name: '',
    role: 'INSTRUCTOR',
    status: 'ACTIVE',
  })
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (editUserId) {
      const loadUser = async () => {
        try {
          const profile = await userService.getProfileById(editUserId)
          if (profile) {
            const loadedRole = String(profile.role || 'INSTRUCTOR').trim().toUpperCase()
            setFormData({
              email: profile.email || '',
              password: '',
              full_name: profile.full_name || '',
              role: isStaffRole(loadedRole) ? loadedRole : 'INSTRUCTOR',
              status: profile.status === 'BLOCKED' ? 'BLOCKED' : 'ACTIVE',
            })
          }
        } catch (err) {
          console.warn('Error loading admin user profile:', err)
        }
      }
      loadUser()
    }
  }, [editUserId])

  const selectedRoleDetail = useMemo(
    () => assignableStaffRoles.find((r) => r.name.toUpperCase() === formData.role.toUpperCase()),
    [assignableStaffRoles, formData.role],
  )

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {}
    if (!formData.full_name.trim()) {
      newErrors.full_name = isVi ? 'Vui lòng nhập họ và tên' : 'Please enter full name'
    }
    if (!formData.email.trim() || !formData.email.includes('@')) {
      newErrors.email = isVi ? 'Vui lòng nhập email hợp lệ' : 'Please enter a valid email'
    }
    if (!isEditing && (!formData.password || formData.password.length < 6)) {
      newErrors.password = isVi ? 'Mật khẩu phải có ít nhất 6 ký tự' : 'Password must be at least 6 characters'
    }
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validateForm()) return

    setIsSubmitting(true)
    try {
      if (isEditing && editUserId) {
        await userService.updateAdminUser(editUserId, {
          email: formData.email.trim(),
          full_name: formData.full_name.trim(),
          role: formData.role.trim().toUpperCase(),
          status: formData.status,
          password: formData.password ? formData.password : undefined,
        })
        toast.success(isVi ? 'Cập nhật tài khoản quản trị viên thành công!' : 'Admin account updated successfully!')
      } else {
        await userService.createAdminUser({
          email: formData.email.trim(),
          full_name: formData.full_name.trim(),
          role: formData.role.trim().toUpperCase(),
          status: formData.status,
          password: formData.password,
        })
        toast.success(isVi ? 'Tạo tài khoản quản trị viên mới thành công!' : 'New admin account created successfully!')
      }
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: adminUserKeys.all }),
        queryClient.invalidateQueries({ queryKey: rbacKeys.all }),
      ])
      navigate('/admins')
    } catch (err: unknown) {
      const errorMsg =
        err && typeof err === 'object' && 'response' in err && (err as { response?: { data?: { message?: string } } }).response?.data?.message
          ? (err as { response?: { data?: { message?: string } } }).response?.data?.message
          : err instanceof Error
            ? err.message
            : (isVi ? 'Có lỗi xảy ra khi lưu thông tin' : 'An error occurred while saving')
      toast.error(errorMsg || (isVi ? 'Có lỗi xảy ra khi lưu thông tin' : 'An error occurred while saving'))
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleFieldChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }))
    }
  }

  const badgeText =
    formData.role === 'ADMIN'
      ? isVi
        ? 'Quản trị viên'
        : 'Administrator'
      : formData.role === 'INSTRUCTOR'
        ? isVi
          ? 'Giảng viên'
          : 'Instructor'
        : formData.role

  return (
    <div className="w-full space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/admins')}
            className="p-2.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer shadow-xs"
            type="button"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
              {isEditing ? (isVi ? 'Chỉnh Sửa Tài Khoản Vận Hành' : 'Edit Staff Account') : (isVi ? 'Thêm Thành Viên Vận Hành Mới' : 'Add New Staff Account')}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {isEditing
                ? (isVi ? 'Cập nhật thông tin tài khoản và gán vai trò kế thừa quyền hạn' : 'Update account details and assigned RBAC role')
                : (isVi ? 'Khởi tạo tài khoản và gán vai trò phù hợp theo cấu hình RBAC' : 'Create staff account and assign an active RBAC role')}
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-6">
            <AdminUserAccountForm
              formData={formData}
              isEditing={isEditing}
              showPassword={showPassword}
              errors={errors}
              onToggleShowPassword={() => setShowPassword(!showPassword)}
              onChange={handleFieldChange}
            />

            <AdminUserRoleSelector
              selectedRole={formData.role}
              selectedStatus={formData.status}
              availableRoles={assignableStaffRoles}
              onRoleChange={(role) => setFormData((prev) => ({ ...prev, role }))}
              onStatusChange={(status) => setFormData((prev) => ({ ...prev, status }))}
            />
          </div>

          <div className="lg:col-span-5 lg:sticky lg:top-6">
            <AdminUserPreviewCard
              fullName={formData.full_name}
              email={formData.email}
              role={formData.role}
              roleDetail={selectedRoleDetail}
              status={formData.status}
              editUserId={editUserId}
              isEditing={isEditing}
            />
          </div>
        </div>

        <StickyFormActionBar
          title={formData.full_name || formData.email || (isEditing ? (isVi ? 'Tài khoản' : 'Account') : (isVi ? 'Tài khoản mới' : 'New Account'))}
          statusText={isEditing ? (isVi ? 'Đang chỉnh sửa:' : 'Editing:') : (isVi ? 'Đang tạo mới:' : 'Creating:')}
          badgeText={badgeText}
          cancelText={isVi ? 'Hủy Bỏ' : 'Cancel'}
          saveText={isEditing ? (isVi ? 'Cập Nhật Tài Khoản' : 'Update Account') : (isVi ? 'Tạo Tài Khoản' : 'Create Account')}
          savingText={isVi ? 'Đang lưu...' : 'Saving...'}
          isSubmitting={isSubmitting}
          onCancel={() => navigate('/admins')}
        />
      </form>
    </div>
  )
}

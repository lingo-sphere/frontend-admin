import { mediaService } from '@/features/media/services/media.service'
// Trang quan tri ho so ca nhan, cap nhat thong tin va bao mat tai khoan quan tri.

import { useNavigate } from 'react-router-dom'
import { authService } from '@/features/auth/services/auth.service'
import { userService } from '@/features/users/services/user.service'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { toast } from '@/store/toast.store'
import { ChevronLeft, Loader2 } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { StickyFormActionBar } from '@/components/sticky.form.action.bar'

import { AdminProfileHeader } from '@/features/auth/components/admin.profile.header'
import { AdminProfileInfoForm } from '@/features/auth/components/admin.profile.info.form'
import { AdminProfileSecurityForm } from '@/features/auth/components/admin.profile.security.form'
import type { AdminProfileData } from '@/features/auth/helpers/admin.profile.helper'
import { evaluatePasswordStrength } from '@/features/auth/helpers/admin.profile.helper'
import { tUi, useUiLanguage, uiLocale } from '@/i18n/ui.text'

export function AdminProfilePage() {
  useUiLanguage()
  const navigate = useNavigate()

  const fetchCurrentUser = useAuthStore((state) => state.fetchCurrentUser)
  const authUser = useAuthStore((state) => state.user)

  const [profileData, setProfileData] = useState<AdminProfileData | null>(null)
  const [isLoading, setIsLoading] = useState<boolean>(false)
  const [isSaving, setIsSaving] = useState<boolean>(false)
  const [isUploadingAvatar, setIsUploadingAvatar] = useState<boolean>(false)

  const [form, setForm] = useState({
    name: '',
    phone: '',
    academicTitle: '',
    bio: '',
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  })

  const passwordStrength = useMemo(() => {
    return evaluatePasswordStrength(form.newPassword)
  }, [form.newPassword])

  useEffect(() => {
    const loadProfile = async () => {
      setIsLoading(true)
      try {
        const res = await userService.getMyProfile()
        const userRole = String(res.role || authUser?.role || '').trim().toUpperCase()

        const loaded: AdminProfileData = {
          user_id: res.user_id,
          full_name: res.full_name,
          email: res.email,
          role: userRole,
          avatar_url: res.avatar_url || undefined,
          phone_number: res.phone_number || undefined,
          academic_title: res.academic_title || undefined,
          bio: res.bio || undefined,
          is_active: res.status === 'ACTIVE',
          last_active: tUi('Vừa xong'),
          created_at: res.created_at
            ? new Date(res.created_at).toLocaleDateString(uiLocale())
            : '19/09/2026',
        }

        setProfileData(loaded)
        setForm((prev) => ({
          ...prev,
          name: loaded.full_name,
          phone: loaded.phone_number || '',
          academicTitle: loaded.academic_title || '',
          bio: loaded.bio || '',
        }))
      } catch {
        toast.error(tUi('Không thể tải thông tin hồ sơ quản trị'))
      } finally {
        setIsLoading(false)
      }
    }

    loadProfile()
  }, [authUser?.role])

  const handleAvatarChange = async (url: string) => {
    if (!profileData) return
    setIsUploadingAvatar(true)
    try {
      if (url) await mediaService.confirmMedia([url], profileData.user_id)
      await userService.updateMyProfile({ avatar_url: url })
      setProfileData((prev) => (prev ? { ...prev, avatar_url: url || undefined } : null))
      await fetchCurrentUser()
      if (url) {
        toast.success(tUi('Cập nhật ảnh đại diện quản trị viên thành công!'))
      } else {
        toast.success(tUi('Đã xóa ảnh đại diện thành công!'))
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : tUi('Tải lên ảnh đại diện thất bại')
      toast.error(msg)
    } finally {
      setIsUploadingAvatar(false)
    }
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!profileData) return

    setIsSaving(true)
    try {

      if (form.newPassword) {
        if (!form.currentPassword) {
          toast.error(tUi('Vui lòng nhập mật khẩu hiện tại để xác nhận đổi mật khẩu'))
          setIsSaving(false)
          return
        }
        if (form.newPassword === form.currentPassword) {
          toast.error(tUi('Mật khẩu mới không được trùng với mật khẩu hiện tại'))
          setIsSaving(false)
          return
        }
        if (form.newPassword !== form.confirmPassword) {
          toast.error(tUi('Mật khẩu xác nhận không khớp với mật khẩu mới'))
          setIsSaving(false)
          return
        }
        await authService.changePassword(profileData.user_id, {
          old_password: form.currentPassword,
          new_password: form.newPassword,
        })
        toast.success(tUi('Đổi mật khẩu bảo mật thành công!'))
      }

      await userService.updateMyProfile({
        full_name: form.name.trim(),
        phone_number: form.phone.trim(),
        academic_title: form.academicTitle.trim(),
        bio: form.bio.trim(),
      })

      setProfileData((prev) =>
        prev
          ? {
              ...prev,
              full_name: form.name.trim(),
              phone_number: form.phone.trim(),
              academic_title: form.academicTitle.trim() || undefined,
              bio: form.bio.trim(),
            }
          : null
      )

      await fetchCurrentUser()
      setForm((prev) => ({
        ...prev,
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      }))
      toast.success(tUi('Cập nhật thông tin hồ sơ thành công!'))
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : tUi('Cập nhật thông tin thất bại')
      toast.error(msg)
    } finally {
      setIsSaving(false)
    }
  }

  if (isLoading && !profileData) {
    return (
      <div className="py-24 flex flex-col items-center justify-center gap-3 text-slate-500">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        <span className="text-xs font-semibold">{tUi('Đang tải hồ sơ quản trị viên...')}</span>
      </div>
    )
  }

  if (!profileData) return null

  return (
    <div className="flex-1 flex flex-col justify-between space-y-6 w-full">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/dashboard')}
              className="p-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer shadow-xs"
              type="button"
              title={tUi('Quay lại Tổng quan')}
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-2xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
                {tUi('Hồ Sơ Quản Trị Viên')}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {tUi('Chỉnh sửa thông tin định danh, ảnh đại diện và bảo mật tài khoản trực tiếp')}
              </p>
            </div>
          </div>
        </div>

        <AdminProfileHeader
          profileData={profileData}
          bio={form.bio}
          isUploadingAvatar={isUploadingAvatar}
          onAvatarChange={handleAvatarChange}
        />
      </div>

      <form onSubmit={handleSaveProfile} className="flex-1 flex flex-col justify-between space-y-6">
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <AdminProfileInfoForm
              name={form.name}
              email={profileData.email}
              phone={form.phone}
              academicTitle={form.academicTitle}
              bio={form.bio}
              roleName={
                profileData.role === 'ADMIN'
                  ? tUi('Quản Trị Viên (Admin)')
                  : profileData.role === 'INSTRUCTOR'
                    ? tUi('Giảng Viên (Instructor)')
                    : profileData.role
              }
              onNameChange={(val) => setForm((prev) => ({ ...prev, name: val }))}
              onPhoneChange={(val) => setForm((prev) => ({ ...prev, phone: val }))}
              onAcademicTitleChange={(val) => setForm((prev) => ({ ...prev, academicTitle: val }))}
              onBioChange={(val) => setForm((prev) => ({ ...prev, bio: val }))}
            />

            <AdminProfileSecurityForm
              currentPassword={form.currentPassword}
              newPassword={form.newPassword}
              confirmPassword={form.confirmPassword}
              passwordStrength={passwordStrength}
              onCurrentPasswordChange={(val) => setForm((prev) => ({ ...prev, currentPassword: val }))}
              onNewPasswordChange={(val) => setForm((prev) => ({ ...prev, newPassword: val }))}
              onConfirmPasswordChange={(val) => setForm((prev) => ({ ...prev, confirmPassword: val }))}
            />
          </div>
        </div>

        <StickyFormActionBar
          title={profileData.full_name || profileData.email}
          statusText={tUi('Tài khoản:')}
          badgeText={
            profileData.role === 'ADMIN'
              ? tUi('Quản trị viên')
              : profileData.role === 'INSTRUCTOR'
              ? tUi('Giảng viên')
              : profileData.role
          }
          cancelText={tUi('Quay Lại')}
          saveText={tUi('Lưu Thay Đổi Hồ Sơ')}
          savingText={tUi('Đang lưu thay đổi...')}
          isSubmitting={isSaving}
          onCancel={() => navigate('/dashboard')}
        />
      </form>
    </div>
  )
}

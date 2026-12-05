// Modal thông báo khi phiên đăng nhập kết thúc do tài khoản bị tạm khóa hoặc đăng nhập trên thiết bị khác.
import { useTranslation } from 'react-i18next'
import { ConfirmModal } from '@/components/confirm.modal'
import { useSessionSync } from '@/hooks/use.session.sync'

export function SessionKickoutModal() {
  const { t, i18n } = useTranslation()
  const isVi = i18n.language === 'vi'
  const { kickoutMessage, kickoutReason, dismissKickout } = useSessionSync()

  const isAccountBlocked = kickoutReason === 'ACCOUNT_BLOCKED'

  return (
    <ConfirmModal
      isOpen={Boolean(kickoutMessage)}
      onClose={dismissKickout}
      onConfirm={dismissKickout}
      title={
        isAccountBlocked
          ? isVi
            ? 'Tài khoản đã bị tạm khóa'
            : 'Account Suspended'
          : t('common.sessionTerminatedTitle')
      }
      message={kickoutMessage || ''}
      confirmText={
        isAccountBlocked
          ? isVi
            ? 'Quay lại đăng nhập'
            : 'Back to Login'
          : t('common.reLogin')
      }
      cancelText={t('common.close')}
      variant={isAccountBlocked ? 'danger' : 'warning'}
      icon={isAccountBlocked ? 'ban' : 'warning'}
    />
  )
}

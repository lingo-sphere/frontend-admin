import { useEffect } from 'react'
import { Modal } from 'antd'
import { toast } from '@/store/toast.store'
import { usePracticeText } from '@/features/practice/hooks/use.practice.text'

interface PracticeEditorExitOptions {
  dirty: boolean
  busy: boolean
  unconfirmed?: boolean
  onClose: () => void
}

export function usePracticeEditorExit({ dirty, busy, unconfirmed = false, onClose }: PracticeEditorExitOptions) {
  const p = usePracticeText()
  const [modal, holder] = Modal.useModal()
  useEffect(() => {
    if (!dirty && !busy && !unconfirmed) return
    const warnBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', warnBeforeUnload)
    return () => window.removeEventListener('beforeunload', warnBeforeUnload)
  }, [dirty, busy, unconfirmed])

  const close = () => {
    if (busy) return
    if (unconfirmed) {
      toast.warning(p('Bài đã lưu; hãy xác nhận media trước khi quay lại.'))
      return
    }
    if (!dirty) { onClose(); return }
    modal.confirm({
      title: p('Bạn có thay đổi chưa lưu'),
      content: p('Quay lại sẽ bỏ các thay đổi chưa lưu trên trang này.'),
      okText: p('Bỏ thay đổi'),
      cancelText: p('Tiếp tục chỉnh sửa'),
      okButtonProps: { danger: true },
      focusable: { autoFocusButton: 'cancel' },
      mask: { closable: false },
      onOk: onClose,
    })
  }
  return { close, holder }
}

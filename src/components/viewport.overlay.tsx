// Đưa lớp phủ modal và drawer ra document.body để luôn căn giữa màn hình và hiển thị trên cùng.
import { useSyncExternalStore, type ComponentProps } from 'react'
import { createPortal } from 'react-dom'

const subscribe = () => () => {}
const getClientSnapshot = () => true
const getServerSnapshot = () => false

export function ViewportOverlay(props: ComponentProps<'div'>) {
  const mounted = useSyncExternalStore(subscribe, getClientSnapshot, getServerSnapshot)

  return mounted ? createPortal(<div {...props} />, document.body) : null
}

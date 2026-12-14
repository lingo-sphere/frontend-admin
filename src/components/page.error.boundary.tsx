// ErrorBoundary bảo vệ trang quản trị khỏi lỗi render trắng trang và cho phép thử lại hoặc quay lại.
import { Component, type ErrorInfo, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { AlertTriangle, ChevronLeft, RotateCcw } from 'lucide-react'
import { tUi } from '@/i18n/ui.text'

interface InnerProps {
  resetKey: string
  onBack: () => void
  children: ReactNode
}

interface InnerState {
  error: Error | null
}

class ErrorBoundaryInner extends Component<InnerProps, InnerState> {
  state: InnerState = { error: null }

  static getDerivedStateFromError(error: Error): InnerState {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[PageErrorBoundary]', error, info.componentStack)
  }

  componentDidUpdate(prevProps: InnerProps) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.error) {
      this.setState({ error: null })
    }
  }

  render() {
    if (!this.state.error) return this.props.children

    return (
      <div
        role="alert"
        className="mx-auto my-8 max-w-xl rounded-2xl border border-rose-200 bg-white p-6 shadow-sm dark:border-rose-900/70 dark:bg-slate-900"
      >
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400">
            <AlertTriangle aria-hidden="true" className="size-5" />
          </span>
          <div className="min-w-0 flex-1 space-y-2">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              {tUi('Đã xảy ra lỗi khi hiển thị trang này')}
            </h2>
            <p className="text-sm leading-6 text-slate-600 dark:text-slate-300">
              {tUi('Dữ liệu trang gặp sự cố hiển thị ngoài dự kiến. Bạn có thể thử tải lại trang hoặc quay lại màn hình trước.')}
            </p>
            {this.state.error.message && (
              <p className="rounded-lg bg-slate-50 px-3 py-2 font-mono text-xs break-words text-rose-700 dark:bg-slate-800/80 dark:text-rose-300">
                {this.state.error.message}
              </p>
            )}
            <div className="flex flex-wrap gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => this.setState({ error: null })}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500 cursor-pointer"
              >
                <RotateCcw className="size-3.5" />
                <span>{tUi('Thử lại')}</span>
              </button>
              <button
                type="button"
                onClick={this.props.onBack}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
              >
                <ChevronLeft className="size-3.5" />
                <span>{tUi('Quay lại')}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }
}

export function PageErrorBoundary({ children }: { children: ReactNode }) {
  const location = useLocation()
  const navigate = useNavigate()
  return (
    <ErrorBoundaryInner
      resetKey={`${location.pathname}${location.search}`}
      onBack={() => navigate(-1)}
    >
      {children}
    </ErrorBoundaryInner>
  )
}

// Nút cuộn nhanh lên đầu trang tự động hiển thị trên các màn hình Quản trị Admin có nội dung dài.

import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { ArrowUp } from 'lucide-react'
import { useTranslation } from 'react-i18next'

const SCROLL_SHOW_THRESHOLD = 320
const LONG_PAGE_VIEWPORT_RATIO = 1.4
const RING_RADIUS = 19
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS

interface ScrollMetrics {
  visible: boolean
  progress: number
  hasStickyActionBar: boolean
}

export function ScrollToTopButton() {
  const { pathname } = useLocation()
  const { i18n } = useTranslation()
  const isVi = i18n.language === 'vi'

  const [metrics, setMetrics] = useState<ScrollMetrics>({
    visible: false,
    progress: 0,
    hasStickyActionBar: false,
  })

  useEffect(() => {
    let rafId: number | null = null

    const updateMetrics = () => {
      rafId = null
      const scrollY = window.scrollY || document.documentElement.scrollTop || 0
      const viewportHeight = window.innerHeight || 1
      const scrollHeight = document.documentElement.scrollHeight || viewportHeight
      const maxScrollable = Math.max(scrollHeight - viewportHeight, 1)
      const isLongPage = scrollHeight > viewportHeight * LONG_PAGE_VIEWPORT_RATIO
      const visible = isLongPage && scrollY >= SCROLL_SHOW_THRESHOLD
      const progress = Math.min(1, Math.max(0, scrollY / maxScrollable))
      const hasStickyActionBar = Boolean(
        document.querySelector('[data-sticky-action-bar="true"]'),
      )

      setMetrics((prev) => {
        if (
          prev.visible === visible &&
          prev.hasStickyActionBar === hasStickyActionBar &&
          Math.abs(prev.progress - progress) < 0.01
        ) {
          return prev
        }
        return { visible, progress, hasStickyActionBar }
      })
    }

    const scheduleUpdate = () => {
      if (rafId !== null) return
      rafId = window.requestAnimationFrame(updateMetrics)
    }

    scheduleUpdate()
    window.addEventListener('scroll', scheduleUpdate, { passive: true })
    window.addEventListener('resize', scheduleUpdate, { passive: true })

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId)
      window.removeEventListener('scroll', scheduleUpdate)
      window.removeEventListener('resize', scheduleUpdate)
    }
  }, [pathname])

  const handleScrollToTop = () => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    })
  }

  const strokeDashoffset = RING_CIRCUMFERENCE * (1 - metrics.progress)
  const label = isVi ? 'Lên đầu trang' : 'Scroll to top'

  return (
    <button
      type="button"
      onClick={handleScrollToTop}
      aria-label={label}
      title={label}
      className={`fixed right-6 z-40 w-11 h-11 rounded-full flex items-center justify-center bg-white/95 dark:bg-slate-900/95 backdrop-blur-md text-indigo-600 dark:text-indigo-400 border border-slate-200/90 dark:border-slate-700/80 shadow-lg shadow-slate-900/10 dark:shadow-black/40 hover:border-indigo-400 dark:hover:border-indigo-500 hover:bg-indigo-50/90 dark:hover:bg-slate-800 hover:-translate-y-0.5 active:scale-95 transition-all duration-200 cursor-pointer ${
        metrics.hasStickyActionBar ? 'bottom-24' : 'bottom-7'
      } ${
        metrics.visible
          ? 'opacity-100 translate-y-0 scale-100 pointer-events-auto'
          : 'opacity-0 translate-y-3 scale-90 pointer-events-none'
      }`}
    >
      <svg
        className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none"
        viewBox="0 0 44 44"
        aria-hidden="true"
      >
        <circle
          cx="22"
          cy="22"
          r={RING_RADIUS}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          className="text-slate-200/70 dark:text-slate-800"
        />
        <circle
          cx="22"
          cy="22"
          r={RING_RADIUS}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeDasharray={RING_CIRCUMFERENCE}
          strokeDashoffset={strokeDashoffset}
          className="text-indigo-600 dark:text-indigo-400 transition-[stroke-dashoffset] duration-150"
        />
      </svg>
      <ArrowUp className="w-4.5 h-4.5 relative z-10" strokeWidth={2.5} />
    </button>
  )
}

import { useDashboardLocale } from '@/features/dashboard/hooks/use.dashboard.locale'
// Component thẻ trượt phân tích nền tảng: các slide xếp chồng cùng một ô lưới nên chiều cao cố định, chuyển cảnh bằng crossfade.
import { useState } from 'react'
import { TrendingUp, BookOpen, Award } from 'lucide-react'

/** Mọi giá trị lấy từ API; null = chưa tải xong hoặc không có quyền xem (hiển thị "—"). */
export interface AnalyticsSliderStats {
  totalUsers: number | null
  activeToday: number | null
  vipUsers: number | null
  totalCourses: number | null
  publishedCourses: number | null
  publishedCoursePrice: number | null
  examsCount: number | null
  mockAttempts: number | null
  placementAttempts: number | null
  totalWords: number | null
  publicDecksCount: number | null
  grammarPointsCount: number | null
}

interface VuexyAnalyticsSliderCardProps {
  stats: AnalyticsSliderStats
  isVietnamese?: boolean
}

const EMPTY = '—'

export function VuexyAnalyticsSliderCard({ stats, isVietnamese = true }: VuexyAnalyticsSliderCardProps) {
  const { t, money, locale } = useDashboardLocale()

  const [currentSlide, setCurrentSlide] = useState(0)
  const [isPaused, setIsPaused] = useState(false)
  const SLIDE_DURATION_MS = 6000

  const vi = isVietnamese
  const num = (value: number | null) => (value === null ? EMPTY : value.toLocaleString(locale))
  const withKey = (key: string, value: number | null) => (value === null ? EMPTY : t(key, { count: value }))
  const learners = (value: number | null) =>
    value === null ? EMPTY : `${value.toLocaleString(locale)} ${vi ? 'học viên' : value === 1 ? 'learner' : 'learners'}`
  const percent = (part: number | null, whole: number | null) =>
    part === null || whole === null || whole <= 0 ? null : Math.round((part / whole) * 100)

  const vipPercent = percent(stats.vipUsers, stats.totalUsers)
  const activePercent = percent(stats.activeToday, stats.totalUsers)
  const totalAttempts =
    stats.mockAttempts === null && stats.placementAttempts === null
      ? null
      : (stats.mockAttempts ?? 0) + (stats.placementAttempts ?? 0)

  const slides = [
    {
      title: vi ? 'Phân Tích Nền Tảng LingoSphere' : 'Platform Analytics',
      badge: activePercent === null ? (vi ? 'Học viên' : 'Learners') : vi ? `${activePercent}% hoạt động hôm nay` : `${activePercent}% active today`,
      subtitle:
        vipPercent === null
          ? vi ? 'Số liệu người dùng thực tế' : 'Live user figures'
          : vi ? `${vipPercent}% học viên đang dùng gói VIP` : `${vipPercent}% of learners are on VIP`,
      sectionTitle: vi ? 'Lưu Lượng Học Tập' : 'Learner Traffic',
      stats: [
        { value: num(stats.totalUsers), label: vi ? 'Tổng người dùng' : 'Total users' },
        { value: num(stats.activeToday), label: vi ? 'Hoạt động hôm nay' : 'Active today' },
        { value: num(stats.vipUsers), label: vi ? 'Tài khoản VIP' : 'VIP accounts' },
        { value: withKey('courseCount', stats.publishedCourses), label: vi ? 'Khóa học đang mở bán' : 'Published courses' },
      ],
      icon: TrendingUp,
    },
    {
      title: vi ? 'Luyện Thi & Kho Học Liệu' : 'Practice & Learning Bank',
      badge: vi ? 'Kho học liệu' : 'Content bank',
      subtitle: vi ? 'Số lượng học liệu hiện có trong hệ thống' : 'Content currently in the system',
      sectionTitle: vi ? 'Kỹ Năng & Từ Vựng' : 'Skills & Vocabulary',
      stats: [
        { value: withKey('wordCount', stats.totalWords), label: vi ? 'Từ vựng' : 'Words' },
        { value: withKey('examCount', stats.examsCount), label: vi ? 'Đề thi TOEIC' : 'TOEIC exams' },
        { value: withKey('deckCount', stats.publicDecksCount), label: vi ? 'Bộ thẻ flashcard' : 'Flashcard decks' },
        { value: withKey('topicCount', stats.grammarPointsCount), label: vi ? 'Chủ điểm ngữ pháp' : 'Grammar topics' },
      ],
      icon: BookOpen,
    },
    {
      title: vi ? 'Giá Trị Khóa Học & Khảo Thí' : 'Courses & Assessment',
      badge: vi ? 'Khảo thí' : 'Assessment',
      subtitle:
        stats.publishedCourses === null || stats.totalCourses === null
          ? vi ? 'Quy mô khóa học và lượt làm bài' : 'Course scale and test attempts'
          : vi
            ? `${stats.publishedCourses}/${stats.totalCourses} khóa học đang mở bán`
            : `${stats.publishedCourses}/${stats.totalCourses} courses published`,
      sectionTitle: vi ? 'Quy Mô & Giá Trị' : 'Scale & Value',
      stats: [
        { value: withKey('courseCount', stats.publishedCourses), label: vi ? 'Khóa học đang mở bán' : 'Published courses' },
        {
          value: stats.publishedCoursePrice === null ? EMPTY : money(stats.publishedCoursePrice),
          label: vi ? 'Tổng giá niêm yết' : 'Total list price',
        },
        {
          value: withKey('attemptCount', totalAttempts),
          label:
            stats.mockAttempts !== null && stats.placementAttempts !== null
              ? vi
                ? `Lượt làm đề (${stats.mockAttempts} thi thử · ${stats.placementAttempts} đầu vào)`
                : `Attempts (${stats.mockAttempts} mock · ${stats.placementAttempts} placement)`
              : vi ? 'Lượt làm đề' : 'Test attempts',
        },
        { value: learners(stats.vipUsers), label: vi ? 'Hội viên VIP' : 'VIP members' },
      ],
      icon: Award,
    },
  ]

  const goNext = () => setCurrentSlide((prev) => (prev + 1) % slides.length)

  return (
    <div
      className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-700 text-white shadow-lg shadow-indigo-500/25 h-full min-h-[260px]"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <style>{`@keyframes vuexySliderProgress { from { transform: scaleX(0) } to { transform: scaleX(1) } }`}</style>

      {/* Nền trang trí cố định, không đổi theo slide */}
      <div className="pointer-events-none absolute -right-16 -bottom-20 h-72 w-72 rounded-full bg-white/10 blur-3xl" />
      <div className="pointer-events-none absolute right-28 -top-10 h-40 w-40 rounded-full bg-fuchsia-400/20 blur-2xl" />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)',
          backgroundSize: '20px 20px',
        }}
      />

      {/* Thanh chỉ báo slide: đoạn đang chạy có thanh tiến trình, tự sang slide kế khi chạy hết */}
      <div className="absolute right-6 top-6 z-20 flex items-center gap-1.5">
        {slides.map((slide, idx) => {
          const isActive = currentSlide === idx
          return (
            <button
              key={idx}
              type="button"
              onClick={() => setCurrentSlide(idx)}
              className={`relative h-1.5 overflow-hidden rounded-full transition-[width,background-color] duration-300 cursor-pointer ${
                isActive ? 'w-8 bg-white/30' : 'w-1.5 bg-white/40 hover:bg-white/70'
              }`}
              aria-label={t('slide', { number: idx + 1 })}
              aria-current={isActive}
              title={slide.title}
            >
              {isActive && (
                <span
                  key={`progress-${currentSlide}`}
                  className="absolute inset-0 origin-left rounded-full bg-white"
                  style={{
                    animation: `vuexySliderProgress ${SLIDE_DURATION_MS}ms linear forwards`,
                    animationPlayState: isPaused ? 'paused' : 'running',
                  }}
                  onAnimationEnd={goNext}
                />
              )}
            </button>
          )
        })}
      </div>

      {/* Các slide xếp chồng trong cùng một ô lưới => chiều cao = slide cao nhất, không nhảy layout */}
      <div className="relative grid h-full">
        {slides.map((slide, idx) => {
          const isActive = currentSlide === idx
          const Icon = slide.icon
          return (
            <section
              key={idx}
              aria-hidden={!isActive}
              className={`[grid-area:1/1] flex flex-col justify-between gap-5 p-6 transition-[opacity,transform] duration-500 ease-out motion-reduce:transition-none ${
                isActive
                  ? 'opacity-100 translate-y-0'
                  : 'pointer-events-none opacity-0 translate-y-1.5'
              }`}
            >
              <div className="pr-20">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-white/30 bg-white/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white backdrop-blur-md">
                    {slide.badge}
                  </span>
                  <span className="truncate text-xs font-medium text-indigo-100">{slide.subtitle}</span>
                </div>
                <h3 className="mt-2 text-xl font-extrabold tracking-tight text-white sm:text-2xl">
                  {slide.title}
                </h3>
              </div>

              <div className="flex items-end gap-5">
                <div className="min-w-0 flex-1">
                  <p className="mb-2.5 text-[11px] font-bold uppercase tracking-wider text-indigo-200">
                    {slide.sectionTitle}
                  </p>
                  <div className="grid grid-cols-2 gap-2.5">
                    {slide.stats.map((stat, i) => (
                      <div
                        key={i}
                        className="min-w-0 rounded-xl border border-white/15 bg-white/10 px-3 py-2 backdrop-blur-md"
                      >
                        <p className="truncate text-base font-extrabold leading-tight tabular-nums text-white">
                          {stat.value}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] font-medium text-indigo-100/90">
                          {stat.label}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="hidden shrink-0 sm:flex">
                  <div className="flex h-24 w-24 items-center justify-center rounded-2xl border border-white/25 bg-white/15 shadow-inner backdrop-blur-md">
                    <Icon className="h-11 w-11 text-white/90 drop-shadow" />
                  </div>
                </div>
              </div>
            </section>
          )
        })}
      </div>
    </div>
  )
}

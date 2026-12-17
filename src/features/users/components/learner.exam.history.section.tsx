// Component hiển thị kết quả bài test đầu vào và lịch sử thi TOEIC (phân tách 2 kỹ năng & 4 kỹ năng) trong trang hồ sơ học viên.
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Trophy,
  Headphones,
  BookOpen,
  Mic,
  PenTool,
  Calendar,
  Clock,
  CheckCircle2,
  Eye,
  Award,
  Sparkles,
  Layers,
} from 'lucide-react'
import { AdminTabs } from '@/components/admin.tabs'
import { useAdminUserAttemptsQuery } from '@/features/exams/hooks/use.exams.admin.query'
import type { PlacementAttemptItem } from '@/features/exams/services/exam.service'
import type { UserProfile } from '@/features/users/schemas/user.schema'
import { tUi, useUiLanguage, uiLocale } from '@/i18n/ui.text'

type SkillTrackTab = '2SKILLS' | '4SKILLS'

interface LearnerExamHistorySectionProps {
  userId: string
  userProfile?: UserProfile | null
}

function isPlacementAttempt(att: PlacementAttemptItem): boolean {
  const attemptType = String(att.attempt_type || '').toUpperCase()
  const examType = String(att.exam_type || '').toUpperCase()
  return (
    attemptType === 'PLACEMENT' ||
    examType === 'PLACEMENT' ||
    examType === 'DIAGNOSTIC_TEST'
  )
}

function isFourSkillAttempt(att: PlacementAttemptItem): boolean {
  const skillsEnabled = String(att.skills_enabled || '').toUpperCase()
  const placementType = String(att.placement_type || '').toUpperCase()
  if (skillsEnabled === 'ALL' || skillsEnabled === '4SKILLS' || skillsEnabled === 'SW') {
    return true
  }
  if (placementType === '4SKILLS') {
    return true
  }
  if (
    typeof att.speaking_scaled_score === 'number' ||
    typeof att.writing_scaled_score === 'number' ||
    typeof att.sw_total_scaled_score === 'number' ||
    typeof att.speaking_raw_score === 'number' ||
    typeof att.writing_raw_score === 'number'
  ) {
    return true
  }
  const meta = `${att.exam_code || ''} ${att.exam_title || ''}`.toLowerCase()
  return /4\s*k[ỹy]\s*năng|4skills|lr\s*\+\s*sw|full\s*skills/.test(meta)
}

function resolveAttemptScores(att: PlacementAttemptItem) {
  const listening = Math.max(0, Number(att.listening_scaled_score ?? 0))
  const reading = Math.max(0, Number(att.reading_scaled_score ?? 0))
  const lrFromParts = listening + reading
  const lrTotal =
    lrFromParts > 0
      ? Math.min(990, lrFromParts)
      : Math.min(990, Math.max(0, Number(att.total_scaled_score ?? 0)))
  const speaking = Math.max(0, Number(att.speaking_scaled_score ?? 0))
  const writing = Math.max(0, Number(att.writing_scaled_score ?? 0))
  const swFromParts = speaking + writing
  const swTotal =
    typeof att.sw_total_scaled_score === 'number' && att.sw_total_scaled_score > 0
      ? Math.min(400, att.sw_total_scaled_score)
      : Math.min(400, swFromParts)
  const total4Skills = lrTotal + swTotal

  return {
    listening,
    reading,
    speaking,
    writing,
    lrTotal,
    swTotal,
    total4Skills,
  }
}

export function LearnerExamHistorySection({
  userId,
  userProfile,
}: LearnerExamHistorySectionProps) {
  useUiLanguage()
  const navigate = useNavigate()
  const { data: attempts = [], isLoading } = useAdminUserAttemptsQuery(userId)

  const { attempts2Skills, attempts4Skills, placement2Summary, placement4Summary } =
    useMemo(() => {
      const list2: PlacementAttemptItem[] = []
      const list4: PlacementAttemptItem[] = []

      for (const att of attempts) {
        if (isFourSkillAttempt(att)) {
          list4.push(att)
        } else {
          list2.push(att)
        }
      }

      const latestPlacement2 = list2.find(isPlacementAttempt) ?? null
      const latestPlacement4 = list4.find(isPlacementAttempt) ?? null
      const storedIs4Skills =
        String(userProfile?.placement_skills_type || '').toUpperCase() === '4SKILLS'

      // Tổng hợp điểm đầu vào 2 kỹ năng (ưu tiên dữ liệu 2 kỹ năng riêng, fallback sang lượt thi đầu vào 2 kỹ năng mới nhất)
      const p2ListeningFromProfile = Number(
        userProfile?.placement_2skills_listening_score ??
          (!storedIs4Skills && list4.length === 0 ? userProfile?.placement_listening_score : 0) ??
          0,
      )
      const p2ReadingFromProfile = Number(
        userProfile?.placement_2skills_reading_score ??
          (!storedIs4Skills && list4.length === 0 ? userProfile?.placement_reading_score : 0) ??
          0,
      )
      const p2ExplicitFromProfile = Number(
        userProfile?.placement_2skills_test_score ??
          (!storedIs4Skills && list4.length === 0 ? userProfile?.placement_test_score : 0) ??
          0,
      )
      const p2FromAttempt = latestPlacement2 ? resolveAttemptScores(latestPlacement2) : null

      const p2Listening =
        p2ListeningFromProfile > 0
          ? p2ListeningFromProfile
          : (p2FromAttempt?.listening ?? 0)
      const p2Reading =
        p2ReadingFromProfile > 0 ? p2ReadingFromProfile : (p2FromAttempt?.reading ?? 0)
      const p2LrTotal =
        p2Listening + p2Reading > 0
          ? Math.min(990, p2Listening + p2Reading)
          : p2ExplicitFromProfile > 0
            ? Math.min(990, p2ExplicitFromProfile)
            : (p2FromAttempt?.lrTotal ?? 0)
      const p2TestedAt =
        latestPlacement2?.submitted_at ||
        latestPlacement2?.created_at ||
        (!storedIs4Skills && p2LrTotal > 0 ? userProfile?.placement_tested_at : undefined)
      const hasPlacement2 = Boolean(latestPlacement2 || p2LrTotal > 0)

      // Tổng hợp điểm đầu vào 4 kỹ năng (L + R + S + W / 1390)
      const p4FromAttempt = latestPlacement4 ? resolveAttemptScores(latestPlacement4) : null
      const p4ListeningFromProfile = Number(
        userProfile?.placement_4skills_listening_score ??
          (storedIs4Skills ? userProfile?.placement_listening_score : 0) ??
          0,
      )
      const p4ReadingFromProfile = Number(
        userProfile?.placement_4skills_reading_score ??
          (storedIs4Skills ? userProfile?.placement_reading_score : 0) ??
          0,
      )
      const p4SpeakingFromProfile = Number(
        userProfile?.placement_4skills_speaking_score ??
          userProfile?.placement_speaking_score ??
          0,
      )
      const p4WritingFromProfile = Number(
        userProfile?.placement_4skills_writing_score ??
          userProfile?.placement_writing_score ??
          0,
      )
      const p4ExplicitLrFromProfile = Number(
        userProfile?.placement_4skills_test_score ??
          (storedIs4Skills ? userProfile?.placement_test_score : 0) ??
          0,
      )

      const p4Listening =
        p4FromAttempt && p4FromAttempt.listening > 0
          ? p4FromAttempt.listening
          : p4ListeningFromProfile
      const p4Reading =
        p4FromAttempt && p4FromAttempt.reading > 0
          ? p4FromAttempt.reading
          : p4ReadingFromProfile
      const p4Speaking =
        p4FromAttempt && p4FromAttempt.speaking > 0
          ? p4FromAttempt.speaking
          : p4SpeakingFromProfile
      const p4Writing =
        p4FromAttempt && p4FromAttempt.writing > 0
          ? p4FromAttempt.writing
          : p4WritingFromProfile

      const p4LrTotal =
        p4Listening + p4Reading > 0
          ? Math.min(990, p4Listening + p4Reading)
          : p4ExplicitLrFromProfile > 0
            ? Math.min(990, p4ExplicitLrFromProfile)
            : (p4FromAttempt?.lrTotal ?? 0)
      const p4SwTotal = Math.min(400, p4Speaking + p4Writing)
      const p4Total = p4LrTotal + p4SwTotal
      const p4TestedAt =
        latestPlacement4?.submitted_at ||
        latestPlacement4?.created_at ||
        (p4Total > 0 ? userProfile?.placement_tested_at : undefined)
      const hasPlacement4 = Boolean(latestPlacement4 || p4Total > 0)

      return {
        attempts2Skills: list2,
        attempts4Skills: list4,
        placement2Summary: {
          hasPlacement: hasPlacement2,
          listening: p2Listening,
          reading: p2Reading,
          lrTotal: p2LrTotal,
          testedAt: p2TestedAt,
        },
        placement4Summary: {
          hasPlacement: hasPlacement4,
          listening: p4Listening,
          reading: p4Reading,
          speaking: p4Speaking,
          writing: p4Writing,
          lrTotal: p4LrTotal,
          swTotal: p4SwTotal,
          total4Skills: p4Total,
          testedAt: p4TestedAt,
        },
      }
    }, [attempts, userProfile])

  const defaultTab: SkillTrackTab = useMemo(() => {
    const has4Data = attempts4Skills.length > 0 || placement4Summary.hasPlacement
    const has2Data = attempts2Skills.length > 0 || placement2Summary.hasPlacement
    if (has4Data && !has2Data) return '4SKILLS'
    if (
      String(userProfile?.placement_skills_type || '').toUpperCase() === '4SKILLS' &&
      has4Data
    ) {
      return '4SKILLS'
    }
    if (!has2Data && has4Data) return '4SKILLS'
    return '2SKILLS'
  }, [
    attempts2Skills.length,
    attempts4Skills.length,
    placement2Summary.hasPlacement,
    placement4Summary.hasPlacement,
    userProfile?.placement_skills_type,
  ])

  const [manualTab, setManualTab] = useState<SkillTrackTab | null>(null)
  const activeTab = manualTab ?? defaultTab
  const is4SkillsTab = activeTab === '4SKILLS'
  const filteredAttempts = is4SkillsTab ? attempts4Skills : attempts2Skills

  const formatDuration = (seconds?: number) => {
    if (!seconds || seconds <= 0) return tUi('0 phút')
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    if (mins === 0) return `${secs}s`
    return `${mins}p ${secs}s`
  }

  const formatDateTime = (dateStr?: string | null) => {
    if (!dateStr) return '-'
    const d = new Date(dateStr)
    if (Number.isNaN(d.getTime())) return '-'
    return d.toLocaleString(uiLocale(), {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    })
  }

  const getScoreBand = (lrScore: number) => {
    if (lrScore >= 855) {
      return {
        text: tUi('C1 Nâng Cao'),
        color: 'text-purple-600 bg-purple-500/10 border-purple-500/20',
      }
    }
    if (lrScore >= 785) {
      return {
        text: tUi('B2+ Giao Tiếp'),
        color: 'text-indigo-600 bg-indigo-500/10 border-indigo-500/20',
      }
    }
    if (lrScore >= 550) {
      return {
        text: tUi('B1 Trung Cấp'),
        color: 'text-blue-600 bg-blue-500/10 border-blue-500/20',
      }
    }
    if (lrScore >= 255) {
      return {
        text: tUi('A2 Sơ Cấp'),
        color: 'text-emerald-600 bg-emerald-500/10 border-emerald-500/20',
      }
    }
    return {
      text: tUi('A1 Bắt Đầu'),
      color: 'text-amber-600 bg-amber-500/10 border-amber-500/20',
    }
  }

  const activePlacementBadge = is4SkillsTab
    ? placement4Summary.hasPlacement && placement4Summary.total4Skills > 0
      ? getScoreBand(placement4Summary.lrTotal)
      : null
    : placement2Summary.hasPlacement && placement2Summary.lrTotal > 0
      ? getScoreBand(placement2Summary.lrTotal)
      : null

  return (
    <div className="space-y-6">
      <AdminTabs
        activeKey={activeTab}
        onChange={(key) => setManualTab(key as SkillTrackTab)}
        items={[
          {
            key: '2SKILLS',
            label: tUi('TOEIC 2 Kỹ Năng (L&R)'),
            icon: BookOpen,
            count: attempts2Skills.length,
          },
          {
            key: '4SKILLS',
            label: tUi('TOEIC 4 Kỹ Năng (L&R + S&W)'),
            icon: Layers,
            count: attempts4Skills.length,
          },
        ]}
      />

      {/* Khối 1: Đánh Giá Năng Lực Đầu Vào TOEIC theo tab 2 kỹ năng / 4 kỹ năng */}
      <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-amber-500 to-orange-600 flex items-center justify-center text-white shadow-xs">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                {is4SkillsTab
                  ? tUi('Đánh Giá Năng Lực Đầu Vào TOEIC 4 Kỹ Năng')
                  : tUi('Đánh Giá Năng Lực Đầu Vào TOEIC 2 Kỹ Năng')}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {is4SkillsTab
                  ? tUi('Tổng hợp 4 kỹ năng Nghe, Đọc (990) và Nói, Viết (400) — Tổng tối đa 1390 điểm')
                  : tUi('Điểm số bài kiểm tra trình độ ban đầu 2 kỹ năng (Nghe & Đọc) để thiết lập lộ trình học tập')}
              </p>
            </div>
          </div>

          {activePlacementBadge && (
            <div
              className={`px-3 py-1 rounded-xl text-xs font-bold border self-start sm:self-auto ${activePlacementBadge.color}`}
            >
              {activePlacementBadge.text}
            </div>
          )}
        </div>

        {is4SkillsTab ? (
          placement4Summary.hasPlacement ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3 pt-2">
              <div className="p-4 rounded-2xl bg-gradient-to-br from-blue-50/80 to-indigo-50/70 dark:from-blue-950/30 dark:to-indigo-950/30 border border-blue-200/80 dark:border-blue-800/60">
                <span className="text-[11px] font-semibold text-blue-700 dark:text-blue-300">
                  {tUi('Tổng điểm 4 kỹ năng')}
                </span>
                <div className="flex items-baseline gap-1.5 mt-1">
                  <span className="text-2xl font-black text-slate-900 dark:text-slate-100 tabular-nums">
                    {placement4Summary.total4Skills}
                  </span>
                  <span className="text-xs font-semibold text-slate-400">/ 1390</span>
                </div>
                <p className="text-[10.5px] font-semibold text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                  L&R {placement4Summary.lrTotal}/990 · S&W {placement4Summary.swTotal}/400
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-blue-600 dark:text-blue-400">
                  <Headphones className="w-3.5 h-3.5" />
                  <span>Listening</span>
                </div>
                <p className="text-xl font-bold text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
                  {placement4Summary.listening}{' '}
                  <span className="text-xs font-normal text-slate-400">/ 495</span>
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Reading</span>
                </div>
                <p className="text-xl font-bold text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
                  {placement4Summary.reading}{' '}
                  <span className="text-xs font-normal text-slate-400">/ 495</span>
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                  <Mic className="w-3.5 h-3.5" />
                  <span>Speaking</span>
                </div>
                <p className="text-xl font-bold text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
                  {placement4Summary.speaking}{' '}
                  <span className="text-xs font-normal text-slate-400">/ 200</span>
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-purple-600 dark:text-purple-400">
                  <PenTool className="w-3.5 h-3.5" />
                  <span>Writing</span>
                </div>
                <p className="text-xl font-bold text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
                  {placement4Summary.writing}{' '}
                  <span className="text-xs font-normal text-slate-400">/ 200</span>
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>{tUi('Ngày kiểm tra')}</span>
                </div>
                <p className="text-xs font-bold text-slate-900 dark:text-slate-100 mt-2 truncate">
                  {formatDateTime(placement4Summary.testedAt)}
                </p>
              </div>
            </div>
          ) : (
            <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-dashed border-slate-200 dark:border-slate-700 text-center space-y-1">
              <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
                {tUi('Học viên chưa thực hiện bài kiểm tra đầu vào 4 kỹ năng')}
              </p>
              <p className="text-[11px] text-slate-400 dark:text-slate-500">
                {tUi('Điểm 4 kỹ năng (Nghe, Đọc, Nói, Viết) sẽ tự động cập nhật sau khi học viên nộp bài.')}
              </p>
            </div>
          )
        ) : placement2Summary.hasPlacement ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60">
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                {tUi('Tổng điểm đầu vào')}
              </span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-2xl font-black text-slate-900 dark:text-slate-100 tabular-nums">
                  {placement2Summary.lrTotal}
                </span>
                <span className="text-xs font-semibold text-slate-400">/ 990</span>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-blue-600 dark:text-blue-400">
                <Headphones className="w-3.5 h-3.5" />
                <span>Listening</span>
              </div>
              <p className="text-xl font-bold text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
                {placement2Summary.listening}{' '}
                <span className="text-xs font-normal text-slate-400">/ 495</span>
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                <BookOpen className="w-3.5 h-3.5" />
                <span>Reading</span>
              </div>
              <p className="text-xl font-bold text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
                {placement2Summary.reading}{' '}
                <span className="text-xs font-normal text-slate-400">/ 495</span>
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                <Calendar className="w-3.5 h-3.5" />
                <span>{tUi('Ngày kiểm tra')}</span>
              </div>
              <p className="text-xs font-bold text-slate-900 dark:text-slate-100 mt-1.5 truncate">
                {formatDateTime(placement2Summary.testedAt)}
              </p>
            </div>
          </div>
        ) : (
          <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-dashed border-slate-200 dark:border-slate-700 text-center space-y-1">
            <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
              {tUi('Học viên chưa thực hiện bài kiểm tra đầu vào 2 kỹ năng')}
            </p>
            <p className="text-[11px] text-slate-400 dark:text-slate-500">
              {tUi('Điểm số sẽ được cập nhật tự động ngay khi học viên hoàn thành bài test đầu vào.')}
            </p>
          </div>
        )}
      </div>

      {/* Khối 2: Lịch Sử Thi & Luyện Đề TOEIC theo tab 2 kỹ năng / 4 kỹ năng */}
      <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-500/10 text-blue-600 flex items-center justify-center shadow-xs">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                {is4SkillsTab
                  ? tUi('Lịch Sử Thi & Luyện Đề TOEIC 4 Kỹ Năng')
                  : tUi('Lịch Sử Thi & Luyện Đề TOEIC 2 Kỹ Năng')}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {tUi('Toàn bộ các lần thi thử, bài test đầu vào và kết quả chi tiết từng lần làm')}
              </p>
            </div>
          </div>

          <span className="px-3 py-1 rounded-full text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 shrink-0">
            {filteredAttempts.length} {tUi('lượt thi')}
          </span>
        </div>

        {isLoading ? (
          <div className="py-12 flex flex-col items-center justify-center space-y-2">
            <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
            <span className="text-xs text-slate-400">{tUi('Đang tải lịch sử thi...')}</span>
          </div>
        ) : filteredAttempts.length === 0 ? (
          <div className="p-8 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-dashed border-slate-200 dark:border-slate-700 text-center space-y-1">
            <Award className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
            <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
              {is4SkillsTab
                ? tUi('Chưa có lượt thi 4 kỹ năng nào')
                : tUi('Chưa có lượt thi 2 kỹ năng nào')}
            </p>
            <p className="text-[11px] text-slate-400 dark:text-slate-500">
              {tUi('Học viên chưa nộp bài thi thuộc nhóm kỹ năng này trên hệ thống.')}
            </p>
          </div>
        ) : (
          <div className="rounded-2xl bg-white dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/20 text-slate-700 dark:text-slate-200 font-bold text-[13px] tracking-wide">
                    <th className="py-3 px-4 text-center whitespace-nowrap">{tUi('Bài thi')}</th>
                    <th className="py-3 px-4 text-center whitespace-nowrap">{tUi('Loại đề')}</th>
                    <th className="py-3 px-4 text-center whitespace-nowrap">
                      {is4SkillsTab ? tUi('Tổng điểm (4 kỹ năng)') : tUi('Điểm TOEIC')}
                    </th>
                    <th className="py-3 px-4 text-center whitespace-nowrap">
                      {is4SkillsTab ? tUi('Kỹ năng (L / R / S / W)') : tUi('Kỹ năng (L / R)')}
                    </th>
                    <th className="py-3 px-4 text-center whitespace-nowrap">{tUi('Độ chính xác')}</th>
                    <th className="py-3 px-4 text-center whitespace-nowrap">{tUi('Thời gian')}</th>
                    <th className="py-3 px-4 text-center whitespace-nowrap">{tUi('Ngày nộp')}</th>
                    <th className="py-3 px-4 text-center whitespace-nowrap">{tUi('Thao tác')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-xs">
                  {filteredAttempts.map((att) => {
                    const isPlacement = isPlacementAttempt(att)
                    const scores = resolveAttemptScores(att)
                    const badge = getScoreBand(scores.lrTotal)
                    return (
                      <tr
                        key={att._id}
                        className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-3 px-4">
                          <p className="font-semibold text-slate-900 dark:text-slate-100">
                            {att.exam_title || tUi('Đề thi TOEIC')}
                          </p>
                          <span className="text-[10px] text-slate-400">{att.exam_code}</span>
                        </td>

                        <td className="py-3 px-4 text-center">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                              isPlacement
                                ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'
                                : 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20'
                            }`}
                          >
                            {isPlacement ? <Sparkles className="w-3 h-3" /> : null}
                            <span>
                              {isPlacement ? tUi('Test đầu vào') : tUi('Luyện đề Full')}
                            </span>
                          </span>
                        </td>

                        <td className="py-3 px-4 text-center">
                          {is4SkillsTab ? (
                            <div className="flex flex-col items-center gap-1">
                              <div className="flex items-center justify-center gap-2">
                                <span className="font-black text-sm text-slate-900 dark:text-slate-100 tabular-nums">
                                  {scores.total4Skills}
                                  <span className="text-[10px] font-semibold text-slate-400 ml-0.5">
                                    /1390
                                  </span>
                                </span>
                                <span
                                  className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${badge.color}`}
                                >
                                  {badge.text}
                                </span>
                              </div>
                              <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                                L&R {scores.lrTotal}/990 · S&W {scores.swTotal}/400
                              </span>
                            </div>
                          ) : (
                            <div className="flex items-center justify-center gap-2">
                              <span className="font-black text-sm text-slate-900 dark:text-slate-100 tabular-nums">
                                {scores.lrTotal}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${badge.color}`}
                              >
                                {badge.text}
                              </span>
                            </div>
                          )}
                        </td>

                        <td className="py-3 px-4 text-center text-slate-600 dark:text-slate-400 tabular-nums whitespace-nowrap">
                          <span className="font-semibold text-blue-600 dark:text-blue-400">
                            {scores.listening}
                          </span>
                          <span className="mx-1 text-slate-300">/</span>
                          <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                            {scores.reading}
                          </span>
                          {is4SkillsTab && (
                            <>
                              <span className="mx-1 text-slate-300">/</span>
                              <span className="font-semibold text-amber-600 dark:text-amber-400">
                                {scores.speaking}
                              </span>
                              <span className="mx-1 text-slate-300">/</span>
                              <span className="font-semibold text-purple-600 dark:text-purple-400">
                                {scores.writing}
                              </span>
                            </>
                          )}
                        </td>

                        <td className="py-3 px-4 text-center">
                          <div className="flex items-center justify-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>
                              {att.correct_questions}/{att.total_questions}
                            </span>
                          </div>
                        </td>

                        <td className="py-3 px-4 text-center text-slate-500 dark:text-slate-400">
                          <div className="flex items-center justify-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-slate-400" />
                            <span>{formatDuration(att.total_time_seconds)}</span>
                          </div>
                        </td>

                        <td className="py-3 px-4 text-center text-slate-500 dark:text-slate-400">
                          {formatDateTime(att.submitted_at || att.created_at)}
                        </td>

                        <td className="py-3 px-4 text-center">
                          <button
                            type="button"
                            onClick={() => navigate(`/users/${userId}/attempts/${att._id}`)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-500/10 hover:bg-blue-500/20 text-blue-600 dark:text-blue-400 border border-blue-500/20 text-xs font-bold transition-all cursor-pointer shadow-2xs"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>{tUi('Chi tiết')}</span>
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

// Bộ component tiêu đề trang và các ô bảng dùng chung để đồng bộ thiết kế toàn bộ mục Chấm điểm & Phúc khảo.

import type { ReactNode } from 'react'
import dayjs from 'dayjs'
import { Button, Popover, Tooltip } from 'antd'
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  EyeOff,
  FileCheck2,
  MessageSquareText,
  RotateCcw,
  Sparkles,
} from 'lucide-react'
import { practiceDateLabel } from '@/features/submissions/helpers/practice.submission.display'
import { resolveMediaUrl } from '@/lib/media.utils'
import { tUi, useUiLanguage } from '@/i18n/ui.text'

export interface SubmissionPageHeaderProps {
  title: string
  subtitle: string
  isRefreshing: boolean
  onRefresh: () => void
}

export function SubmissionPageHeader({
  title,
  subtitle,
  isRefreshing,
  onRefresh,
}: SubmissionPageHeaderProps) {
  useUiLanguage()
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div className="flex items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
          <FileCheck2 className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            {title}
          </h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {subtitle}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={onRefresh}
        disabled={isRefreshing}
        className="flex items-center gap-2 h-9 px-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer shadow-2xs shrink-0 self-start sm:self-auto disabled:opacity-60"
      >
        <RotateCcw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-indigo-500' : ''}`} />
        <span>{tUi('Làm mới')}</span>
      </button>
    </div>
  )
}

export interface SubmissionStudentCellProps {
  displayName: string
  email?: string | null
  userId: string
  avatarSrc?: string | null
}

export function SubmissionStudentCell({
  displayName,
  email,
  userId,
  avatarSrc,
}: SubmissionStudentCellProps) {
  const initials = (displayName.charAt(0) || 'H').toUpperCase()
  return (
    <div className="flex items-center gap-2.5 min-w-0 w-full">
      <div className="relative w-8 h-8 rounded-xl bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center font-bold text-white text-[11px] shrink-0 shadow-2xs overflow-hidden">
        <span>{initials}</span>
        {avatarSrc ? (
          <img
            src={resolveMediaUrl(avatarSrc)}
            alt={displayName}
            className="absolute inset-0 w-full h-full object-cover"
            onError={(e) => {
              e.currentTarget.style.display = 'none'
            }}
          />
        ) : null}
      </div>
      <div className="min-w-0 flex-1">
        <Tooltip title={displayName} placement="topLeft" mouseEnterDelay={0.3}>
          <p className="font-semibold text-slate-900 dark:text-slate-100 text-xs truncate block w-full">
            {displayName}
          </p>
        </Tooltip>
        {email ? (
          <p className="text-[11px] text-slate-400 truncate block w-full" title={email}>
            {email}
          </p>
        ) : (
          <p className="text-[11px] text-slate-400 font-mono truncate block w-full" title={userId}>
            ID: {userId.slice(-6)}
          </p>
        )}
      </div>
    </div>
  )
}

export function SubmissionTypeBadge({
  label,
  sublabel,
}: {
  label: string
  sublabel?: string | null
}) {
  return (
    <div className="inline-flex flex-col items-center gap-0.5 max-w-full">
      <span
        className="inline-flex items-center px-2.5 py-0.5 rounded-xl text-[11px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 whitespace-nowrap max-w-full truncate"
        title={label}
      >
        {label}
      </span>
      {sublabel ? (
        <span className="text-[10px] font-medium text-slate-400 dark:text-slate-500 whitespace-nowrap">
          {sublabel}
        </span>
      ) : null}
    </div>
  )
}

function BlindHiddenBadge() {
  useUiLanguage()
  return (
    <Tooltip title={tUi('Điểm và đánh giá được ẩn trong luồng chấm độc lập')}>
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10.5px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200/80 dark:border-slate-700 whitespace-nowrap">
        <EyeOff className="w-3 h-3 shrink-0" />
        <span>{tUi('Ẩn độc lập')}</span>
      </span>
    </Tooltip>
  )
}

export function SubmissionAiScoreCell({
  blindRequired,
  scoreLabel,
}: {
  blindRequired?: boolean
  scoreLabel: string | null
}) {
  if (blindRequired) return <BlindHiddenBadge />
  if (!scoreLabel) {
    return <span className="text-xs text-slate-400">—</span>
  }
  return (
    <span className="font-bold font-mono text-xs text-indigo-600 dark:text-indigo-400 whitespace-nowrap">
      {scoreLabel}
    </span>
  )
}

export interface SubmissionTeacherAssessmentData {
  score: number
  maxScore?: number
  reviewer: string
  feedback?: string | null
  reviewedAt?: string | null
  discrepancy?: {
    label: string
    isLarge: boolean
    rechecked?: boolean
    tooltip?: string
  } | null
}

export function SubmissionTeacherAssessmentCell({
  blindRequired,
  assessment,
}: {
  blindRequired?: boolean
  assessment: SubmissionTeacherAssessmentData | null
}) {
  useUiLanguage()
  if (blindRequired) return <BlindHiddenBadge />
  if (!assessment) {
    return (
      <span className="text-xs text-slate-400 dark:text-slate-500 whitespace-nowrap">
        {tUi('Chưa chấm')}
      </span>
    )
  }
  const maxScore = assessment.maxScore ?? 100
  return (
    <div className="flex flex-col items-center gap-0.5 min-w-0">
      <strong className="font-mono text-xs text-emerald-700 dark:text-emerald-300 whitespace-nowrap">
        {assessment.score}/{maxScore}
      </strong>
      {assessment.discrepancy?.isLarge ? (
        <Tooltip
          title={
            assessment.discrepancy.tooltip ||
            (assessment.discrepancy.rechecked
              ? tUi('Chênh lệch lớn so với AI — giáo viên đã rà soát lại và xác nhận')
              : tUi('Chênh lệch lớn so với đánh giá tự động của AI'))
          }
          mouseEnterDelay={0.2}
        >
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold whitespace-nowrap ${
              assessment.discrepancy.rechecked
                ? 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-300'
                : 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300'
            }`}
          >
            <AlertTriangle className="w-2.5 h-2.5 shrink-0" />
            <span>{assessment.discrepancy.label}</span>
          </span>
        </Tooltip>
      ) : null}
      <Tooltip title={assessment.reviewer} mouseEnterDelay={0.3}>
        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[136px]">
          {assessment.reviewer}
        </p>
      </Tooltip>
      {assessment.feedback ? (
        <Popover
          trigger="click"
          title={tUi('Nhận xét của giáo viên')}
          content={
            <div className="max-h-80 w-80 max-w-[75vw] overflow-y-auto">
              <p className="whitespace-pre-wrap break-words text-sm leading-6">
                {assessment.feedback}
              </p>
              <p className="mt-3 text-xs text-slate-500">
                {assessment.reviewer} · {practiceDateLabel(assessment.reviewedAt)}
              </p>
            </div>
          }
        >
          <Button
            type="link"
            size="small"
            icon={<MessageSquareText size={12} />}
            className="!h-auto !px-1 !py-0 !text-[11px] font-medium"
          >
            {tUi('Xem nhận xét')}
          </Button>
        </Popover>
      ) : null}
    </div>
  )
}

export type SubmissionStatusTone = 'emerald' | 'amber' | 'rose' | 'indigo' | 'blue' | 'slate'

const STATUS_TONE_CLASSES: Record<SubmissionStatusTone, string> = {
  emerald:
    'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800',
  amber:
    'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800',
  rose:
    'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-800',
  indigo:
    'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-400 border-indigo-200 dark:border-indigo-800',
  blue:
    'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-800',
  slate:
    'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700',
}

export function SubmissionStatusBadge({
  label,
  tone,
  icon = 'none',
  tooltip,
  resultTag,
}: {
  label: string
  tone: SubmissionStatusTone
  icon?: 'check' | 'clock' | 'sparkles' | 'alert' | 'none'
  tooltip?: string
  resultTag?: { label: string; passed: boolean } | null
}) {
  const iconNode: ReactNode =
    icon === 'check' ? (
      <CheckCircle2 className="w-3 h-3 shrink-0" />
    ) : icon === 'clock' ? (
      <Clock className="w-3 h-3 shrink-0" />
    ) : icon === 'sparkles' ? (
      <Sparkles className="w-3 h-3 shrink-0 text-indigo-500" />
    ) : icon === 'alert' ? (
      <AlertCircle className="w-3 h-3 shrink-0" />
    ) : null

  const badge = (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold border whitespace-nowrap ${STATUS_TONE_CLASSES[tone]}`}
    >
      {iconNode}
      <span>{label}</span>
    </span>
  )

  return (
    <div className="inline-flex flex-col items-center gap-1">
      {tooltip ? <Tooltip title={tooltip}>{badge}</Tooltip> : badge}
      {resultTag ? (
        <span
          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] leading-none font-bold border whitespace-nowrap ${
            resultTag.passed
              ? 'bg-emerald-50/80 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-200/80 dark:border-emerald-800/80'
              : 'bg-rose-50/80 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 border-rose-200/80 dark:border-rose-800/80'
          }`}
        >
          {resultTag.label}
        </span>
      ) : null}
    </div>
  )
}

export function SubmissionDateCell({ date }: { date?: string | null }) {
  if (!date) return <span className="text-slate-400 text-xs">—</span>
  const parsed = dayjs(date)
  if (!parsed.isValid()) return <span className="text-slate-400 text-xs">—</span>
  return (
    <div className="font-mono text-[11.5px] leading-tight text-slate-600 dark:text-slate-400 whitespace-nowrap">
      <div className="font-medium text-slate-700 dark:text-slate-300">
        {parsed.format('DD/MM/YYYY')}
      </div>
      <div className="text-[10.5px] text-slate-400 dark:text-slate-500">
        {parsed.format('HH:mm:ss')}
      </div>
    </div>
  )
}

export function SubmissionActionButton({
  label,
  onClick,
}: {
  label: string
  onClick: () => void
}) {
  return (
    <Button
      size="small"
      type="primary"
      ghost
      onClick={onClick}
      className="rounded-xl text-xs font-semibold whitespace-nowrap px-2.5"
    >
      {label}
    </Button>
  )
}

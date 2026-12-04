// Hiển thị điểm, người chấm và nhận xét gốc của giáo viên trong danh sách bài nộp.
import { Button, Popover } from 'antd'
import { MessageSquareText } from 'lucide-react'
import type { PracticeSubmission } from '@/features/submissions/services/practice.review.service'
import { practiceTeacherAssessment } from '@/features/submissions/helpers/practice.teacher.assessment'
import { practiceDateLabel } from '@/features/submissions/helpers/practice.submission.display'

export function PracticeTeacherAssessmentCell({ item }: { item: PracticeSubmission }) {
  if (item.blind_required) return <span className="text-xs text-slate-500">Ẩn khi chấm độc lập</span>
  const assessment = practiceTeacherAssessment(item)
  if (!assessment) return <span className="text-xs text-slate-400">Chưa có đánh giá của giáo viên</span>
  return <div className="space-y-1">
    <strong className="text-xs text-emerald-700 dark:text-emerald-300">{assessment.score}/100</strong>
    <p className="break-words text-[11px] text-slate-500">{assessment.reviewer}</p>
    {assessment.assigned_by_admin && <p className="text-[10px] text-slate-500">Phiếu được quản trị gán lại</p>}
    {assessment.feedback ? <Popover trigger="click" title="Nhận xét của giáo viên" content={<div className="max-h-80 w-80 max-w-[75vw] overflow-y-auto"><p className="whitespace-pre-wrap break-words text-sm leading-6">{assessment.feedback}</p><p className="mt-3 text-xs text-slate-500">{assessment.reviewer} · {practiceDateLabel(assessment.reviewed_at)}</p></div>}>
      <Button type="link" size="small" icon={<MessageSquareText size={13} />}>Xem nhận xét</Button>
    </Popover> : <p className="text-[11px] text-slate-400">Chưa có nhận xét</p>}
  </div>
}

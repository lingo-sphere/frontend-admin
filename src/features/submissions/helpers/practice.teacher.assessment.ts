// Lấy điểm và nhận xét từ phiếu giáo viên có nguồn xác thực, tách khỏi kết quả AI.
import type { PracticeReview, PracticeSubmission } from '@/features/submissions/services/practice.review.service'

export interface TeacherAssessmentDisplay {
  score: number
  feedback: string | null
  reviewer: string
  reviewed_at?: string
  assigned_by_admin?: boolean
}

const teacherMethods = new Set(['RUBRIC', 'KEEP', 'TOTAL_LEGACY', 'TEACHER_INDEPENDENT', 'TEACHER_CONSENSUS', 'ADMIN_ASSIGNED_TEACHER_REVIEW'])

function fromReview(review: Pick<PracticeReview, 'reviewer_id' | 'grading_method' | 'score' | 'feedback' | 'reviewer_name' | 'reviewed_at'> | null | undefined): TeacherAssessmentDisplay | null {
  if (!review || !review.reviewer_id || !teacherMethods.has(review.grading_method || '') || typeof review.score !== 'number' || !Number.isFinite(review.score)) return null
  return { score: review.score, feedback: review.feedback?.trim() || null, reviewer: review.reviewer_name || review.reviewer_id, reviewed_at: review.reviewed_at, assigned_by_admin: review.grading_method === 'ADMIN_ASSIGNED_TEACHER_REVIEW' }
}

export function practiceTeacherAssessment(item: Pick<PracticeSubmission, 'blind_required' | 'score_source' | 'teacher_consensus_summary' | 'review' | 'review_history'>): TeacherAssessmentDisplay | null {
  if (item.blind_required) return null
  const summary = item.teacher_consensus_summary
  if (['TEACHER_INDEPENDENT', 'TEACHER_CONSENSUS'].includes(item.score_source || '') && summary && Number.isFinite(summary.score)) {
    const teacher = summary.ratings?.[0]
    return { score: summary.score, feedback: summary.feedback?.trim() || null, reviewer: teacher?.label || teacher?.reviewer_id || 'Giáo viên', reviewed_at: summary.finalized_at }
  }
  const current = fromReview(item.review)
  if (current && item.review?.status === 'RESOLVED') return current
  for (const entry of [...(item.review_history || [])].reverse()) {
    const assessment = fromReview(entry)
    if (assessment) return assessment
  }
  return null
}

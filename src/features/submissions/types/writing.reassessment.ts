// Kiểu dữ liệu phiên bản AI chấm lại Writing, tách khỏi quyết định điểm của giáo viên.
import type { TaskAssessment, ScorePolicy } from '@/features/submissions/helpers/teacher.grading'

export type WritingCriterionKey = 'task_achievement' | 'grammatical_accuracy' | 'lexical_resource' | 'coherence' | 'naturalness' | 'register'

export interface IndependentWritingAssessment {
  reassessment_id: string
  run_id: string
  assessed_at: string
  assessment_version: string
  approval_status: 'PENDING_TEACHER_REVIEW'
  overall_score: number
  raw_score: number
  max_score: number
  grading_standard: string
  grading_version: string
  summary: string
  criteria_scores: Record<WritingCriterionKey, number>
  criteria_feedback: Record<WritingCriterionKey, { comment: string }>
  rubric_snapshot: { weights: Record<WritingCriterionKey, number>; rubric_policy: string }
  task_assessment: TaskAssessment
  score_policy: ScorePolicy
  strengths: string[]
  corrections: Array<{ original: string; corrected: string; category: string; explanation: string }>
  mechanics_feedback: string
  actionable_tips: string[]
}

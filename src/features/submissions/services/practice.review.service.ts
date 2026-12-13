// Service xử lý API quản lý bài nộp và phúc khảo phần luyện tập Speaking và Writing.
import { api } from "@/services/api.client";
import type { TeacherRubric, TeacherGrading } from '@/features/submissions/helpers/teacher.grading';
import type { IndependentWritingAssessment } from '@/features/submissions/types/writing.reassessment';

export type PracticeSkill = "SPEAKING" | "WRITING";
export interface PracticeReview {
  status: "REQUESTED" | "CLAIMED" | "RESOLVED";
  claimed_by?: string; claimed_name?: string; claimed_at?: string;
  reason?: string;
  requested_at?: string;
  reviewer_id?: string;
  reviewer_name?: string;
  reviewed_at?: string;
  feedback?: string;
  decision?: "KEEP" | "ADJUST";
  score?: number;
  raw_score?: number | null;
  max_score?: number;
  grading_standard?: string;
  grading_method?: string;
  teacher_grading?: {
    criteria_scores?: Record<string, number | null> | null;
    raw_score?: number | null;
    overall_score?: number | null;
    max_score?: number | null;
    rubric_snapshot?: TeacherRubric | null;
  } | null;
}
export interface PracticeSubmission {
  grading_claims?: import('../helpers/grading.claim').GradingClaim[];
  read_only?: boolean;
  blind_required?: boolean;
  grading_status?: string;
  id: string;
  skill: PracticeSkill;
  user_id: string;
  user_full_name?: string | null;
  user_email?: string | null;
  user_avatar?: string | null;
  title?: string;
  exercise_type?: string;
  overall_score: number | null;
  ai_score: number | null;
  raw_score?: number | null;
  original_ai_raw_score?: number | null;
  max_score?: number;
  grading_standard?: string;
  grading_version?: string;
  grading_origin?: string;
  score_source?: string;
  teacher_consensus_summary?: { score: number; feedback?: string; finalized_at?: string; ratings?: Array<{ reviewer_id: string; reviewer_name?: string | null; label?: string; score: number; feedback?: string }> } | null;
  official_score_approval?: { source: string; reassessment_id: string; batch_id: string; approved_at: string } | null;
  teacher_rubric?: TeacherRubric | null;
  requires_teacher_grading?: boolean;
  revision: number;
  can_claim?: boolean;
  review: PracticeReview | null;
  submitted_at?: string;
  created_at?: string;
  completed_at?: string | null;
  attempt_number?: number;
  version_number?: number;
  word_count?: number;
  recording_duration_seconds?: number;
  writing_time_seconds?: number;
  record_type?: "RESULT" | "GRADING_REQUEST";
  error?: string;
  status?: string;
  content?: string;
  transcription?: string;
  audio_url?: string;
  task_snapshot?: Record<string, unknown>;
  ai_evaluation?: Record<string, unknown>;
  dialogue_turns_results?: Array<{
    turn_number: number;
    audio_url?: string;
    audio_data?: string;
    recording_media_id?: string;
    user_transcription?: string;
  }>;
  review_history?: Array<
    Omit<PracticeReview, 'status'> & { status?: PracticeReview['status'] | 'PENDING_TEACHER_REVIEW'; previous_score?: number | null; score: number; previous_raw_score?: number | null; raw_score?: number | null; max_score?: number; grading_standard?: string; revision: number; grading_method?: string; reassessment_id?: string; independent_assessment?: IndependentWritingAssessment }
  >;
}
export interface PracticeSubmissionList {
  items: PracticeSubmission[];
  total: number;
  pending: number;
  reviewed?: number;
  page: number;
  limit: number;
}
export const practiceReviewService = {
  claim: (skill: PracticeSkill, id: string, release = false, expected_revision?: number) => api.post<PracticeSubmission>(`/practice/admin/submissions/${skill}/${id}/claim`, { release, expected_revision }),
  list: (skill: PracticeSkill, params: Record<string, unknown>) =>
    api.get<PracticeSubmissionList>(
      `/practice/admin/submissions/${skill}`,
      params,
    ),
  detail: (skill: PracticeSkill, id: string) =>
    api.get<PracticeSubmission>(`/practice/admin/submissions/${skill}/${id}`),
  decide: (
    skill: PracticeSkill,
    id: string,
    data: {
      expected_revision: number;
      decision: "KEEP" | "ADJUST";
      score?: number;
      feedback: string;
      teacher_grading?: TeacherGrading;
    },
  ) => api.post(`/practice/admin/submissions/${skill}/${id}/review`, data),
  retry: (skill: PracticeSkill, id: string) =>
    api.post(`/practice/admin/submission-requests/${skill}/${id}/retry`),
};

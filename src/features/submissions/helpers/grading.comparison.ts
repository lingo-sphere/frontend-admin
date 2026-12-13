/** Preview of the server policy: absolute points on the normalized 0–100 scale. */
export const AI_TEACHER_TOLERANCE_POINTS = 5
export const AI_TEACHER_LARGE_DISCREPANCY_POINTS = 15
export const AI_TEACHER_TOEIC_LARGE_DISCREPANCY_RAW = 1

export type DiscrepancyReason = 'SCORE_GAP' | 'OUTCOME_MISMATCH'
export type DiscrepantAreaKind =
  | 'CRITERION'
  | 'TASK_OUTCOME'
  | 'HOLISTIC_SCORE'
  | 'OBJECTIVE_QUESTION'

export interface DiscrepantArea {
  kind: DiscrepantAreaKind
  key: string
  label: string
  severity: 'HIGH' | 'MODERATE'
  hint: string
  question_index?: number
  teacher_value?: number | string | null
}

export interface CriterionComparisonItem {
  key: string
  label: string
  ai_score: number | null
  teacher_score: number | null
  delta_points: number | null
  is_large: boolean
}

export interface DiscrepancyEvaluationInput {
  aiScore: unknown
  teacherScore: unknown
  aiRawScore?: unknown
  teacherRawScore?: unknown
  maxScore?: unknown
  gradingStandard?: unknown
  aiOutcome?: unknown
  teacherOutcome?: unknown
}

export interface DiscrepancyEvaluation {
  is_large: boolean
  reasons: DiscrepancyReason[]
  standard: 'PRACTICAL' | 'TOEIC'
  unit: 'POINTS_100' | 'TOEIC_RAW'
  threshold_points: number
  ai_score: number | null
  teacher_score: number | null
  delta_points: number | null
  absolute_delta_points: number | null
  ai_raw_score: number | null
  teacher_raw_score: number | null
  raw_delta: number | null
  max_score: number
  ai_outcome: string | null
  teacher_outcome: string | null
}

const OUTCOME_ALIASES: Record<string, string> = {
  ON_TOPIC: 'ON_TASK',
  PARTIAL_TASK: 'PARTIAL',
  VALID: 'ON_TASK',
  PASS: 'ON_TASK',
}

function normalizeOutcome(value: unknown): string | null {
  if (typeof value !== 'string' || !value.trim()) return null
  const upper = value.trim().toUpperCase()
  const mapped = OUTCOME_ALIASES[upper] || upper
  return ['ON_TASK', 'PARTIAL', 'OFF_TOPIC', 'UNGRADABLE'].includes(mapped) ? mapped : null
}

export function gradingComparison(aiScore: unknown, teacherScore: unknown) {
  const valid = (score: unknown): score is number => typeof score === 'number' && Number.isFinite(score) && score >= 0 && score <= 100
  const available = valid(aiScore) && valid(teacherScore)
  const delta = available ? Math.round((teacherScore - aiScore) * 1e6) / 1e6 : null
  return { version: 'ai-teacher-delta-v2', threshold_points: AI_TEACHER_TOLERANCE_POINTS,
    ai_score: valid(aiScore) ? aiScore : null, teacher_score: valid(teacherScore) ? teacherScore : null,
    delta_points: delta, absolute_delta_points: delta === null ? null : Math.abs(delta),
    status: delta === null ? 'UNAVAILABLE' : Math.abs(delta) > AI_TEACHER_TOLERANCE_POINTS ? 'REVIEW_REQUIRED' : 'WITHIN_TOLERANCE' }
}

export function evaluateDiscrepancy(input: DiscrepancyEvaluationInput): DiscrepancyEvaluation {
  const base = gradingComparison(input.aiScore, input.teacherScore)
  const standard: 'PRACTICAL' | 'TOEIC' = input.gradingStandard === 'TOEIC' ? 'TOEIC' : 'PRACTICAL'
  const maxScore =
    typeof input.maxScore === 'number' && Number.isFinite(input.maxScore) && input.maxScore > 0
      ? input.maxScore
      : 100
  const validRaw = (score: unknown): score is number =>
    typeof score === 'number' && Number.isFinite(score) && score >= 0 && score <= maxScore
  const aiRaw = validRaw(input.aiRawScore) ? input.aiRawScore : null
  const teacherRaw = validRaw(input.teacherRawScore) ? input.teacherRawScore : null
  const rawDelta =
    aiRaw !== null && teacherRaw !== null ? Math.round((teacherRaw - aiRaw) * 1e6) / 1e6 : null

  const useToeicRaw = standard === 'TOEIC' && maxScore <= 10 && rawDelta !== null
  const unit: 'POINTS_100' | 'TOEIC_RAW' = useToeicRaw ? 'TOEIC_RAW' : 'POINTS_100'
  const threshold = useToeicRaw
    ? AI_TEACHER_TOEIC_LARGE_DISCREPANCY_RAW
    : AI_TEACHER_LARGE_DISCREPANCY_POINTS

  const scoreGapLarge = useToeicRaw
    ? Math.abs(rawDelta!) > AI_TEACHER_TOEIC_LARGE_DISCREPANCY_RAW
    : base.absolute_delta_points !== null &&
      base.absolute_delta_points > AI_TEACHER_LARGE_DISCREPANCY_POINTS

  const aiOutcome = normalizeOutcome(input.aiOutcome)
  const teacherOutcome = normalizeOutcome(input.teacherOutcome)
  const severeOff = new Set(['OFF_TOPIC', 'UNGRADABLE'])
  const outcomeMismatch = Boolean(
    aiOutcome &&
      teacherOutcome &&
      ((aiOutcome === 'ON_TASK' && severeOff.has(teacherOutcome)) ||
        (teacherOutcome === 'ON_TASK' && severeOff.has(aiOutcome))),
  )

  const reasons: DiscrepancyReason[] = []
  if (scoreGapLarge) reasons.push('SCORE_GAP')
  if (outcomeMismatch) reasons.push('OUTCOME_MISMATCH')

  return {
    is_large: reasons.length > 0,
    reasons,
    standard,
    unit,
    threshold_points: threshold,
    ai_score: base.ai_score,
    teacher_score: base.teacher_score,
    delta_points: base.delta_points,
    absolute_delta_points: base.absolute_delta_points,
    ai_raw_score: aiRaw,
    teacher_raw_score: teacherRaw,
    raw_delta: rawDelta,
    max_score: maxScore,
    ai_outcome: aiOutcome,
    teacher_outcome: teacherOutcome,
  }
}

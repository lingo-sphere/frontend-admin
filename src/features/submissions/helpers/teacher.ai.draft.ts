import { emptyTeacherDraft, type TeacherDraft, type TeacherRubric } from './teacher.grading'

/** Copy actual AI evidence and scores. Missing judgments stay empty for teacher review. */
export function teacherDraftFromAi(rubric: TeacherRubric | null | undefined, evaluation: Record<string, unknown> | null | undefined, savedReview?: Record<string, unknown> | null): TeacherDraft {
  const criteriaList = Array.isArray(rubric?.criteria) ? rubric.criteria : []
  if (savedReview) {
    const restored = teacherDraftFromAi(rubric, { ...evaluation, ...savedReview })
    const reviewed = savedReview.reviewed_ai_feedback as Record<string, string> | undefined
    restored.aiFeedback = { ...restored.aiFeedback, ...reviewed }
    restored.selectedAiFeedback = Object.keys(reviewed || {}).filter(key => criteriaList.some(c => c.applicable && c.key === key))
    restored.feedbackTags = Array.isArray(savedReview.feedback_tags) ? savedReview.feedback_tags.filter((code): code is string => typeof code === 'string' && Boolean(rubric?.quick_feedback?.some(item => item.code === code))) : []
    return restored
  }
  const draft = emptyTeacherDraft()
  if (!rubric || !evaluation) return draft
  const scores = evaluation.criteria_scores as Record<string, unknown> | undefined
  const feedback = evaluation.criteria_feedback as Record<string, { comment?: unknown }> | undefined
  draft.aiFeedback = {}
  draft.selectedAiFeedback = []
  for (const criterion of criteriaList.filter(c => c.applicable)) {
    const score = scores?.[criterion.key]
    if (typeof score === 'number' && Number.isFinite(score) && score >= 0 && score <= 100) draft.scores[criterion.key] = String(score)
    const comment = feedback?.[criterion.key]?.comment
    if (typeof comment === 'string' && comment.trim()) {
      draft.aiFeedback[criterion.key] = comment.slice(0, 3000)
      draft.selectedAiFeedback.push(criterion.key)
    }
  }
  if (typeof evaluation.raw_score === 'number' && Number.isInteger(evaluation.raw_score)) draft.raw = String(evaluation.raw_score)
  const assessment = evaluation.task_assessment as { outcome?: string; reason?: unknown; requirements?: Array<{ requirement_id: string; status: string; evidence?: string[] }> } | undefined
  if (rubric.task_policy && assessment) {
    if (['ON_TASK', 'PARTIAL', 'OFF_TOPIC', 'UNGRADABLE', 'UNCERTAIN'].includes(assessment.outcome || '')) draft.outcome = assessment.outcome as TeacherDraft['outcome']
    if (typeof assessment.reason === 'string') draft.reason = assessment.reason
    const policyReqs = Array.isArray(rubric.task_policy.requirements) ? rubric.task_policy.requirements : []
    const assessmentReqs = Array.isArray(assessment.requirements) ? assessment.requirements : []
    for (const requirement of policyReqs) {
      const source = assessmentReqs.find(item => item?.requirement_id === requirement.id)
      const evList = Array.isArray(source?.evidence) ? source.evidence.filter((item): item is string => typeof item === 'string') : []
      if (source) draft.requirements[requirement.id] = { status: source.status, evidence: evList.join('\n'), sourceEvidence: evList }
    }
  }
  // Prefer explicit model tags; otherwise map only structured, confirmed errors, never prose or low scores.
  const categoryMap: Record<string, string> = { TENSE: 'verb_tense', VERB_TENSE: 'verb_tense', TENSES_PRESENT_SIMPLE: 'verb_tense', TENSES_PAST_SIMPLE: 'verb_tense', TENSES_PRESENT_PERFECT: 'verb_tense', TENSES_PAST_PERFECT: 'verb_tense', TENSES_FUTURE_SIMPLE: 'verb_tense', TENSES_PRESENT_CONTINUOUS: 'verb_tense', TENSES_PAST_CONTINUOUS: 'verb_tense', SUBJECT_VERB_AGREEMENT: 'subject_verb_agreement', WORD_ORDER: 'word_order', SENTENCE_STRUCTURE: 'sentence_structure', PARALLEL_STRUCTURE: 'sentence_structure', WORD_CHOICE: 'word_choice', LEXICAL_APPROPRIATENESS: 'word_choice', ADJECTIVE_MEANING: 'word_choice', MEANING: 'word_choice', REPETITION: 'repeated_words', COLLOCATION: 'unnatural_expression', LEXICAL_REGISTER: 'inappropriate_register', REGISTER: 'inappropriate_register' }
  const tags = Array.isArray(evaluation.feedback_tags) ? evaluation.feedback_tags.filter((code): code is string => typeof code === 'string') : []
  for (const name of ['grammar_errors', 'vocabulary_errors']) {
    const errors = evaluation[name]
    if (!Array.isArray(errors)) continue
    for (const error of errors) {
      if (!error || error.category === 'STYLE' || error.classification === 'OPTIONAL_STYLE') continue
      const tag = categoryMap[error.rule_code] || categoryMap[error.category]
      if (tag) tags.push(tag)
    }
  }
  if (Array.isArray(evaluation.mispronounced_words) && evaluation.mispronounced_words.length) tags.push('pronunciation')
  if (Array.isArray(evaluation.stress_errors) && evaluation.stress_errors.length) tags.push('stress_intonation')
  draft.feedbackTags = [...new Set(tags)].filter(code => rubric.quick_feedback?.some(option => option.code === code))
  return draft
}

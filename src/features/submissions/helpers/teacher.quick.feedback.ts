import type { TeacherDraft, TeacherRubric } from './teacher.grading'
import { tUi } from '@/i18n/ui.text'

export const quickOutcomes = [
  { value: 'ON_TASK', get label() { return tUi('Đúng trọng tâm') }, get comment() { return tUi('Bài làm đáp ứng yêu cầu chính của đề.') } },
  { value: 'PARTIAL', get label() { return tUi('Thiếu ý / chưa đủ yêu cầu') }, get comment() { return tUi('Bài làm đáp ứng một phần nhưng còn thiếu yêu cầu của đề.') } },
  { value: 'OFF_TOPIC', get label() { return tUi('Lạc đề hoàn toàn') }, get comment() { return tUi('Bài làm không thực hiện nhiệm vụ được yêu cầu trong đề.') } },
  { value: 'UNGRADABLE', get label() { return tUi('Không có nội dung để chấm') }, get comment() { return tUi('Chưa có nội dung có thể đánh giá năng lực theo yêu cầu đề.') } },
] as const

export function selectQuickOutcome(rubric: TeacherRubric, draft: TeacherDraft, outcome: TeacherDraft['outcome']): TeacherDraft {
  const missing = outcome === 'OFF_TOPIC' || outcome === 'UNGRADABLE'
  const generated = quickOutcomes.find(item => item.value === outcome)?.comment || ''
  const replaceReason = !draft.reason.trim() || quickOutcomes.some(item => item.comment === draft.reason)
  const criteria = Array.isArray(rubric?.criteria) ? rubric.criteria : []
  return { ...draft, outcome, reason: replaceReason ? generated : draft.reason,
    ...(missing ? { scores: outcome === 'UNGRADABLE' && rubric.task_policy?.version === 'independent-task-v2'
      ? Object.fromEntries(criteria.filter(c => c.applicable).map(c => [c.key, '0'])) : { ...draft.scores, task_achievement: '0' },
      requirements: Object.fromEntries((rubric.task_policy?.requirements || []).map(r => [r.id, { status: 'MISSING', evidence: '' }])) } : {}) }
}

export function composeTeacherFeedback(rubric: TeacherRubric | null | undefined, draft: TeacherDraft, note: string): string {
  const criteria = Array.isArray(rubric?.criteria) ? rubric.criteria : []
  const outcome = rubric?.task_policy ? quickOutcomes.find(item => item.value === draft.outcome)?.comment : undefined
  const comments = (rubric?.quick_feedback || []).filter(item => draft.feedbackTags?.includes(item.code)).map(item => item.comment)
  const reviewedAi = (draft.selectedAiFeedback || []).map(key => { const comment = draft.aiFeedback?.[key]?.trim(); return comment ? `${criteria.find(c => c.key === key)?.label || key}: ${comment}` : '' })
  return [outcome, ...reviewedAi, ...comments, note.trim()].filter(Boolean).join('\n')
}

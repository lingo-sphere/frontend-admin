import { tUi } from '@/i18n/ui.text'
export interface TeacherRubric {
  skill?: string
  exercise_type?: string
  quick_feedback?: Array<{ code: string; label: string; comment: string; criteria: readonly string[] }>
  task_policy?: { version: string; requirements: Array<{ id: string; text: string }>; partial_caps_enabled: boolean; coverage_mode?: string | null; coverage_available?: boolean; requires_audio_failure_reason?: boolean }
  version: string; standard: string; max_score: number; aggregation: string; description: string; bands: string[]
  criteria: Array<{ key: string; label: string; applicable: boolean; weight: number; guidance: string }>
}
export interface TaskAssessment { outcome: 'ON_TASK' | 'PARTIAL' | 'OFF_TOPIC' | 'UNGRADABLE' | 'UNCERTAIN'; reason: string; requirements: Array<{ requirement_id: string; status: 'MET' | 'PARTIAL' | 'MISSING' | 'UNKNOWN'; evidence: string[] }> }
export interface ScorePolicy { version: string; pre_policy_score: number; final_score: number; applied_cap: number | null; reason_code: string }
export interface TeacherGrading { criteria_scores: Record<string, number | null>; raw_score?: number; task_assessment?: TaskAssessment; feedback_tags?: string[]; reviewed_ai_feedback?: Record<string, string>; teacher_notes?: string; reference_coverage?: number; ungradable_reason?: string }
export interface TeacherDraft { aiFeedback?: Record<string, string>; selectedAiFeedback?: string[]; feedbackTags?: string[]; scores: Record<string, string>; raw: string; outcome: TaskAssessment['outcome'] | ''; reason: string; referenceCoverage?: string; ungradableReason?: string; requirements: Record<string, { status: string; evidence: string; sourceEvidence?: string[] }> }
export const emptyTeacherDraft = (): TeacherDraft => ({ scores: {}, raw: '', outcome: '', reason: '', requirements: {} })
export function teacherDraftIssues(rubric: TeacherRubric | null | undefined, draft: TeacherDraft): string[] {
  if (!rubric || !Array.isArray(rubric.criteria)) return []
  const issues: string[] = []
  const policyRequirements = Array.isArray(rubric.task_policy?.requirements) ? rubric.task_policy.requirements : []
  for (const c of rubric.criteria.filter(c => c.applicable)) {
    const score = draft.scores[c.key]?.trim()
    if (!score) issues.push(tUi('Chưa nhập điểm: {{v0}}.', { v0: c.label }))
    else if (!Number.isFinite(Number(score)) || Number(score) < 0 || Number(score) > 100) issues.push(tUi('Điểm {{v0}} phải từ 0 đến 100.', { v0: c.label }))
  }
  if (rubric.aggregation === 'HOLISTIC' && (!draft.raw.trim() || !Number.isInteger(Number(draft.raw)) || Number(draft.raw) < 0 || Number(draft.raw) > rubric.max_score)) issues.push(tUi('Nhập điểm tác vụ là số nguyên từ 0 đến {{v0}}.', { v0: rubric.max_score }))
  if (rubric.task_policy) {
    if (!draft.outcome || draft.outcome === 'UNCERTAIN') issues.push(tUi('Chưa chọn kết luận ở Mức đáp ứng đề.'))
    if (!draft.reason.trim()) issues.push(tUi('Chưa nhập căn cứ kết luận.'))
    else if (draft.reason.length > 3000) issues.push(tUi('Căn cứ kết luận vượt 3000 ký tự.'))
    for (const r of policyRequirements) {
      const item = draft.requirements[r.id]
      const label = r.id === 'R0' ? tUi('Nhiệm vụ chính') : r.id
      if (!item || !['MET', 'PARTIAL', 'MISSING'].includes(item.status)) issues.push(tUi('Chưa chọn mức thực hiện: {{v0}}.', { v0: label }))
      else if (item.status !== 'MISSING' && !item.evidence.trim()) issues.push(tUi('Chưa ghi dẫn chứng: {{v0}}.', { v0: label }))
      const quotes = item?.sourceEvidence && item.evidence === item.sourceEvidence.join('\n') ? item.sourceEvidence : item?.evidence.trim() ? [item.evidence.trim()] : []
      if (quotes.length > 3 || quotes.some(q => q.length > 1200)) issues.push(tUi('Dẫn chứng {{v0}}: tối đa 3 trích dẫn, mỗi trích dẫn 1200 ký tự.', { v0: label }))
    }
    const achievement = Number(draft.scores.task_achievement)
    const requirements = policyRequirements.map(r => draft.requirements[r.id]?.status)
    if (draft.outcome === 'ON_TASK') {
      if (requirements.some(status => status !== 'MET')) issues.push(tUi('Kết luận đáp ứng đầy đủ yêu cầu tất cả mục ở mức “Đã đáp ứng”.'))
      if (achievement < 80) issues.push(tUi('Kết luận đáp ứng đầy đủ yêu cầu điểm Đáp ứng yêu cầu đề từ 80 trở lên.'))
    } else if (draft.outcome === 'OFF_TOPIC' || draft.outcome === 'UNGRADABLE') {
      if (requirements.some(status => status !== 'MISSING')) issues.push(tUi('Kết luận lệch đề/không có nội dung yêu cầu tất cả mục ở mức “Chưa thực hiện”.'))
      const speaking = Boolean(rubric.task_policy.version?.startsWith('speaking-task-gate-'))
      if (speaking ? achievement > 29 : achievement !== 0) issues.push(speaking ? tUi('Kết luận này yêu cầu điểm Đáp ứng yêu cầu đề từ 0 đến 29.') : tUi('Kết luận này yêu cầu điểm Đáp ứng yêu cầu đề bằng 0.'))
    } else if (draft.outcome === 'PARTIAL') {
      if (achievement <= 0 || achievement >= 80) issues.push(tUi('Kết luận đáp ứng một phần yêu cầu điểm Đáp ứng yêu cầu đề lớn hơn 0 và dưới 80.'))
      if (draft.requirements.R0?.status === 'MISSING') issues.push(tUi('Nếu đáp ứng một phần, Nhiệm vụ chính phải có phần đã thực hiện và dẫn chứng.'))
    }
  }
  if (rubric.task_policy?.version === 'independent-task-v2') {
    if (rubric.task_policy.coverage_available === false) issues.push(tUi('Thiếu văn bản/mục tiêu lượt gốc. Cần khôi phục đề trước khi chấm.'))
    if (rubric.task_policy.coverage_mode === 'REFERENCE_COVERAGE' && ['ON_TASK', 'PARTIAL'].includes(draft.outcome)) {
      const coverage = Number(draft.referenceCoverage)
      if (!draft.referenceCoverage?.trim() || !Number.isFinite(coverage) || coverage < 0 || coverage > 100) issues.push(tUi('Nhập độ bao phủ văn bản từ 0 đến 100.'))
      else if (draft.outcome === 'ON_TASK' ? coverage < 80 : coverage <= 0 || coverage >= 80) issues.push(tUi('Độ bao phủ chưa khớp mức đáp ứng đề.'))
    }
  }
  if ((rubric.task_policy?.requires_audio_failure_reason || (rubric.task_policy?.version === 'independent-task-v2' && rubric.skill === 'SPEAKING')) && draft.outcome === 'UNGRADABLE') {
    if (!draft.ungradableReason) issues.push(tUi('Chọn lý do bài nói không thể chấm.'))
    else if (draft.ungradableReason === 'TECHNICAL_AUDIO') issues.push(tUi('Audio lỗi kỹ thuật cần khôi phục/thu lại; không dùng để chốt 0.'))
  }
  for (const key of draft.selectedAiFeedback || []) {
    const comment = draft.aiFeedback?.[key]?.trim()
    if (!comment) issues.push(tUi('Nhận xét AI đã chọn không được để trống: {{v0}}.', { v0: rubric.criteria.find(c => c.key === key)?.label || key }))
    else if (comment.length > 3000) issues.push(tUi('Nhận xét AI đã chọn vượt 3000 ký tự.'))
  }
  return issues
}
export function teacherDraftInput(rubric: TeacherRubric | null | undefined, draft: TeacherDraft): TeacherGrading | null {
  if (!rubric || !Array.isArray(rubric.criteria) || teacherDraftIssues(rubric, draft).length) return null
  const scores: Record<string, number | null> = {}
  for (const c of rubric.criteria) {
    const text = draft.scores[c.key]?.trim()
    if (c.applicable && (!text || !Number.isFinite(Number(text)) || Number(text) < 0 || Number(text) > 100)) return null
    scores[c.key] = c.applicable ? Number(text) : null
  }
  if (rubric.aggregation === 'HOLISTIC' && (!draft.raw.trim() || !Number.isInteger(Number(draft.raw)))) return null
  let assessment: TaskAssessment | undefined
  if (rubric.task_policy) {
    if (!draft.outcome || draft.outcome === 'UNCERTAIN' || !draft.reason.trim()) return null
    const requirements: TaskAssessment['requirements'] = []
    for (const r of (Array.isArray(rubric.task_policy.requirements) ? rubric.task_policy.requirements : [])) {
      const item = draft.requirements[r.id]
      if (!item || !['MET', 'PARTIAL', 'MISSING'].includes(item.status) || (item.status !== 'MISSING' && !item.evidence.trim())) return null
      requirements.push({ requirement_id: r.id, status: item.status as 'MET' | 'PARTIAL' | 'MISSING', evidence: item.sourceEvidence && item.evidence === item.sourceEvidence.join('\n') ? item.sourceEvidence : item.evidence.trim() ? [item.evidence.trim()] : [] })
    }
    assessment = { outcome: draft.outcome, reason: draft.reason.trim(), requirements }
  }
  return { feedback_tags: draft.feedbackTags || [], reviewed_ai_feedback: Object.fromEntries((draft.selectedAiFeedback || []).map(key => [key, draft.aiFeedback?.[key] || ''])), criteria_scores: scores,
    ...(draft.referenceCoverage?.trim() ? { reference_coverage: Number(draft.referenceCoverage) } : {}),
    ...(draft.ungradableReason ? { ungradable_reason: draft.ungradableReason } : {}),
    ...(rubric.aggregation === 'HOLISTIC' ? { raw_score: Number(draft.raw) } : {}), ...(assessment ? { task_assessment: assessment } : {}) }
}
export function teacherDraftResult(rubric: TeacherRubric | null | undefined, draft: TeacherDraft) {
  if (!rubric || !Array.isArray(rubric.criteria) || rubric.task_policy) return null // v4 preview is computed by the backend.
  const scores: Record<string, number | null> = {}
  for (const c of rubric.criteria) {
    const text = draft.scores[c.key]?.trim()
    if (c.applicable && (!text || !Number.isFinite(Number(text)) || Number(text) < 0 || Number(text) > 100)) return null
    scores[c.key] = c.applicable ? Number(text) : null
  }
  const raw = rubric.aggregation === 'HOLISTIC' ? (draft.raw.trim() === '' ? NaN : Number(draft.raw))
    : Math.round(rubric.criteria.reduce((sum, c) => sum + Number(scores[c.key] || 0) * c.weight, 0) / rubric.criteria.reduce((sum, c) => sum + c.weight, 0))
  if (!Number.isInteger(raw) || raw < 0 || raw > rubric.max_score) return null
  return { input: { feedback_tags: draft.feedbackTags || [], reviewed_ai_feedback: Object.fromEntries((draft.selectedAiFeedback || []).map(key => [key, draft.aiFeedback?.[key] || ''])), criteria_scores: scores, ...(rubric.aggregation === 'HOLISTIC' ? { raw_score: raw } : {}) } as TeacherGrading,
    raw, overall: rubric.standard === 'TOEIC' ? Math.round(raw / rubric.max_score * 100) : raw }
}

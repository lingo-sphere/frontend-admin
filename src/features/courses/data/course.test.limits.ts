// Số câu hỏi bắt buộc theo kỹ năng cho đề cuối chương / cuối khóa.
// Mỗi con số vừa là tối thiểu vừa là tối đa: đề phải có đúng số câu này (đề trống = chưa tạo đề).
// Phải khớp với backend: apps/course-service/src/services/course-test-limits.ts

export type CourseTestKind = 'CHAPTER' | 'FINAL'
export type CourseTestSkill = 'LISTENING' | 'READING' | 'SPEAKING' | 'WRITING'

export interface CourseTestLimits {
  LISTENING: number
  READING: number
  SPEAKING: number
  WRITING: number
  TOTAL: number
}

export type CourseTestSkillCounts = Record<CourseTestSkill, number> & { TOTAL: number }

export const COURSE_TEST_LIMITS: Record<CourseTestKind, Record<'2SKILLS' | '4SKILLS', CourseTestLimits>> = {
  CHAPTER: {
    '2SKILLS': { LISTENING: 10, READING: 10, SPEAKING: 0, WRITING: 0, TOTAL: 20 },
    '4SKILLS': { LISTENING: 10, READING: 10, SPEAKING: 3, WRITING: 2, TOTAL: 25 },
  },
  FINAL: {
    '2SKILLS': { LISTENING: 30, READING: 30, SPEAKING: 0, WRITING: 0, TOTAL: 60 },
    '4SKILLS': { LISTENING: 30, READING: 30, SPEAKING: 6, WRITING: 4, TOTAL: 70 },
  },
}

export const COURSE_TEST_SKILLS: CourseTestSkill[] = ['LISTENING', 'READING', 'SPEAKING', 'WRITING']

export const COURSE_TEST_SKILL_LABELS: Record<CourseTestSkill, { vi: string; en: string }> = {
  LISTENING: { vi: 'Nghe', en: 'Listening' },
  READING: { vi: 'Đọc', en: 'Reading' },
  SPEAKING: { vi: 'Nói', en: 'Speaking' },
  WRITING: { vi: 'Viết', en: 'Writing' },
}

export function getCourseTestLimits(kind: CourseTestKind, is4Skills: boolean): CourseTestLimits {
  return COURSE_TEST_LIMITS[kind][is4Skills ? '4SKILLS' : '2SKILLS']
}

/** Nhận diện loại đề khóa học từ id ảo của đề (course_final_ / mod_challenge_). */
export function getCourseTestKindFromExamId(examId?: string | null): CourseTestKind | null {
  const id = String(examId || '')
  if (id.startsWith('course_final_')) return 'FINAL'
  if (id.startsWith('mod_challenge_')) return 'CHAPTER'
  return null
}

interface SkillQuestionLike {
  skill_type?: unknown
  question_type?: unknown
  part_number?: unknown
  question_text?: unknown
  audio_url?: unknown
  media_url?: unknown
}

function normalizedSkill(value: unknown): CourseTestSkill | undefined {
  const skill = typeof value === 'string' ? (value.trim().toUpperCase() as CourseTestSkill) : undefined
  return skill && COURSE_TEST_SKILLS.includes(skill) ? skill : undefined
}

/** Cùng thứ tự ưu tiên với resolveCourseQuestionSkill ở backend. */
export function resolveCourseTestQuestionSkill(q: SkillQuestionLike): CourseTestSkill {
  const explicit = normalizedSkill(q.skill_type)
  if (explicit) return explicit
  const text = String(q.question_text || '')
  const section = text.match(/^\s*\[([^\]]+)\]/)?.[1] || ''
  if (/\bLISTENING\b|ĐỀ (?:THI|KIỂM TRA) NGHE/i.test(section)) return 'LISTENING'
  if (/\bREADING\b|ĐỀ (?:THI|KIỂM TRA) ĐỌC/i.test(section)) return 'READING'
  const partRaw = String(q.part_number ?? '').toLowerCase()
  if (partRaw === 'speaking') return 'SPEAKING'
  if (partRaw === 'writing') return 'WRITING'
  const part = Number(q.part_number)
  if (Number.isInteger(part) && part >= 1 && part <= 7) return part <= 4 ? 'LISTENING' : 'READING'
  const type = normalizedSkill(q.question_type)
  if (type === 'SPEAKING' || type === 'WRITING') return type
  if ((typeof q.audio_url === 'string' && q.audio_url.trim()) || /\.(mp3|wav|ogg|m4a|aac|webm)(?:[?#].*)?$/i.test(String(q.media_url || ''))) {
    return 'LISTENING'
  }
  return 'READING'
}

export function countCourseTestQuestions(questions: SkillQuestionLike[] | null | undefined): CourseTestSkillCounts {
  const counts: CourseTestSkillCounts = { LISTENING: 0, READING: 0, SPEAKING: 0, WRITING: 0, TOTAL: 0 }
  for (const q of questions || []) {
    counts[resolveCourseTestQuestionSkill(q)] += 1
    counts.TOTAL += 1
  }
  return counts
}

/** Lý do không thể thêm 1 câu kỹ năng `skill`, hoặc null nếu được phép. */
export function getAddQuestionBlockReason(
  limits: CourseTestLimits,
  counts: CourseTestSkillCounts,
  skill: CourseTestSkill,
  isVi: boolean,
): string | null {
  const label = isVi ? COURSE_TEST_SKILL_LABELS[skill].vi : COURSE_TEST_SKILL_LABELS[skill].en
  if (limits[skill] === 0) {
    return isVi ? `Đề này không dùng câu hỏi ${label}.` : `This test does not allow ${label} questions.`
  }
  if (counts[skill] >= limits[skill]) {
    return isVi
      ? `Đã đạt tối đa ${limits[skill]} câu ${label} cho đề này.`
      : `Reached the maximum of ${limits[skill]} ${label} questions for this test.`
  }
  if (counts.TOTAL >= limits.TOTAL) {
    return isVi
      ? `Đã đạt tối đa ${limits.TOTAL} câu hỏi cho đề này.`
      : `Reached the maximum of ${limits.TOTAL} questions for this test.`
  }
  return null
}

export interface CourseTestMissingItem {
  skill: CourseTestSkill
  missing: number
}

/** Các kỹ năng còn thiếu câu so với yêu cầu. */
export function getCourseTestMissing(limits: CourseTestLimits, counts: CourseTestSkillCounts): CourseTestMissingItem[] {
  return COURSE_TEST_SKILLS.filter((skill) => counts[skill] < limits[skill]).map((skill) => ({
    skill,
    missing: limits[skill] - counts[skill],
  }))
}

function sameCounts(a: CourseTestSkillCounts, b: CourseTestSkillCounts) {
  return COURSE_TEST_SKILLS.every((skill) => a[skill] === b[skill])
}

/** Lỗi khi lưu nếu đề (đã có câu) chưa đủ số câu yêu cầu. Đề cũ chưa sửa số câu thì bỏ qua. */
export function getCourseTestMissingMessage(
  limits: CourseTestLimits,
  next: CourseTestSkillCounts,
  previous: CourseTestSkillCounts,
  isVi: boolean,
): string | null {
  if (next.TOTAL === 0 || sameCounts(next, previous)) return null
  const missing = getCourseTestMissing(limits, next)
  if (missing.length === 0) return null
  const parts = missing.map(({ skill, missing: n }) =>
    isVi ? `${n} câu ${COURSE_TEST_SKILL_LABELS[skill].vi}` : `${n} ${COURSE_TEST_SKILL_LABELS[skill].en}`,
  )
  return isVi
    ? `Đề chưa đủ số câu yêu cầu, cần thêm: ${parts.join(', ')}.`
    : `Test is incomplete, still needs: ${parts.join(', ')}.`
}

/**
 * Lỗi khi lưu: chỉ chặn kỹ năng (hoặc tổng) vượt giới hạn VÀ tăng so với bản đã lưu,
 * để đề cũ lỡ vượt từ trước vẫn sửa được nội dung.
 */
export function getCourseTestLimitViolation(
  limits: CourseTestLimits,
  next: CourseTestSkillCounts,
  previous: CourseTestSkillCounts,
  isVi: boolean,
): string | null {
  for (const skill of COURSE_TEST_SKILLS) {
    if (next[skill] > limits[skill] && next[skill] > previous[skill]) {
      const label = isVi ? COURSE_TEST_SKILL_LABELS[skill].vi : COURSE_TEST_SKILL_LABELS[skill].en
      if (limits[skill] === 0) {
        return isVi ? `Đề này không dùng câu hỏi ${label}. Hãy xóa các câu ${label}.` : `This test does not allow ${label} questions.`
      }
      return isVi
        ? `Đề chỉ được tối đa ${limits[skill]} câu ${label} (đang có ${next[skill]}).`
        : `Maximum ${limits[skill]} ${label} questions (currently ${next[skill]}).`
    }
  }
  if (next.TOTAL > limits.TOTAL && next.TOTAL > previous.TOTAL) {
    return isVi
      ? `Đề chỉ được tối đa ${limits.TOTAL} câu hỏi (đang có ${next.TOTAL}).`
      : `Maximum ${limits.TOTAL} questions (currently ${next.TOTAL}).`
  }
  return null
}

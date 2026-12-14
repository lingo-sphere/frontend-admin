// Định dạng hiển thị điểm số và nhãn loại bài nộp luyện tập.
import type { PracticeSubmission } from '@/features/submissions/services/practice.review.service'
import { tUi, uiLocale } from '@/i18n/ui.text'

export function practiceScoreLabel(item: PracticeSubmission, ai = false) {
  if (item.blind_required) return tUi('Ẩn khi chấm độc lập')
  const toeic = item.grading_standard === 'TOEIC'
  const value = toeic ? (ai ? item.original_ai_raw_score : item.raw_score) : (ai ? item.ai_score : item.overall_score)
  return typeof value === 'number' ? `${value}/${toeic ? item.max_score ?? '—' : 100}` : tUi('Chưa có điểm')
}

export function practiceDateLabel(date?: string | null) {
  if (!date) return '—'
  const value = new Date(date)
  return Number.isNaN(value.getTime()) ? '—' : value.toLocaleString(uiLocale(), { timeZone: 'Asia/Ho_Chi_Minh', hour12: false })
}

export function practiceHistoryScoreLabel(entry: NonNullable<PracticeSubmission['review_history']>[number], item: PracticeSubmission) {
  if (entry.grading_method === 'ADMIN_APPROVED_AI') return tUi('Điểm chính thức: {{v0}}/{{v1}} · AI được chủ hệ thống yêu cầu chốt', { v0: entry.raw_score ?? entry.score, v1: entry.max_score ?? 100 })
  const toeic = (entry.grading_standard || item.grading_standard) === 'TOEIC'
  const max = entry.max_score ?? (toeic ? item.max_score : 100)
  const before = toeic ? entry.previous_raw_score : entry.previous_score
  const after = toeic ? entry.raw_score : entry.score
  return `${typeof before === 'number' ? before : tUi('Chưa có điểm')} → ${typeof after === 'number' ? `${after}/${max ?? '—'}` : tUi('Chưa có điểm tác vụ')}`
}

export const practiceExerciseLabels: Record<string, string> = {
  get READ_ALOUD() { return tUi('Đọc thành tiếng') },
  get REPEAT_AFTER_AUDIO() { return tUi('Nghe & nhắc lại') },
  get SHADOW_SPEAKING() { return tUi('Luyện nói nhại') },
  get PICTURE_DESCRIPTION() { return tUi('Miêu tả tranh') },
  get DESCRIBE_PICTURE() { return tUi('Miêu tả tranh') },
  get ANSWER_QUESTION() { return tUi('Trả lời câu hỏi') },
  get SHORT_DIALOGUE() { return tUi('Hội thoại ngắn') },
  get PERSONAL_RESPONSE() { return tUi('Phản hồi cá nhân') },
  get ROLE_PLAY() { return tUi('Đóng vai') },
  get SITUATION_RESPONSE() { return tUi('Phản hồi tình huống') },
  get STORY_RETELLING() { return tUi('Kể lại câu chuyện') },
  get SUMMARIZE() { return tUi('Tóm tắt') },
  get OPINION_RESPONSE() { return tUi('Trình bày quan điểm') },
  get EXPRESS_OPINION() { return tUi('Trình bày quan điểm') },
  get DISCUSSION() { return tUi('Thảo luận') },
  get RESPOND_TO_QUESTIONS() { return tUi('Trả lời câu hỏi') },
  get PROPOSE_SOLUTION() { return tUi('Đề xuất giải pháp') },
  get DIALOGUE() { return tUi('Hội thoại') },
  get WORD_REORDERING() { return tUi('Sắp xếp từ') },
  get SENTENCE_COMPLETION() { return tUi('Hoàn thành câu') },
  get SENTENCE_REWRITING() { return tUi('Viết lại câu') },
  get SENTENCE_TRANSFORMATION() { return tUi('Biến đổi câu') },
  get PARAGRAPH_COMPLETION() { return tUi('Hoàn thành đoạn văn') },
  get PARAGRAPH_WRITING() { return tUi('Viết đoạn văn') },
  get WRITE_MESSAGE() { return tUi('Viết tin nhắn') },
  get WRITE_EMAIL() { return tUi('Viết email') },
  get EMAIL_WRITING() { return tUi('Viết email') },
  get WRITE_REVIEW() { return tUi('Viết đánh giá') },
  get WRITE_STORY() { return tUi('Viết truyện') },
  get SUMMARIZE_TEXT() { return tUi('Tóm tắt văn bản') },
  get GUIDED_WRITING() { return tUi('Viết có hướng dẫn') },
  get ESSAY_WRITING() { return tUi('Viết bài luận') },
  get WRITE_SENTENCE() { return tUi('Viết câu') },
  get WRITE_SENTENCE_BASED_ON_PICTURE() { return tUi('Viết câu theo tranh') },
}

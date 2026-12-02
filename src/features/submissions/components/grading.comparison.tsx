import { gradingComparison } from '@/features/submissions/helpers/grading.comparison'

export function GradingComparison({ aiScore, teacherScore }: { aiScore: unknown; teacherScore: unknown }) {
  const comparison = gradingComparison(aiScore, teacherScore)
  const delta = comparison.delta_points
  const flagged = comparison.status === 'REVIEW_REQUIRED'
  return <section aria-label="Đối chiếu điểm AI và giáo viên" aria-live="polite" className={`rounded-lg border p-3 text-sm ${flagged ? 'border-amber-300 bg-amber-50 text-amber-950 dark:bg-amber-950 dark:text-amber-100' : 'border-slate-200 dark:border-slate-700'}`}>
    <p className="font-medium">Đối chiếu AI · giáo viên (thang 100)</p>
    {delta === null ? <p>{comparison.ai_score !== null ? 'Chưa đủ phiếu chấm để đối chiếu với điểm AI gốc.' : 'Chưa có điểm AI hợp lệ để đối chiếu.'}</p> : <>
      <p>AI gốc: {String(aiScore)} · Giáo viên: {String(teacherScore)} · Chênh lệch: {delta > 0 ? '+' : ''}{delta} điểm</p>
      <p>{flagged ? `Vượt ngưỡng ±${comparison.threshold_points} điểm — cần rà soát chênh lệch AI và giáo viên.` : `Trong ngưỡng ±${comparison.threshold_points} điểm.`}</p>
    </>}
    <p className="mt-1 text-xs opacity-75">Điểm AI gốc được giữ lại. Hệ thống lưu đối chiếu theo từng lần giáo viên duyệt, không tự sửa điểm AI hoặc thay đổi mô hình.</p>
    {flagged && <p className="mt-1 text-xs">Cảnh báo chênh lệch chưa phải kết luận AI chấm sai. Cần đối chiếu rubric và bằng chứng trong bài gốc.</p>}
  </section>
}

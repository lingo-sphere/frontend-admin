// Dialog chấm điểm và viết nhận xét phúc khảo bài nộp của học viên.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useQuery } from '@tanstack/react-query';
import { api } from '@/services/api.client';
import { useAuthStore } from '@/features/auth/store/auth.store';
import { usePermission } from '@/features/rbac/hooks/use.permission';
import { GradingWorkspace } from '@/features/submissions/components/grading.workspace';
import { RichTextContent } from '@/components/rich.text.content';
import { TeacherReviewDecisionSelect, type TeacherReviewDecision } from '@/features/submissions/components/teacher.review.decision';
import { SubmissionReviewSummary } from '@/features/submissions/components/submission.review.summary';
import { GradingComparison } from '@/features/submissions/components/grading.comparison';
import { teacherDraftFromAi } from '@/features/submissions/helpers/teacher.ai.draft';
import { composeTeacherFeedback } from '@/features/submissions/helpers/teacher.quick.feedback';
import { WritingTaskAssessmentSummary } from '@/features/submissions/components/writing.task.assessment';
import { useTeacherGrade } from '@/features/submissions/hooks/use.teacher.grade';
import { TeacherRubricEditor } from "@/features/submissions/components/teacher.rubric.editor";
import { SeekableAudioPlayer } from "@/features/submissions/components/seekable.audio.player";
import { type TeacherRubric, type TeacherGrading } from "@/features/submissions/helpers/teacher.grading";
import {
  X,
  Volume2,
  FileText,
  Sparkles,
  Edit3,
  Bot,
  Save,
  Headphones,
  PenLine,
  MessageSquare,
  Lightbulb,
  AlertCircle,
} from "lucide-react";
import { NumberInput } from "@/components/number.input";
import type { SkillSubmissionItem } from "@/features/progress/services/progress.service";
import { resolveMediaUrl } from "@/features/media/utils/media.utils";
import { tUi, useUiLanguage, uiLocale } from '@/i18n/ui.text'

interface CourseSubmissionReviewDialogProps {
  submission: SkillSubmissionItem;
  editScore: number;
  editFeedback: string;
  isSubmitting: boolean;
  onScoreChange: (score: number) => void;
  onFeedbackChange: (feedback: string) => void;
  onClose: () => void;
  onSaveReview: (overrideScore?: number, teacherGrading?: TeacherGrading, keepAi?: boolean, feedbackOverride?: string) => void;
  modeNavigation?: ReactNode;
  readOnly?: boolean;
}

export function CourseSubmissionReviewDialog(props: CourseSubmissionReviewDialogProps) {
  useUiLanguage()
  const dialog = useRef<HTMLDivElement>(null);
  const { can } = usePermission();
  const canIndependentSub = can('POST', '/progress/teacher/independent/submissions/:id/:action');
  const canReviewSub = can('POST', '/progress/teacher/submissions/:submissionId/review');
  const effectiveReadOnly = Boolean(
    props.readOnly ||
      props.submission.read_only ||
      props.submission.is_teacher_reviewed ||
      props.submission.status === 'TEACHER_REVIEWED' ||
      props.submission.grading_status === 'FINALIZED' ||
      (!canIndependentSub && !canReviewSub)
  );
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    dialog.current?.focus();
    return () => previous?.focus();
  }, []);
  return <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/30 p-3 sm:p-5">
    <div ref={dialog} role="dialog" aria-modal="true" aria-label={tUi('Chấm độc lập bài kiểm tra khóa học')} tabIndex={-1}
      onKeyDown={event => {
        if (event.key === 'Escape') props.onClose();
        if (event.key !== 'Tab') return;
        const controls = Array.from(dialog.current?.querySelectorAll<HTMLElement>('button:not(:disabled), textarea, input, select, [tabindex="0"]') || []).filter(el => el.getClientRects().length);
        const first = controls[0], last = controls[controls.length - 1];
        if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog.current)) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && (document.activeElement === last || document.activeElement === dialog.current)) { event.preventDefault(); first?.focus(); }
      }} className="max-h-[92vh] w-full max-w-5xl overflow-y-auto rounded-2xl border bg-white p-4 sm:p-6 dark:bg-slate-900">
      {canIndependentSub ? (
        <GradingWorkspace key={props.submission._id} viewOnly={effectiveReadOnly} endpoint={`/progress/teacher/independent/submissions/${props.submission._id}`}
          title={tUi('Chấm bài kiểm tra khóa học')} viewTitle={tUi('Chi tiết bài nộp khóa học')} onClose={props.onClose}>
          {navigation => <CourseAiReviewLoader {...props} modeNavigation={navigation} />}
        </GradingWorkspace>
      ) : (
        <CourseAiSubmissionReviewDialog {...props} readOnly={effectiveReadOnly || !canReviewSub} />
      )}
    </div>
  </div>;
}

function CourseAiReviewLoader(props: CourseSubmissionReviewDialogProps) {
  useUiLanguage()
  const userId = useAuthStore(s => s.user?.user_id || s.profile?.user_id);
  const query = useQuery({ queryKey: ['course-legacy-comparison', props.submission._id, userId],
    queryFn: () => api.post<SkillSubmissionItem>(`/progress/teacher/independent/submissions/${props.submission._id}/legacy`, {}), retry: false });
  if (query.isPending) return <div>{props.modeNavigation}<p role="status">{tUi('Đang tải kết quả đối chiếu…')}</p></div>;
  if (query.isError) return <div>{props.modeNavigation}<p role="alert">{query.error.message}</p></div>;
  return <CourseAiSubmissionReviewDialog {...props} submission={query.data} readOnly />;
}

function CourseAiSubmissionReviewDialog({
  submission,
  editScore,
  editFeedback,
  isSubmitting,
  onScoreChange,
  onFeedbackChange,
  onClose,
  onSaveReview,
  modeNavigation,
  readOnly = true,
}: CourseSubmissionReviewDialogProps) {
  useUiLanguage()
  const userId = useAuthStore(state => state.user?.user_id || state.profile?.user_id);
  const ownerId = String(submission.teacher_claimed_by || (submission.status === 'TEACHER_REVIEWED' ? submission.teacher_id : '') || '');
  const ownedByAnother = Boolean(ownerId && ownerId !== userId);
  const dialogRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    dialogRef.current?.focus();
    return () => previous?.focus();
  }, []);
  const [audioError, setAudioError] = useState(false);
  const [decision, setDecision] = useState<TeacherReviewDecision>('ADJUST');
  const isSpeaking = submission.skill === "SPEAKING";
  const rubric = submission.teacher_rubric as TeacherRubric | undefined;
  const [draft, setDraft] = useState(() => teacherDraftFromAi(rubric, submission.ai_evaluation as Record<string, unknown> | undefined, submission.teacher_grading as Record<string, unknown> | undefined));
  const preview = useTeacherGrade(readOnly ? null : rubric, draft, (submission.task_snapshot || {}) as Record<string, unknown>, submission.essay_text || '');
  const grade = preview.pending ? null : preview.grade;
  const manual = ['GRADING_FAILED', 'REVIEW_REQUIRED', 'TEACHER_GRADING'].includes(submission.status);
  const hasEvidence = isSpeaking ? Boolean(submission.audio_url) && !audioError : Boolean(submission.essay_text?.trim());
  const canReview = !readOnly && !ownedByAnother && (!submission.session_id || !['GRADING_FAILED', 'REVIEW_REQUIRED'].includes(submission.status)) && hasEvidence && ['AI_GRADED', 'TEACHER_REVIEWED', 'GRADING_FAILED', 'REVIEW_REQUIRED', 'TEACHER_GRADING'].includes(submission.status);
  const originalEvaluation = submission.ai_evaluation as { raw_score?: number } | undefined;
  const aiLabel = submission.ai_score == null ? tUi('Chưa có điểm') : rubric?.standard === 'TOEIC' && typeof originalEvaluation?.raw_score === 'number' ? `${originalEvaluation.raw_score}/${rubric.max_score}` : `${submission.ai_score}/100${rubric?.standard === 'TOEIC' ? tUi(' (tỷ lệ nội bộ)') : ''}`;
  const savedGrade = submission.teacher_grading as { raw_score?: number; overall_score?: number; max_score?: number; rubric_snapshot?: TeacherRubric; criteria_scores?: Record<string, number | null> } | undefined;
  const history = Array.isArray(submission.review_history) ? submission.review_history as Array<Record<string, unknown>> : [];
  const finalFeedback = decision === 'KEEP' ? editFeedback.trim() : composeTeacherFeedback(rubric, draft, editFeedback);
  const canKeep = canReview && !manual && submission.ai_score != null;
  const canSave = decision === 'KEEP' ? canKeep && finalFeedback.length <= 5000 : canReview && (rubric ? Boolean(grade) && Boolean(finalFeedback.trim()) && finalFeedback.length <= 5000 : !manual);

  return (
    <div>
      <div ref={dialogRef} tabIndex={-1}
        onKeyDown={event => {
          if (event.key === 'Escape' && !isSubmitting) onClose();
          if (event.key !== 'Tab') return;
          const controls = Array.from(dialogRef.current?.querySelectorAll<HTMLElement>('button:not(:disabled), textarea, input, select, audio[controls], [tabindex="0"]') || []).filter(el => el.getClientRects().length);
          const first = controls[0], last = controls[controls.length - 1];
          if (event.shiftKey && (document.activeElement === first || document.activeElement === dialogRef.current)) { event.preventDefault(); last?.focus(); }
          else if (!event.shiftKey && (document.activeElement === last || document.activeElement === dialogRef.current)) { event.preventDefault(); first?.focus(); }
        }} className="w-full max-w-5xl rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-2xl p-6 space-y-5 ring-1 ring-black/5 dark:ring-white/10 max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <Edit3 className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {isSpeaking
                  ? tUi('Chấm Điểm & Đánh Giá Bài Nói (Speaking)')
                  : tUi('Chấm Điểm & Đánh Giá Bài Luận (Writing)')}
                {submission.session_id ? tUi(' · Câu {{v0}}', { v0: Number(submission.task_index || 0) + 1 }) : ""}
              </h3>
              <div className="text-xs text-slate-400">
                {tUi('Học viên:')}{" "}
                <strong className="text-slate-700 dark:text-slate-200">
                  {submission.user_name}
                </strong>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label={tUi('Đóng phiếu chấm')}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        {modeNavigation}
        {readOnly && <p className="rounded-lg border p-3 text-sm">{tUi('Tab này chỉ dùng đối chiếu. Điểm học viên được chốt từ phiếu của một giáo viên; không sửa qua phiếu phúc khảo cũ.')}</p>}

        {!!submission.task_snapshot && <section className="rounded-xl border border-slate-200 p-3 text-sm space-y-2"><h4 className="font-semibold">{tUi('Đề bài gốc')}</h4>{Boolean((submission.task_snapshot as Record<string, unknown>).prompt_file_url) && <a className="block text-indigo-600 underline" href={resolveMediaUrl(String((submission.task_snapshot as Record<string, unknown>).prompt_file_url))} target="_blank" rel="noopener noreferrer">{tUi('Mở hình ảnh / tư liệu đề bài')}</a>}<RichTextContent html={String((submission.task_snapshot as Record<string, unknown>).task_prompt || '')} className="text-sm" />{['instruction', 'source_text', 'reference_text', 'task_requirements'].map(key => {
          const value = (submission.task_snapshot as Record<string, unknown>)[key];
          return value ? <p key={key} className="whitespace-pre-wrap">{Array.isArray(value) ? value.map(item => typeof item === 'object' && item ? String(item.description || item.text || item.label || '') : String(item)).filter(Boolean).join('\n') : String(value)}</p> : null;
        })}</section>}
        <SubmissionReviewSummary
          title={tUi('Trạng thái chấm bài')}
          status={ownedByAnother
            ? tUi('Bài đang thuộc quyền chấm của giáo viên {{v0}}. Bạn chỉ được xem.', { v0: String(submission.teacher_claimed_name || submission.teacher_name || tUi('Giáo viên')) })
            : submission.status === 'TEACHER_GRADING'
              ? tUi('Bạn đã nhận chấm bài này. Đóng phiếu vẫn giữ quyền nhận chấm.')
              : submission.status === 'TEACHER_REVIEWED'
                ? tUi('Giáo viên đã chấm bài. Bạn đang xem kết quả và lịch sử.')
                : submission.status === 'AI_GRADED'
                  ? tUi('Bài đã có điểm AI, sẵn sàng để giáo viên kiểm tra.')
                  : manual
                    ? tUi('Bài đang chờ giáo viên xử lý.')
                    : tUi('Bài đang được xử lý.')}
          reason={manual ? tUi('AI chưa chấm được bài này. Giáo viên chấm từ bài làm và đề gốc; điểm giáo viên được lưu riêng, điểm AI vẫn là chưa có.') : undefined}
        />
        {!!submission.late_ai_evaluation && <details className="rounded-xl border border-amber-200 p-3 text-sm"><summary>{tUi('Kết quả AI về muộn — chỉ tham khảo')}</summary><p>{tUi('Giáo viên quyết định điểm chính thức từ bài làm và rubric.')}</p><p>{tUi('Điểm AI tham khảo:')} {String((submission.late_ai_evaluation as Record<string, unknown>).overall_score ?? '—')}/100</p><p className="whitespace-pre-wrap">{String((submission.late_ai_evaluation as Record<string, unknown>).detailed_feedback || '')}</p><WritingTaskAssessmentSummary evaluation={submission.late_ai_evaluation as Record<string, unknown>} title={tUi('Nhận xét AI về muộn')} /></details>}
        <WritingTaskAssessmentSummary evaluation={submission.ai_evaluation as Record<string, unknown> | undefined} title={tUi('Đánh giá AI ban đầu')} />
        <GradingComparison
          aiScore={submission.ai_score}
          teacherScore={decision === 'KEEP' ? submission.ai_score : grade?.overall ?? submission.teacher_score}
          gradingStandard={rubric?.standard}
          aiRawScore={originalEvaluation?.raw_score}
          teacherRawScore={grade?.raw ?? savedGrade?.raw_score}
          maxScore={rubric?.max_score ?? savedGrade?.max_score}
          recheckedByTeacher={Boolean(
            (submission as unknown as { grading_comparison?: { rechecked_by_teacher?: boolean } }).grading_comparison?.rechecked_by_teacher
          )}
          recheckNote={
            (submission as unknown as { grading_comparison?: { recheck_note?: string | null } }).grading_comparison?.recheck_note ?? null
          }
        />
        <WritingTaskAssessmentSummary evaluation={submission.teacher_grading as Record<string, unknown> | undefined} title={tUi('Đánh giá giáo viên đã lưu')} />
        <div className="space-y-3">
          <span className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
            {isSpeaking ? (
              <>
                <Volume2 className="w-4 h-4 text-indigo-500" />
                <span>{tUi('1. Nội dung bài nói của học viên')}</span>
              </>
            ) : (
              <>
                <FileText className="w-4 h-4 text-emerald-500" />
                <span>{tUi('1. Nội dung bài viết của học viên')}</span>
              </>
            )}
          </span>

          {isSpeaking && (
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/60 space-y-3">
              {submission.audio_url ? (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-300">
                    <span className="flex items-center gap-1.5">
                      <Headphones className="w-3.5 h-3.5 text-indigo-500" />
                      <span>{tUi('Bản ghi âm bài nói:')}</span>
                    </span>
                  </div>
                  {audioError ? (
                    <div className="p-3 rounded-xl bg-amber-50/90 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/80 flex items-start gap-2 text-xs text-amber-800 dark:text-amber-300">
                      <AlertCircle className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
                      <span>{tUi('Không thể tải hoặc phát tệp ghi âm do tệp không tồn tại hoặc đã hết hạn lưu trữ tạm.')}</span>
                    </div>
                  ) : (
                    <SeekableAudioPlayer
                      className="w-full h-9 rounded-lg"
                      src={resolveMediaUrl(submission.audio_url)}
                      onError={() => setAudioError(true)}
                    />
                  )}
                </div>
              ) : (
                <p className="text-xs text-slate-400 italic">
                  {tUi('Không tìm thấy tệp ghi âm.')}
                </p>
              )}

              {submission.whisper_transcript ? (
                <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/60 space-y-1.5">
                  <div className="font-bold text-indigo-600 dark:text-indigo-400 text-xs flex items-center gap-1.5">
                    <Bot className="w-4 h-4" />
                    <span>{tUi('Bản bóc tách Whisper STT:')}</span>
                  </div>
                  <p className="text-slate-800 dark:text-slate-200 italic font-mono text-xs leading-relaxed">
                    &ldquo;{submission.whisper_transcript}&rdquo;
                  </p>
                </div>
              ) : (
                <p className="text-xs text-slate-400 italic">
                  {tUi('Chưa có bản bóc tách Whisper.')}
                </p>
              )}
            </div>
          )}

          {!isSpeaking && (
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/60 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-600 dark:text-slate-300">
                <span className="flex items-center gap-1.5">
                  <PenLine className="w-3.5 h-3.5 text-teal-600" />
                  <span>{tUi('Toàn văn bài luận:')}</span>
                </span>
                <span className="text-[11px] px-2 py-0.5 rounded-md bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                  {submission.essay_text?.trim().split(/\s+/).filter(Boolean)
                    .length || 0}{" "}
                  {tUi('từ')}
                </span>
              </div>
              <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/60 text-xs text-slate-800 dark:text-slate-200 font-mono whitespace-pre-wrap leading-relaxed max-h-48 overflow-y-auto">
                {submission.essay_text || tUi('Chưa có nội dung bài viết.')}
              </div>
            </div>
          )}
        </div>

        <div className="space-y-3">
          <span className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-purple-500" />
            <span>{tUi('2. Kết quả phân tích & Chấm điểm từ AI')}</span>
          </span>

          <div className="p-4 rounded-2xl bg-purple-50/50 dark:bg-purple-950/20 border border-purple-200/70 dark:border-purple-900/40 space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-purple-900 dark:text-purple-200">
                  {tUi('Điểm AI đề xuất:')}
                </span>
                <span className="text-base font-black text-purple-700 dark:text-purple-300 bg-purple-100 dark:bg-purple-900/60 px-3 py-1 rounded-xl">
                  {aiLabel}
                </span>
              </div>

              {!rubric && <button
                type="button"
                disabled={!canReview || submission.ai_score == null}
                onClick={() => { if (submission.ai_score != null) onScoreChange(submission.ai_score); }}
                className="px-3 py-1.5 rounded-xl text-xs font-bold bg-white dark:bg-slate-800 border border-purple-300 dark:border-purple-700 text-purple-700 dark:text-purple-300 hover:bg-purple-50 cursor-pointer shadow-2xs"
              >
                {tUi('Áp dụng điểm AI (')}{aiLabel})
              </button>}
            </div>

            {submission.ai_feedback?.detailed_comment && (
              <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-purple-100 dark:border-purple-900/30 text-xs space-y-1">
                <span className="font-bold text-purple-900 dark:text-purple-200 flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5 text-purple-600" />
                  <span>{tUi('Nhận xét chi tiết của AI:')}</span>
                </span>
                <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                  {submission.ai_feedback.detailed_comment}
                </p>
              </div>
            )}

            {Array.isArray(submission.ai_feedback?.improvement_tips) &&
              submission.ai_feedback.improvement_tips.length > 0 && (
                <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-purple-100 dark:border-purple-900/30 text-xs space-y-1">
                  <span className="font-bold text-purple-900 dark:text-purple-200 flex items-center gap-1.5">
                    <Lightbulb className="w-3.5 h-3.5 text-purple-600" />
                    <span>{tUi('Gợi ý cải thiện:')}</span>
                  </span>
                  <ul className="list-disc pl-4 space-y-1 text-slate-700 dark:text-slate-300">
                    {submission.ai_feedback.improvement_tips.map(
                      (tip, tIdx) => (
                        <li key={tIdx}>{tip}</li>
                      )
                    )}
                  </ul>
                </div>
              )}
          </div>
        </div>

        {!readOnly && <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="flex items-center gap-2 text-base font-semibold text-indigo-700 dark:text-indigo-400">
              <Edit3 className="size-4" />{tUi('Quyết định của giáo viên')}
            </h3>
            <TeacherReviewDecisionSelect value={decision} onChange={setDecision} canKeep={canKeep} keepLabel={tUi('Giữ nguyên điểm AI ({{v0}})', { v0: aiLabel })} disabled={!canReview || isSubmitting} />
          </div>

          <div className="p-4 rounded-2xl bg-indigo-50/40 dark:bg-indigo-950/20 border border-indigo-200/70 dark:border-indigo-900/40 space-y-3.5">
            {decision === 'ADJUST' && rubric && <TeacherRubricEditor rubric={rubric} value={draft} onChange={setDraft} calculated={preview.grade} pending={preview.pending} error={preview.error} disabled={!canReview || isSubmitting} />}
            {decision === 'ADJUST' && rubric && finalFeedback && <section aria-label={tUi('Nhận xét sẽ lưu')} className="rounded-lg bg-slate-50 p-3 text-sm dark:bg-slate-800"><p className="font-medium">{tUi('Nhận xét sẽ lưu')}</p><p className="whitespace-pre-wrap">{finalFeedback}</p><p className="mt-2 text-xs text-slate-500">{tUi('Có thể thêm ghi chú riêng ở ô nhận xét bên dưới.')}</p></section>}
            {decision === 'KEEP' && <p className="text-sm text-slate-600 dark:text-slate-300">{tUi('Giữ nguyên điểm và phiếu AI gốc. Ghi chú bên dưới được gửi kèm; các chỉnh sửa trong phiếu điểm mới không được áp dụng.')}</p>}
            {decision === 'ADJUST' && !rubric && <p className="text-sm text-amber-700">{tUi('Thiếu rubric/đề gốc. Bài cũ chỉ hỗ trợ điều chỉnh điểm tổng; bài AI lỗi chưa thể chấm thủ công.')}</p>}
            {decision === 'ADJUST' && !rubric && !manual && <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                {tUi('Điểm chính thức của Giáo Viên (Thang 0 - 100):')}
              </label>
              <div className="flex items-center gap-3">
                <NumberInput
                  min={0}
                  max={100}
                  fallbackValue={0}
                  value={editScore}
                  onChange={onScoreChange}
                  className="w-24 px-3 py-2 bg-white dark:bg-slate-900 border border-indigo-300 dark:border-indigo-700 rounded-xl text-base font-black text-indigo-600 dark:text-indigo-400 text-center focus:outline-none focus:ring-2 focus:ring-indigo-500/20 shadow-2xs"
                />
                <div className="flex items-center gap-1.5 flex-wrap">
                  {[+5, +10, -5, -10].map((delta) => (
                    <button
                      key={delta}
                      type="button"
                      onClick={() =>
                        onScoreChange(
                          Math.min(100, Math.max(0, editScore + delta))
                        )
                      }
                      className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-white dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 cursor-pointer shadow-2xs transition-colors"
                    >
                      {delta > 0 ? `+${delta}` : delta}
                    </button>
                  ))}
                </div>
              </div>
            </div>}

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                {decision === 'ADJUST' && rubric ? tUi('Ghi chú thêm cho học viên (không bắt buộc khi đã chọn nhận xét)') : tUi('Nhận xét của giáo viên gửi cho học viên')}
              </label>
              <textarea
                rows={3}
                aria-label={tUi('Nhận xét của giáo viên')}
                maxLength={5000}
                value={editFeedback}
                onChange={(e) => onFeedbackChange(e.target.value)}
                placeholder={tUi('Bổ sung ví dụ sửa lỗi, điểm mạnh hoặc hướng luyện tập...')}
                className="w-full px-3.5 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-800 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 resize-none leading-relaxed shadow-2xs"
              />
              {finalFeedback.length > 5000 && <p role="alert" className="mt-1 text-xs text-red-600">{tUi('Tổng nhận xét vượt 5000 ký tự. Hãy rút gọn ghi chú hoặc bỏ bớt nhận định.')}</p>}
            </div>
          </div>
        </div>}

        {savedGrade && (() => {
          const savedEntries = savedGrade.criteria_scores && typeof savedGrade.criteria_scores === 'object' ? Object.entries(savedGrade.criteria_scores) : [];
          const rubricCriteria = Array.isArray(savedGrade.rubric_snapshot?.criteria) ? savedGrade.rubric_snapshot.criteria : [];
          return <section className="rounded-xl border border-indigo-200 p-3 text-sm"><h4 className="font-semibold">{tUi('Phiếu giáo viên đã lưu:')} {savedGrade.raw_score ?? savedGrade.overall_score ?? '—'}/{savedGrade.max_score ?? 100}</h4>{savedEntries.length > 0 && <ul>{savedEntries.map(([key, value]) => <li key={key}>{rubricCriteria.find(c => c.key === key)?.label || key}: {value == null ? tUi('Không áp dụng') : `${value}/100`}</li>)}</ul>}</section>;
        })()}
        {history.length > 0 && <section className="rounded-xl border border-slate-200 p-3 text-sm"><h4 className="font-semibold">{tUi('Lịch sử chấm của giáo viên')}</h4>{history.map((entry, i) => {
          const toeic = entry.grading_standard === 'TOEIC';
          const before = toeic ? entry.previous_raw_score : entry.previous_score;
          const after = toeic ? entry.raw_score : entry.score;
          return <div key={i} className="mt-2 border-t border-slate-100 pt-2"><p>{String(entry.reviewer_name || tUi('Giáo viên'))} · {entry.reviewed_at ? new Date(String(entry.reviewed_at)).toLocaleString(uiLocale(), { timeZone: 'Asia/Ho_Chi_Minh', hour12: false }) : '—'} (UTC+7)</p><p>{entry.history_version === 1 ? `${typeof before === 'number' ? before : tUi('Chưa có điểm')} → ${typeof after === 'number' ? after : tUi('Chưa có điểm')}/${Number(entry.max_score || 100)}` : tUi('Bản ghi cũ: {{v0}}/100 (nội bộ)', { v0: String(entry.score ?? 'Chưa có điểm') })}</p><p>{String(entry.feedback || '')}</p></div>
        })}</section>}
        <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {submission.status === 'TEACHER_GRADING' ? tUi('Đóng phiếu') : tUi('Hủy')}
            </button>
            {!readOnly && <button
              type="button"
              onClick={() => {
                if (!canSave) return;
                if (decision === 'KEEP') onSaveReview(submission.ai_score!, undefined, true, finalFeedback);
                else onSaveReview(grade?.overall, grade ? { ...grade.input, teacher_notes: editFeedback } : undefined, false, finalFeedback);
              }}
              disabled={isSubmitting || !canSave}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-md transition-all cursor-pointer disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{isSubmitting ? tUi('Đang lưu…') : decision === 'KEEP' ? tUi('Xác nhận giữ điểm AI') : tUi('Lưu điểm mới')}</span>
            </button>}
          </div>
        </div>
      </div>
    </div>
  );
}

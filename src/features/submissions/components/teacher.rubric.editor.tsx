// Component biểu mẫu cho giáo viên nhập điểm và đánh giá theo rubric bài tập.
import { CustomSelect } from '@/components/custom.select'
import { selectQuickOutcome } from '@/features/submissions/helpers/teacher.quick.feedback'
import { type TeacherRubric, type TeacherDraft, type ScorePolicy } from '@/features/submissions/helpers/teacher.grading'
export function TeacherRubricEditor({ rubric, value, onChange, calculated, pending, error, disabled = false }: { rubric: TeacherRubric; value: TeacherDraft; onChange: (value: TeacherDraft) => void; calculated?: { raw: number; overall: number; score_policy?: ScorePolicy } | null; pending?: boolean; error?: string | null; disabled?: boolean }) {
  const speaking = rubric.skill === 'SPEAKING' || rubric.task_policy?.version === 'speaking-task-gate-v1'
  return <fieldset disabled={disabled} className={`space-y-3 rounded-xl border border-indigo-200 p-4 dark:border-indigo-900 ${disabled ? 'opacity-75 select-none' : ''}`}>
    <legend className="px-1 text-sm font-semibold">Phiếu chấm của giáo viên</legend>
    <p className="text-sm leading-6 text-slate-600 dark:text-slate-300">{rubric.description}</p>
    <p className="break-all text-xs text-slate-500">Rubric đã lưu: {rubric.version}</p>
    {!!Object.keys(value.aiFeedback || {}).length && <fieldset className="space-y-3 rounded-xl border border-blue-200 p-4 dark:border-blue-900">
      <legend className="px-1 text-sm font-medium">Kiểm duyệt nhận xét AI</legend>
      <p className="text-xs text-slate-500">Đã điền theo kết quả AI. Đối chiếu bài gốc, bỏ chọn nhận xét sai hoặc sửa nội dung trước khi lưu. Điểm và dẫn chứng bên dưới cũng có thể chỉnh lại.</p>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {Object.entries(value.aiFeedback || {}).map(([key, comment]) => <div key={key} className="space-y-1.5 rounded-lg border border-slate-200/80 dark:border-slate-800 p-3">
          <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" className="h-4 w-4 accent-indigo-600" checked={value.selectedAiFeedback?.includes(key) || false} onChange={event => onChange({ ...value, selectedAiFeedback: event.target.checked ? [...(value.selectedAiFeedback || []), key] : (value.selectedAiFeedback || []).filter(item => item !== key) })} />{rubric.criteria.find(c => c.key === key)?.label || key} · AI đề xuất</label>
          {value.selectedAiFeedback?.includes(key) && <textarea aria-label={`Sửa nhận xét AI: ${rubric.criteria.find(c => c.key === key)?.label || key}`} maxLength={3000} rows={3} value={comment} onChange={event => onChange({ ...value, aiFeedback: { ...value.aiFeedback, [key]: event.target.value } })} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent p-2.5 text-sm leading-relaxed" />}
        </div>)}
      </div>
    </fieldset>}
    {rubric.task_policy && <div className="space-y-3 rounded-lg border border-slate-200 p-3 dark:border-slate-700">
      <div className="space-y-1 text-sm"><span className="block">Mức đáp ứng đề</span>
        <CustomSelect<TeacherDraft['outcome']>
          disabled={disabled}
          value={value.outcome}
          placeholder="Chọn kết luận"
          onChange={nextOutcome => {
            onChange(selectQuickOutcome(rubric, value, nextOutcome))
          }}
          options={[
            { value: 'ON_TASK', label: 'Đáp ứng đầy đủ nhiệm vụ' },
            { value: 'PARTIAL', label: 'Đáp ứng một phần' },
            { value: 'OFF_TOPIC', label: 'Hoàn toàn lệch đề — điểm bài 0' },
            { value: 'UNGRADABLE', label: 'Không có nội dung có thể chấm' },
          ]}
        />
      </div>
      {speaking && rubric.task_policy.version === 'independent-task-v2' && value.outcome === 'UNGRADABLE' && <div className="space-y-1 text-sm"><span className="block">Lý do không thể chấm</span>
        <CustomSelect<string>
          disabled={disabled}
          value={value.ungradableReason || ''}
          placeholder="Chọn lý do"
          onChange={val => onChange({ ...value, ungradableReason: val })}
          options={[
            { value: 'EMPTY_OR_MEANINGLESS', label: 'Bài trống / không có nội dung có nghĩa' },
            { value: 'TECHNICAL_AUDIO', label: 'Audio lỗi / quá nhỏ không nghe được — cần khôi phục' },
          ]}
        />
      </div>}
      {rubric.task_policy.coverage_mode === 'REFERENCE_COVERAGE' && <label className="block text-sm">Độ bao phủ văn bản mẫu (0–100%)
        <input type="number" min={0} max={100} step={1} value={value.referenceCoverage || ''} onChange={e => onChange({ ...value, referenceCoverage: e.target.value })} className="mt-1 min-h-11 w-full rounded border bg-transparent p-2" />
        <span className="mt-1 block text-xs text-slate-500">Đối chiếu lời nghe được với văn bản gốc. Đây là mức hoàn thành nội dung, không phải điểm phát âm.</span>
      </label>}
      <label className="block text-sm">Căn cứ kết luận
        <textarea maxLength={3000} value={value.reason} onChange={event => onChange({ ...value, reason: event.target.value })} className="mt-1 min-h-20 w-full rounded border bg-transparent p-2" />
      </label>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {rubric.task_policy.requirements.map(r => { const item = value.requirements[r.id] || { status: '', evidence: '' }; return <div key={r.id} className="space-y-2 rounded-lg border border-slate-200/80 dark:border-slate-800 p-3">
          <p className="text-sm font-medium">{r.id === 'R0' ? 'Nhiệm vụ chính' : r.id}: {r.text}</p>
          <div className="space-y-1 text-sm"><span className="block">Mức thực hiện</span>
            <CustomSelect<string>
              disabled={disabled}
              value={item.status}
              placeholder="Chọn mức"
              onChange={val => onChange({ ...value, requirements: { ...value.requirements, [r.id]: { ...item, status: val } } })}
              options={[
                { value: 'MET', label: 'Đã đáp ứng' },
                { value: 'PARTIAL', label: 'Chưa đầy đủ' },
                { value: 'MISSING', label: 'Chưa thực hiện' },
              ]}
            />
          </div>
          <label className="block text-sm">{speaking ? 'Ghi lời thực sự nghe được từ audio gốc' : 'Trích nguyên văn từ bài làm'} {item.status === 'MISSING' ? '(có thể để trống)' : '(bắt buộc)'}
            <textarea maxLength={1200} value={item.evidence} onChange={event => onChange({ ...value, requirements: { ...value.requirements, [r.id]: { ...item, evidence: event.target.value } } })} className="mt-1 min-h-16 w-full rounded border bg-transparent p-2" />
          </label>
        </div> })}
      </div>
      <p className="text-sm text-slate-600 dark:text-slate-300">{speaking ? 'Nghe audio gốc để xác nhận từng mục tiêu; trích dẫn của giáo viên là minh chứng nghe thủ công. Bài không thực hiện nhiệm vụ nhận 0; bài tự do đạt một phần tối đa 79 theo band nội bộ. Hội thoại được giới hạn theo mức hoàn thành từng lượt (đầy đủ, một phần hoặc chưa thực hiện); bài đọc/nhại được giới hạn theo mức hoàn thành văn bản ở tiêu chí đáp ứng đề.' : 'Bài hoàn toàn lệch đề nhận 0 điểm bài làm; điểm ngôn ngữ vẫn được giữ để hướng dẫn học. Đáp ứng đầy đủ: tiêu chí đáp ứng đề từ 80; đáp ứng một phần: lớn hơn 0 và dưới 80.'}</p>
    </div>}
    {!!rubric.quick_feedback?.length && <fieldset className="space-y-2 rounded-lg border border-slate-200 p-3 dark:border-slate-700">
      <legend className="px-1 text-sm font-medium">Nhận định chọn nhanh</legend>
      <p className="text-xs text-slate-500">Chọn các lỗi đã xác nhận từ bài gốc. Các lựa chọn tạo nhận xét, không tự trừ điểm.</p>
      <div className="grid gap-2 sm:grid-cols-2">{rubric.quick_feedback.map(item => <label key={item.code} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700">
        <input type="checkbox" checked={value.feedbackTags?.includes(item.code) || false} onChange={event => onChange({ ...value, feedbackTags: event.target.checked ? [...(value.feedbackTags || []), item.code] : (value.feedbackTags || []).filter(code => code !== item.code) })} className="h-4 w-4 accent-indigo-600" />{item.label}
      </label>)}</div>
    </fieldset>}
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">{rubric.criteria.map(c => <label key={c.key} className="block text-sm">
      <span className="mb-1 flex justify-between gap-2"><span>{c.label}</span><span className="text-slate-500">{!c.applicable ? 'Không áp dụng' : rubric.aggregation === 'WEIGHTED' ? `${Number(c.weight.toFixed(2))}%` : 'Chẩn đoán /100'}</span></span>
      {c.applicable && <><input aria-label={`Điểm giáo viên: ${c.label}`} type="number" min={0} max={100} step={1} value={value.scores[c.key] || ''}
        onChange={event => onChange({ ...value, scores: { ...value.scores, [c.key]: event.target.value } })}
        className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 dark:border-slate-700 dark:bg-slate-900" />
        <span className="mt-1 block text-xs leading-5 text-slate-500">{c.guidance}</span></>}
    </label>)}</div>
    {rubric.aggregation === 'HOLISTIC' && <><div className="space-y-1 rounded-lg bg-slate-50 p-3 text-xs leading-5 dark:bg-slate-800">{rubric.bands.map(band => <p key={band}>{band}</p>)}</div>
      <label className="block text-sm">Điểm tác vụ của giáo viên (0–{rubric.max_score})<input aria-label="Điểm tác vụ của giáo viên" type="number" min={0} max={rubric.max_score} step={1} value={value.raw} onChange={event => onChange({ ...value, raw: event.target.value })} className="mt-1 h-11 w-full rounded-lg border border-slate-300 bg-white px-3 dark:border-slate-700 dark:bg-slate-900" /></label></>}
    <p aria-live="polite" className="text-sm font-semibold">{pending ? 'Đang kiểm tra điểm trên máy chủ…' : calculated ? `Điểm giáo viên: ${calculated.raw}/${rubric.max_score}${rubric.standard === 'TOEIC' ? ` · Tỷ lệ nội bộ ${calculated.overall}/100` : ''}` : 'Nhập đủ phiếu chấm để tính điểm.'}</p>
    {error && <p role="alert" className="whitespace-pre-line text-sm text-red-700 dark:text-red-300">{error}</p>}
    {calculated?.score_policy?.applied_cap === 0 && <p className="text-sm">Điểm trước điều kiện: {calculated.score_policy.pre_policy_score}; điểm cuối: 0 do không thực hiện nhiệm vụ.</p>}
    {calculated?.score_policy?.applied_cap != null && calculated.score_policy.applied_cap > 0 && <p className="text-sm">Điểm trước điều kiện: {calculated.score_policy.pre_policy_score}; trần theo mức thực hiện nhiệm vụ: {calculated.score_policy.applied_cap}; điểm cuối: {calculated.raw}.</p>}
    <p className="text-xs leading-5 text-slate-500">Điểm tổng được kiểm tra và tính lại trên máy chủ. Nhận xét phải giải thích căn cứ chấm từ bài làm gốc.</p>
  </fieldset>
}

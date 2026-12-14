// Nhận xét riêng và xác nhận tính độc lập trước khi lưu phiếu giáo viên.
import { useId } from 'react'
import { MessageSquareText, ShieldCheck } from 'lucide-react'
import {
  GradingCheckbox,
  GradingFormSection,
  GradingSelect,
  GradingTextArea,
} from '@/features/submissions/components/grading.form.controls'
import { tUi, useUiLanguage } from '@/i18n/ui.text'

export function TeacherReviewConfirmation({
  feedback,
  onFeedbackChange,
  priorExposure,
  onPriorExposureChange,
  confirmed,
  onConfirmedChange,
  disabled,
}: {
  feedback: string
  onFeedbackChange: (value: string) => void
  priorExposure: string
  onPriorExposureChange: (value: string) => void
  confirmed: boolean
  onConfirmedChange: (value: boolean) => void
  disabled: boolean
}) {
  useUiLanguage()
  const id = useId()
  return (
    <div className="grid min-w-0 items-start gap-5 lg:grid-cols-2">
      <GradingFormSection
        icon={MessageSquareText}
        title={tUi('Nhận xét riêng của giáo viên')}
        description={tUi('Nhận xét cần bám sát nội dung học viên đã nộp.')}
      >
        <GradingTextArea
          label={tUi('Nội dung nhận xét')}
          required
          disabled={disabled}
          maxLength={5000}
          rows={6}
          value={feedback}
          onChange={(e) => onFeedbackChange(e.target.value)}
          placeholder={tUi('Nêu điểm làm tốt, lỗi cụ thể, dẫn chứng và hướng cải thiện…')}
          hint={tUi('Giải thích rõ căn cứ cho điểm và bước học viên cần luyện tiếp.')}
        />
      </GradingFormSection>
      <GradingFormSection
        icon={ShieldCheck}
        title={tUi('Xác nhận trước khi chốt điểm')}
        description={tUi('Kiểm tra việc tiếp xúc kết quả AI và xác nhận đã tự đánh giá bài gốc.')}
      >
        <div className="space-y-2">
          <label
            htmlFor={id}
            className="block text-sm font-medium leading-6 text-slate-700 dark:text-slate-200"
          >
            {tUi('Trước khi chấm, bạn đã xem điểm hoặc nhận xét AI của bài này ở nơi khác chưa?')}
          </label>
          <GradingSelect<string>
            id={id}
            disabled={disabled}
            value={priorExposure}
            onChange={onPriorExposureChange}
            showSearch={false}
            placeholder={tUi('Chọn xác nhận')}
            options={[
              { value: 'no', label: tUi('Chưa xem') },
              { value: 'yes', label: tUi('Đã xem') },
            ]}
          />
        </div>
        <GradingCheckbox
          disabled={disabled}
          checked={confirmed}
          onChange={(e) => onConfirmedChange(e.target.checked)}
          label={tUi('Tôi đã kiểm tra đề và bài làm gốc, tự đánh giá và tự nhập phiếu chấm này.')}
        />
      </GradingFormSection>
    </div>
  )
}

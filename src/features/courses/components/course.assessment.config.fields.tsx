// Component giao diện cấu hình tiêu chuẩn đánh giá Nói và Viết cho khóa học TOEIC 4 kỹ năng.
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Input, InputNumber, Tag, Tooltip } from 'antd'
import { Mic, PenTool, Scale, Info, Sliders, ChevronDown, ChevronUp } from 'lucide-react'
import { api } from '@/services/api.client'
import { CustomSelect } from '@/components/custom.select'
import { tUi, useUiLanguage } from '@/i18n/ui.text'

const { TextArea } = Input

export interface CourseAssessmentConfig {
  duration_minutes?: number
  comparison_group?: string
  measurement_profile_id?: string
  speaking?: {
    exercise_type?: string
    grading_standard?: string
    cefr_level?: string
  }
  writing?: {
    exercise_type?: string
    grading_standard?: string
    writing_level?: string
    min_words?: number
    max_words?: number
    task_requirements?: string[]
    keywords?: string[]
    image_description?: string
  }
  weights?: Record<string, number>
  minimum_scores?: Record<string, number>
}

const SPEAKING_TYPES = [
  { value: 'OPINION_RESPONSE', get label() { return tUi('Nêu quan điểm (Express an Opinion)') } },
  { value: 'READ_ALOUD', get label() { return tUi('Đọc thành tiếng (Read Aloud)') } },
  { value: 'DESCRIBE_PICTURE', get label() { return tUi('Mô tả tranh (Describe a Picture)') } },
  { value: 'ANSWER_QUESTION', get label() { return tUi('Trả lời câu hỏi (Respond to Questions)') } },
  { value: 'RESPOND_USING_INFORMATION', get label() { return tUi('Trả lời theo thông tin cho sẵn (Propose a Solution)') } },
]

const WRITING_TYPES = [
  { value: 'EXPRESS_OPINION', get label() { return tUi('Viết bài nêu quan điểm (Write an Opinion Essay)') } },
  { value: 'WRITE_EMAIL', get label() { return tUi('Trả lời email (Respond to an Email)') } },
  { value: 'DESCRIBE_PICTURE', get label() { return tUi('Viết câu theo tranh (Write a Sentence Based on Picture)') } },
  { value: 'SENTENCE_COMPLETION', get label() { return tUi('Hoàn thành câu (Sentence Completion)') } },
]

const CEFR_LEVELS = [
  { value: 'A1', get label() { return tUi('A1 - Căn bản') } },
  { value: 'A2', get label() { return tUi('A2 - Sơ cấp') } },
  { value: 'B1', get label() { return tUi('B1 - Trung cấp (Target 550-650)') } },
  { value: 'B2', get label() { return tUi('B2 - Khá (Target 700-800)') } },
  { value: 'C1', get label() { return tUi('C1 - Cao cấp (Target 850-950)') } },
  { value: 'C2', get label() { return tUi('C2 - Thành thạo (Target 990)') } },
]

const SKILL_COLORS: Record<string, { bg: string; text: string; badge: string }> = {
  LISTENING: { bg: 'bg-blue-50/60 dark:bg-blue-950/20', text: 'text-blue-700 dark:text-blue-300', badge: 'blue' },
  READING: { bg: 'bg-cyan-50/60 dark:bg-cyan-950/20', text: 'text-cyan-700 dark:text-cyan-300', badge: 'cyan' },
  SPEAKING: { bg: 'bg-amber-50/60 dark:bg-amber-950/20', text: 'text-amber-700 dark:text-amber-300', badge: 'gold' },
  WRITING: { bg: 'bg-emerald-50/60 dark:bg-emerald-950/20', text: 'text-emerald-700 dark:text-emerald-300', badge: 'green' },
}

export function CourseAssessmentConfigFields({
  value = {},
  onChange,
}: {
  value?: CourseAssessmentConfig
  onChange: (val: CourseAssessmentConfig) => void
}) {
  useUiLanguage()
  const [isExpanded, setIsExpanded] = useState(false)

  const profiles = useQuery({
    queryKey: ['measurement-profiles'],
    queryFn: () =>
      api.get<Array<{ _id: string; name: string; version: string; comparison_group: string }>>(
        '/progress/measurement-profiles'
      ),
    enabled: isExpanded,
  })

  const measurementProfileOptions = [
    { value: '', label: tUi('Chỉ theo dõi điểm nội bộ (Chưa kích hoạt hiệu chuẩn)') },
    ...(profiles.data?.map((p) => ({
      value: p._id,
      label: tUi('{{v0}} · Phiên bản: {{v1}}', { v0: p.name, v1: p.version }),
    })) || []),
  ]

  const isWritingSentence = value.writing?.exercise_type === 'SENTENCE_COMPLETION'

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white/90 dark:border-slate-800 dark:bg-slate-900/90 shadow-xs overflow-hidden">
      <div
        onClick={() => setIsExpanded((prev) => !prev)}
        className={`flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 p-4 sm:px-5 cursor-pointer select-none transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40 ${
          isExpanded ? 'border-b border-slate-100 dark:border-slate-800' : ''
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="p-1.5 rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-400 shrink-0">
            <Sliders className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h5 className="text-xs font-bold text-slate-800 dark:text-slate-100 uppercase tracking-wider">
              {tUi('Cấu hình đánh giá Nói / Viết (Assessment Rubric)')}
            </h5>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {tUi('Thiết lập tiêu chuẩn chấm điểm AI, nhóm đề tương đương và phân bổ trọng số 4 kỹ năng')}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Tag color="purple" className="m-0 font-semibold text-[10px] uppercase">
            AI Evaluator
          </Tag>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              setIsExpanded((prev) => !prev)
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors cursor-pointer"
          >
            <span className="hidden sm:inline">{isExpanded ? tUi('Thu gọn') : tUi('Mở rộng')}</span>
            {isExpanded ? <ChevronUp className="w-3.5 h-3.5 text-slate-500" /> : <ChevronDown className="w-3.5 h-3.5 text-slate-500" />}
          </button>
        </div>
      </div>

      {isExpanded && (
        <div className="p-4 sm:p-5 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
            <span>{tUi('Nhóm đề tương đương để đo tiến bộ')}</span>
            <Tooltip title={tUi('Chỉ dùng cùng mã khi cấu trúc, độ khó và điều kiện làm bài tương đương để AI theo dõi mức độ tiến bộ của học viên')}>
              <Info className="w-3.5 h-3.5 text-slate-400 cursor-pointer" />
            </Tooltip>
          </label>
          <Input
            value={value.comparison_group || ''}
            onChange={(e) => onChange({ ...value, comparison_group: e.target.value })}
            placeholder={tUi('Ví dụ: TOEIC_SW_SET_A, PROGRESSION_LEVEL_1...')}
            size="middle"
            className="rounded-xl text-xs"
          />
          <p className="text-[11px] text-slate-400">{tUi('Dùng mã định danh đồng bộ giữa các bài kiểm tra cùng cấp độ')}</p>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
            <span>{tUi('Hiệu chuẩn ước tính TOEIC')}</span>
            <Tooltip title={tUi('Hiệu chuẩn chỉ áp dụng nếu bài thi khớp với cấu trúc, thời lượng và rubric chuẩn')}>
              <Info className="w-3.5 h-3.5 text-slate-400 cursor-pointer" />
            </Tooltip>
          </label>
          <CustomSelect<string>
            value={value.measurement_profile_id || ''}
            onChange={(selectedId) => {
              const selected = profiles.data?.find((p) => p._id === selectedId)
              onChange({
                ...value,
                measurement_profile_id: selectedId || undefined,
                comparison_group: selected?.comparison_group || value.comparison_group,
              })
            }}
            options={measurementProfileOptions}
            size="md"
            className="w-full"
          />
          <p className="text-[11px] text-slate-400">{tUi('Mỗi phiên thi của học viên sẽ giữ nguyên phiên bản hiệu chuẩn đã chọn')}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
        <div className="rounded-xl border border-amber-200/80 bg-amber-50/20 dark:border-amber-900/40 dark:bg-amber-950/10 p-4 space-y-3.5">
          <div className="flex items-center justify-between border-b border-amber-100 dark:border-amber-900/40 pb-2">
            <span className="text-xs font-extrabold text-amber-800 dark:text-amber-200 flex items-center gap-1.5">
              <Mic className="w-4 h-4 text-amber-600" />
              {tUi('Tiêu chuẩn kỹ năng Nói (Speaking)')}
            </span>
            <Tag color="gold" className="m-0 text-[10px] font-bold">
              Speaking
            </Tag>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">{tUi('Dạng bài Nói (Speaking Task)')}</label>
            <CustomSelect<string>
              value={value.speaking?.exercise_type || 'OPINION_RESPONSE'}
              onChange={(exercise_type) =>
                onChange({
                  ...value,
                  speaking: { ...value.speaking, exercise_type },
                })
              }
              options={SPEAKING_TYPES}
              className="w-full"
              size="md"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">{tUi('Chuẩn chấm điểm Speaking')}</label>
            <CustomSelect<string>
              value={value.speaking?.grading_standard || 'PRACTICAL'}
              onChange={(grading_standard) =>
                onChange({
                  ...value,
                  speaking: { ...value.speaking, grading_standard },
                })
              }
              options={[
                { value: 'PRACTICAL', label: tUi('Luyện tập thực tế (Thang điểm 0–100)') },
                { value: 'TOEIC', label: tUi('Tham chiếu Rubric TOEIC theo nhiệm vụ bài thi') },
              ]}
              className="w-full"
              size="md"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">{tUi('Trình độ mục tiêu')}</label>
            <CustomSelect<string>
              value={value.speaking?.cefr_level || 'B1'}
              onChange={(cefr_level) =>
                onChange({
                  ...value,
                  speaking: { ...value.speaking, cefr_level },
                })
              }
              options={CEFR_LEVELS}
              className="w-full"
              size="md"
            />
          </div>
        </div>

        <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/20 dark:border-emerald-900/40 dark:bg-emerald-950/10 p-4 space-y-3.5">
          <div className="flex items-center justify-between border-b border-emerald-100 dark:border-emerald-900/40 pb-2">
            <span className="text-xs font-extrabold text-emerald-800 dark:text-emerald-200 flex items-center gap-1.5">
              <PenTool className="w-4 h-4 text-emerald-600" />
              {tUi('Tiêu chuẩn kỹ năng Viết (Writing)')}
            </span>
            <Tag color="green" className="m-0 text-[10px] font-bold">
              Writing
            </Tag>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">{tUi('Dạng bài Viết (Writing Task)')}</label>
            <CustomSelect<string>
              value={value.writing?.exercise_type || 'EXPRESS_OPINION'}
              onChange={(exercise_type) =>
                onChange({
                  ...value,
                  writing: {
                    ...value.writing,
                    exercise_type,
                    ...(exercise_type === 'SENTENCE_COMPLETION' ? { grading_standard: 'PRACTICAL' } : {}),
                  },
                })
              }
              options={WRITING_TYPES}
              className="w-full"
              size="md"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">{tUi('Chuẩn chấm điểm Writing')}</label>
            <CustomSelect<string>
              value={value.writing?.grading_standard || 'PRACTICAL'}
              onChange={(grading_standard) =>
                onChange({
                  ...value,
                  writing: { ...value.writing, grading_standard },
                })
              }
              options={[
                { value: 'PRACTICAL', label: tUi('Luyện tập thực tế (Thang điểm 0–100)') },
                {
                  value: 'TOEIC',
                  label: tUi('Tham chiếu Rubric TOEIC theo nhiệm vụ bài thi'),
                  disabled: isWritingSentence,
                },
              ]}
              className="w-full"
              size="md"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">{tUi('Trình độ mục tiêu')}</label>
            <CustomSelect<string>
              value={value.writing?.writing_level || 'B1'}
              onChange={(writing_level) =>
                onChange({
                  ...value,
                  writing: { ...value.writing, writing_level },
                })
              }
              options={CEFR_LEVELS}
              className="w-full"
              size="md"
            />
          </div>

          <div className="grid grid-cols-2 gap-3 pt-0.5">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">{tUi('Số từ tối thiểu')}</label>
              <InputNumber
                min={0}
                max={10000}
                value={value.writing?.min_words ?? null}
                onChange={(min_words) =>
                  onChange({
                    ...value,
                    writing: {
                      ...value.writing,
                      min_words: min_words === null ? undefined : Number(min_words),
                    },
                  })
                }
                placeholder={tUi('Ví dụ: 80')}
                className="w-full"
                size="middle"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">{tUi('Số từ tối đa')}</label>
              <InputNumber
                min={0}
                max={10000}
                value={value.writing?.max_words ?? null}
                onChange={(max_words) =>
                  onChange({
                    ...value,
                    writing: {
                      ...value.writing,
                      max_words: max_words === null ? undefined : Number(max_words),
                    },
                  })
                }
                placeholder={tUi('Ví dụ: 300')}
                className="w-full"
                size="middle"
              />
            </div>
          </div>

          <div className="space-y-1 pt-1">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              {tUi('Yêu cầu nội dung Writing (mỗi dòng một ý)')}
            </label>
            <TextArea
              autoSize={{ minRows: 2, maxRows: 4 }}
              value={value.writing?.task_requirements?.join('\n') || ''}
              onChange={(e) =>
                onChange({
                  ...value,
                  writing: {
                    ...value.writing,
                    task_requirements: e.target.value.split('\n'),
                  },
                })
              }
              onBlur={() =>
                onChange({
                  ...value,
                  writing: {
                    ...value.writing,
                    task_requirements: value.writing?.task_requirements?.map((x) => x.trim()).filter(Boolean),
                  },
                })
              }
              placeholder={tUi('Nhập từng tiêu chí nội dung bắt buộc...')}
              className="rounded-xl text-xs"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              {tUi('Từ khóa bắt buộc (phân cách bằng dấu phẩy)')}
            </label>
            <Input
              value={value.writing?.keywords?.join(',') || ''}
              onChange={(e) =>
                onChange({
                  ...value,
                  writing: {
                    ...value.writing,
                    keywords: e.target.value.split(','),
                  },
                })
              }
              onBlur={() =>
                onChange({
                  ...value,
                  writing: {
                    ...value.writing,
                    keywords: value.writing?.keywords?.map((x) => x.trim()).filter(Boolean),
                  },
                })
              }
              placeholder={tUi('Ví dụ: however, in addition, because...')}
              className="rounded-xl text-xs"
              size="middle"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              {tUi('Mô tả nội dung tranh dùng để đối chiếu (nếu có)')}
            </label>
            <TextArea
              autoSize={{ minRows: 2, maxRows: 3 }}
              value={value.writing?.image_description || ''}
              onChange={(e) =>
                onChange({
                  ...value,
                  writing: {
                    ...value.writing,
                    image_description: e.target.value,
                  },
                })
              }
              placeholder={tUi('Mô tả bối cảnh hình ảnh để hỗ trợ AI chấm bài viết tranh chính xác...')}
              className="rounded-xl text-xs"
            />
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200/80 bg-slate-50/50 dark:border-slate-800 dark:bg-slate-900/50 p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200/60 dark:border-slate-800 pb-2">
          <div className="flex items-center gap-1.5">
            <Scale className="w-4 h-4 text-indigo-600" />
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
              {tUi('Phân bổ trọng số & Điểm sàn 4 kỹ năng')}
            </span>
          </div>
          <p className="text-[11px] text-slate-500">
            {tUi('Mỗi kỹ năng có trọng số mặc định 25%. Tổng điểm là đánh giá nội bộ khóa học.')}
          </p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {(['LISTENING', 'READING', 'SPEAKING', 'WRITING'] as const).map((skill) => {
            const currentWeight = value.weights?.[skill] ?? 25
            const currentMinScore = value.minimum_scores?.[skill] ?? 0
            const colorCfg = SKILL_COLORS[skill]

            return (
              <div
                key={skill}
                className={`rounded-xl border border-slate-200/80 dark:border-slate-800 p-3 space-y-2.5 ${colorCfg.bg}`}
              >
                <div className="flex items-center justify-between">
                  <span className={`text-xs font-black ${colorCfg.text}`}>{skill}</span>
                  <Tag color={colorCfg.badge} className="m-0 text-[10px] font-bold">
                    {currentWeight}%
                  </Tag>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block">
                    {tUi('Trọng số (%)')}
                  </label>
                  <InputNumber
                    min={1}
                    max={100}
                    value={currentWeight}
                    addonAfter="%"
                    size="small"
                    className="w-full text-xs"
                    onChange={(val) =>
                      onChange({
                        ...value,
                        weights: {
                          LISTENING: 25,
                          READING: 25,
                          SPEAKING: 25,
                          WRITING: 25,
                          ...value.weights,
                          [skill]: Number(val || 25),
                        },
                      })
                    }
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block">
                    {tUi('Điểm sàn tối thiểu')}
                  </label>
                  <InputNumber
                    min={0}
                    max={100}
                    value={currentMinScore}
                    addonAfter="pts"
                    size="small"
                    className="w-full text-xs"
                    onChange={(val) =>
                      onChange({
                        ...value,
                        minimum_scores: {
                          ...value.minimum_scores,
                          [skill]: Number(val || 0),
                        },
                      })
                    }
                  />
                </div>
              </div>
            )
          })}
        </div>
      </div>
        </div>
      )}
    </div>
  )
}

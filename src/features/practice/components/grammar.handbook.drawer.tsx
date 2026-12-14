// Drawer chỉnh sửa chi tiết chủ điểm lý thuyết ngữ pháp & thể công thức.

import { useEffect, useState } from 'react'
import {
  Drawer,
  Form,
  Input,
  InputNumber,
  Switch,
  Button,
  Tabs,
  Space,
  Card,
  Popconfirm,
  Upload,
  Image,
  Tag,
  Divider,
} from 'antd'
import {
  PlusOutlined,
  DeleteOutlined,
  UploadOutlined,
  SaveOutlined,
} from '@ant-design/icons'
import { toast } from '@/store/toast.store'
import { API_CONFIG } from '@/config/api.config'
import { CustomSelect } from '@/components/custom.select'
import type {
  GrammarHandbookItem,
  GrammarHandbookPayload,
} from '@/features/practice/types/grammar-handbook-admin.types'
import { tUi, useUiLanguage } from '@/i18n/ui.text'

interface Props {
  visible: boolean
  item: GrammarHandbookItem | null
  onClose: () => void
  onSave: (payload: GrammarHandbookPayload) => Promise<void>
  onUploadImage?: (id: string, file: File) => Promise<{ image_url: string }>
  loading?: boolean
}

const CATEGORY_OPTIONS = [
  { value: 'TENSES', get label() { return tUi('12 Thì tiếng Anh (TENSES)') } },
  { value: 'PARTS_OF_SPEECH', get label() { return tUi('Từ loại: Danh, Đại, Tính, Trạng (PARTS_OF_SPEECH)') } },
  { value: 'COMPARISONS', get label() { return tUi('Các dạng so sánh (COMPARISONS)') } },
  { value: 'MODALS', get label() { return tUi('Động từ khuyết thiếu (MODALS)') } },
  { value: 'PASSIVE', get label() { return tUi('Câu bị động (PASSIVE)') } },
  { value: 'PASSIVE_VOICE', get label() { return tUi('Câu bị động nâng cao (PASSIVE_VOICE)') } },
  { value: 'CONDITIONALS', get label() { return tUi('Câu điều kiện & Đảo ngữ (CONDITIONALS)') } },
  { value: 'RELATIVE_CLAUSES', get label() { return tUi('Mệnh đề quan hệ & Rút gọn (RELATIVE_CLAUSES)') } },
  { value: 'VERB_PATTERNS', label: 'V-ing vs To-V (VERB_PATTERNS)' },
  { value: 'PARTICIPLES', get label() { return tUi('Phân từ & Mệnh đề phân từ (PARTICIPLES)') } },
  { value: 'AGREEMENT', get label() { return tUi('Sự hòa hợp Chủ - Vị (AGREEMENT)') } },
  { value: 'CONJUNCTIONS', get label() { return tUi('Liên từ kết hợp & Phụ thuộc (CONJUNCTIONS)') } },
  { value: 'PREPOSITIONS', get label() { return tUi('Giới từ thời gian, nơi chốn, cụm (PREPOSITIONS)') } },
  { value: 'ARTICLES', get label() { return tUi('Mạo từ A, An, The (ARTICLES)') } },
  { value: 'QUANTIFIERS', get label() { return tUi('Từ chỉ số lượng (QUANTIFIERS)') } },
  { value: 'INVERSION', get label() { return tUi('Đảo ngữ phủ định (INVERSION)') } },
  { value: 'SUBJUNCTIVE', get label() { return tUi('Thể giả định / Thức giả định (SUBJUNCTIVE)') } },
  { value: 'REPORTED_SPEECH', get label() { return tUi('Câu tường thuật (REPORTED_SPEECH)') } },
  { value: 'QUESTIONS', get label() { return tUi('Câu hỏi đuôi & Trực tiếp (QUESTIONS)') } },
  { value: 'SENTENCE_STRUCTURE', get label() { return tUi('Cấu trúc song song & Câu phức (SENTENCE_STRUCTURE)') } },
  { value: 'OTHER', get label() { return tUi('Chủ điểm khác (OTHER)') } },
]

const CEFR_OPTIONS = [
  { value: 'A1', get label() { return tUi('A1 - Mới bắt đầu') } },
  { value: 'A2', get label() { return tUi('A2 - Sơ cấp') } },
  { value: 'B1', get label() { return tUi('B1 - Trung cấp (TOEIC 450-650)') } },
  { value: 'B2', get label() { return tUi('B2 - Trung cao cấp (TOEIC 650-800)') } },
  { value: 'C1', get label() { return tUi('C1 - Cao cấp (TOEIC 800+)') } },
]

const FORM_TYPE_OPTIONS = [
  { value: 'AFFIRMATIVE', get label() { return tUi('Khẳng định (+)') } },
  { value: 'NEGATIVE', get label() { return tUi('Phủ định (-)') } },
  { value: 'INTERROGATIVE', get label() { return tUi('Nghi vấn / Câu hỏi (?)') } },
  { value: 'WH_QUESTION', get label() { return tUi('Câu hỏi Wh-words') } },
  { value: 'SPECIAL', get label() { return tUi('Cấu trúc đặc biệt / Ngoại lệ') } },
]

function getImageUrl(url?: string): string {
  if (!url) return ''
  if (url.startsWith('http')) return url
  const base = (API_CONFIG.BASE_URL || '').replace(/\/+$/, '')
  const cleanKey = url.replace(/^\/+/, '')
  return `${base}/media/stream/${cleanKey}`
}

export function GrammarHandbookDrawer({
  visible,
  item,
  onClose,
  onSave,
  onUploadImage,
  loading,
}: Props) {
  useUiLanguage()
  const [form] = Form.useForm()
  const [activeTab, setActiveTab] = useState('1')
  const [uploadingImage, setUploadingImage] = useState(false)
  const [currentImageUrl, setCurrentImageUrl] = useState<string>('')

  useEffect(() => {
    if (visible) {
      if (item) {
        form.setFieldsValue({
          ...item,
          formula_details: item.formula_details || [],
        })
        setCurrentImageUrl(item.image_url || '')
      } else {
        form.resetFields()
        form.setFieldsValue({
          cefr_level: 'B1',
          category: 'TENSES',
          is_published: true,
          is_featured: false,
          toeic_relevance: 650,
          formula_details: [
            {
              form_type: 'AFFIRMATIVE',
              form_label: 'Thể Khẳng định (+)',
              pattern: 'S + V...',
              examples: [
                { sentence_en: '', sentence_vi: '', highlight: '' },
                { sentence_en: '', sentence_vi: '', highlight: '' },
                { sentence_en: '', sentence_vi: '', highlight: '' },
              ],
            },
            {
              form_type: 'NEGATIVE',
              form_label: 'Thể Phủ định (-)',
              pattern: 'S + not...',
              examples: [
                { sentence_en: '', sentence_vi: '', highlight: '' },
                { sentence_en: '', sentence_vi: '', highlight: '' },
                { sentence_en: '', sentence_vi: '', highlight: '' },
              ],
            },
            {
              form_type: 'INTERROGATIVE',
              form_label: 'Thể Nghi vấn (?)',
              pattern: 'Auxiliary + S + V...?',
              examples: [
                { sentence_en: '', sentence_vi: '', highlight: '' },
                { sentence_en: '', sentence_vi: '', highlight: '' },
                { sentence_en: '', sentence_vi: '', highlight: '' },
              ],
            },
          ],
        })
        setCurrentImageUrl('')
      }
      setActiveTab('1')
    }
  }, [visible, item, form])

  const handleFinish = async (values: GrammarHandbookPayload) => {
    try {
      const payload: GrammarHandbookPayload = {
        ...values,
        image_url: currentImageUrl || values.image_url,
      }
      await onSave(payload)
      onClose()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : tUi('Không thể lưu chủ điểm ngữ pháp')
      toast.error(msg)
    }
  }

  const handleFileChange = async (file: File) => {
    if (!item?._id || !onUploadImage) {
      toast.warning(tUi('Vui lòng lưu thông tin chủ điểm trước khi tải ảnh lên R2'))
      return
    }
    setUploadingImage(true)
    try {
      const res = await onUploadImage(item._id, file)
      setCurrentImageUrl(res.image_url)
      form.setFieldValue('image_url', res.image_url)
      toast.success(tUi('Đã tải ảnh lên Cloudflare R2 thành công!'))
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : tUi('Lỗi tải ảnh lên R2')
      toast.error(msg)
    } finally {
      setUploadingImage(false)
    }
  }

  return (
    <Drawer
      title={
        item
          ? tUi('Chỉnh sửa: {{v0}}', { v0: item.title_vi || item.title_en })
          : tUi('Thêm mới Chủ điểm Lý thuyết Ngữ pháp')
      }
      open={visible}
      onClose={onClose}
      width={780}
      destroyOnClose
      extra={
        <Space>
          <Button onClick={onClose}>{tUi('Hủy')}</Button>
          <Button
            type="primary"
            icon={<SaveOutlined />}
            loading={loading}
            onClick={() => form.submit()}
          >
            {tUi('Lưu thay đổi')}
          </Button>
        </Space>
      }
    >
      <Form form={form} layout="vertical" onFinish={handleFinish}>
        <Tabs
          activeKey={activeTab}
          onChange={setActiveTab}
          items={[
            {
              key: '1',
              label: tUi('1. Thông tin chung'),
              children: (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <Form.Item
                      name="title_vi"
                      label={tUi('Tên chủ điểm (Tiếng Việt)')}
                      rules={[{ required: true, message: tUi('Vui lòng nhập tên tiếng Việt') }]}
                    >
                      <Input placeholder={tUi('VD: Thì Hiện tại hoàn thành')} />
                    </Form.Item>
                    <Form.Item
                      name="title_en"
                      label={tUi('Tên chủ điểm (Tiếng Anh)')}
                      rules={[{ required: true, message: tUi('Vui lòng nhập tên tiếng Anh') }]}
                    >
                      <Input placeholder="VD: Present Perfect Tense" />
                    </Form.Item>
                  </div>

                  <div className="grid grid-cols-3 gap-4">
                    <Form.Item
                      name="slug"
                      label={tUi('Định danh URL (Slug)')}
                      rules={[{ required: true, message: tUi('Vui lòng nhập slug duy nhất') }]}
                    >
                      <Input placeholder="VD: present-perfect-tense" />
                    </Form.Item>
                    <Form.Item
                      name="category"
                      label={tUi('Nhóm ngữ pháp')}
                      rules={[{ required: true, message: tUi('Chọn nhóm') }]}
                    >
                      <CustomSelect options={CATEGORY_OPTIONS} showSearch />
                    </Form.Item>
                    <Form.Item
                      name="cefr_level"
                      label={tUi('Cấp độ CEFR')}
                      rules={[{ required: true, message: tUi('Chọn level') }]}
                    >
                      <CustomSelect options={CEFR_OPTIONS} />
                    </Form.Item>
                  </div>

                  <div className="grid grid-cols-3 gap-4 bg-slate-50 p-3 rounded-xl border border-slate-200">
                    <Form.Item
                      name="toeic_relevance"
                      label={tUi('Điểm mục tiêu TOEIC')}
                      tooltip={tUi('Điểm số mục tiêu liên quan đến chủ điểm này (VD: 450, 650, 850)')}
                    >
                      <InputNumber min={0} max={990} style={{ width: '100%' }} />
                    </Form.Item>
                    <Form.Item
                      name="is_published"
                      label={tUi('Xuất bản cho học viên')}
                      valuePropName="checked"
                    >
                      <Switch checkedChildren={tUi('Hiển thị')} unCheckedChildren={tUi('Ẩn')} />
                    </Form.Item>
                    <Form.Item
                      name="is_featured"
                      label={tUi('Chủ điểm trọng điểm')}
                      valuePropName="checked"
                    >
                      <Switch checkedChildren={tUi('Nổi bật')} unCheckedChildren={tUi('Thường')} />
                    </Form.Item>
                  </div>

                  <Form.Item name="description_vi" label={tUi('Tóm tắt ứng dụng (Tiếng Việt)')}>
                    <Input.TextArea
                      rows={2}
                      placeholder={tUi('Mô tả ngắn gọn mục đích và cách dùng chủ điểm này...')}
                    />
                  </Form.Item>
                </div>
              ),
            },
            {
              key: '2',
              label: tUi('2. Quy tắc & Ảnh R2'),
              children: (
                <div className="space-y-4">
                  {/* Banner Preview & Upload R2 */}
                  <Card size="small" title={tUi('Ảnh minh họa (Lưu trữ Cloudflare R2)')}>
                    <div className="flex items-start gap-4">
                      {currentImageUrl ? (
                        <div className="w-48 h-28 rounded-lg overflow-hidden border border-slate-200 bg-slate-100 flex-shrink-0">
                          <Image
                            src={getImageUrl(currentImageUrl)}
                            alt="Banner Preview"
                            width="100%"
                            height="100%"
                            style={{ objectFit: 'cover' }}
                          />
                        </div>
                      ) : (
                        <div className="w-48 h-28 rounded-lg border border-dashed border-slate-300 bg-slate-50 flex items-center justify-center text-slate-400 text-xs">
                          {tUi('Chưa có ảnh R2')}
                        </div>
                      )}

                      <div className="flex-1 space-y-2">
                        <Form.Item name="image_url" label={tUi('Đường dẫn tương đối R2')} className="mb-2">
                          <Input readOnly value={currentImageUrl} placeholder="/vocabulary/grammar/..." />
                        </Form.Item>

                        <Upload
                          beforeUpload={(file) => {
                            void handleFileChange(file)
                            return false
                          }}
                          showUploadList={false}
                          accept="image/*"
                        >
                          <Button icon={<UploadOutlined />} loading={uploadingImage}>
                            {currentImageUrl ? tUi('Tải ảnh mới thay thế (R2)') : tUi('Tải ảnh lên Cloudflare R2')}
                          </Button>
                        </Upload>
                        <p className="text-[11px] text-slate-400">
                          {tUi('Hỗ trợ JPG, PNG, WEBP. Ảnh sẽ được tự động đồng bộ lên Cloudflare R2.')}
                        </p>
                      </div>
                    </div>
                  </Card>

                  <Form.Item
                    name="structure_form"
                    label={tUi('Công thức cốt lõi (Core Structure)')}
                    rules={[{ required: true, message: tUi('Vui lòng nhập công thức cốt lõi') }]}
                  >
                    <Input placeholder="VD: S + have/has + V3/ed + O" className="font-mono font-bold" />
                  </Form.Item>

                  <Form.Item
                    name="rule_vi"
                    label={tUi('Quy tắc ngữ pháp chi tiết (Tiếng Việt)')}
                    rules={[{ required: true, message: tUi('Vui lòng nhập quy tắc chi tiết') }]}
                  >
                    <Input.TextArea
                      rows={3}
                      placeholder={tUi('Giải thích chi tiết quy tắc chia động từ, dấu hiệu nhận biết...')}
                    />
                  </Form.Item>

                  <Form.Item name="rule_en" label={tUi('Quy tắc ngữ pháp (Tiếng Anh - Tùy chọn)')}>
                    <Input.TextArea
                      rows={2}
                      placeholder="English grammar rule summary..."
                    />
                  </Form.Item>
                </div>
              ),
            },
            {
              key: '3',
              label: tUi('3. Thể công thức & 3 Ví dụ mẫu'),
              children: (
                <div>
                  <div className="mb-3 flex items-center justify-between">
                    <div>
                      <h4 className="font-bold text-slate-800 text-sm">
                        {tUi('Bóc tách thể công thức (+, -, ?, ...)')}
                      </h4>
                      <p className="text-xs text-slate-500">
                        {tUi('Mỗi thể công thức nên có đúng 3 câu ví dụ mẫu song ngữ Anh - Việt để người học nhận biết.')}
                      </p>
                    </div>
                  </div>

                  <Form.List name="formula_details">
                    {(fields, { add, remove }) => (
                      <div className="space-y-4">
                        {fields.map(({ key, name, ...restField }, index) => (
                          <Card
                            key={key}
                            size="small"
                            className="border-slate-300 shadow-xs"
                            title={
                              <div className="flex items-center gap-2">
                                <Tag color="blue">{tUi('Thể')} {index + 1}</Tag>
                                <span className="font-bold text-xs">
                                  {form.getFieldValue(['formula_details', name, 'form_label']) || tUi('Chi tiết thể')}
                                </span>
                              </div>
                            }
                            extra={
                              <Popconfirm
                                title={tUi('Xóa thể công thức này?')}
                                onConfirm={() => remove(name)}
                                okText={tUi('Xóa')}
                                cancelText={tUi('Hủy')}
                              >
                                <Button size="small" danger icon={<DeleteOutlined />} />
                              </Popconfirm>
                            }
                          >
                            <div className="grid grid-cols-2 gap-3 mb-2">
                              <Form.Item
                                {...restField}
                                name={[name, 'form_type']}
                                label={tUi('Loại thể')}
                                rules={[{ required: true, message: tUi('Chọn loại') }]}
                              >
                                <CustomSelect options={FORM_TYPE_OPTIONS} />
                              </Form.Item>
                              <Form.Item
                                {...restField}
                                name={[name, 'form_label']}
                                label={tUi('Tên nhãn thể hiển thị')}
                                rules={[{ required: true, message: tUi('Nhập nhãn') }]}
                              >
                                <Input placeholder={tUi('VD: Thể Khẳng định (+)')} />
                              </Form.Item>
                            </div>

                            <Form.Item
                              {...restField}
                              name={[name, 'pattern']}
                              label={tUi('Cấu trúc công thức')}
                              rules={[{ required: true, message: tUi('Nhập cấu trúc') }]}
                            >
                              <Input
                                placeholder="VD: S + have/has + V3/ed + O"
                                className="font-mono text-primary font-bold"
                              />
                            </Form.Item>

                            <Form.Item
                              {...restField}
                              name={[name, 'explanation']}
                              label={tUi('Giải thích / Lưu ý thể')}
                            >
                              <Input placeholder={tUi('VD: Chủ ngữ I/You/We/They dùng have, He/She/It dùng has...')} />
                            </Form.Item>

                            <Divider className="my-2" />

                            {/* Danh sách 3 câu ví dụ */}
                            <div>
                              <div className="flex items-center justify-between mb-2">
                                <span className="text-xs font-bold text-slate-700">
                                  {tUi('3 Câu ví dụ mẫu song ngữ:')}
                                </span>
                              </div>

                              <Form.List name={[name, 'examples']}>
                                {(exFields, { add: addEx, remove: removeEx }) => (
                                  <div className="space-y-2">
                                    {exFields.map((exField, exIndex) => (
                                      <div
                                        key={exField.key}
                                        className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 relative"
                                      >
                                        <div className="flex items-center justify-between mb-1">
                                          <span className="text-[11px] font-bold text-slate-500">
                                            {tUi('Ví dụ mẫu #')}{exIndex + 1}
                                          </span>
                                          {exFields.length > 1 && (
                                            <Button
                                              type="text"
                                              danger
                                              size="small"
                                              icon={<DeleteOutlined />}
                                              onClick={() => removeEx(exField.name)}
                                            />
                                          )}
                                        </div>

                                        <div className="space-y-2">
                                          <Form.Item
                                            name={[exField.name, 'sentence_en']}
                                            rules={[{ required: true, message: tUi('Nhập câu tiếng Anh') }]}
                                            className="mb-1"
                                          >
                                            <Input placeholder={tUi('Câu tiếng Anh (VD: We have completed the project.)')} />
                                          </Form.Item>
                                          <Form.Item
                                            name={[exField.name, 'sentence_vi']}
                                            rules={[{ required: true, message: tUi('Nhập bản dịch') }]}
                                            className="mb-1"
                                          >
                                            <Input placeholder={tUi('Bản dịch tiếng Việt...')} />
                                          </Form.Item>
                                          <Form.Item
                                            name={[exField.name, 'highlight']}
                                            className="mb-0"
                                          >
                                            <Input placeholder={tUi('Từ khóa nhận diện cần highlight (VD: have completed)')} />
                                          </Form.Item>
                                        </div>
                                      </div>
                                    ))}

                                    <Button
                                      type="dashed"
                                      size="small"
                                      block
                                      icon={<PlusOutlined />}
                                      onClick={() => addEx({ sentence_en: '', sentence_vi: '', highlight: '' })}
                                    >
                                      {tUi('Thêm câu ví dụ')}
                                    </Button>
                                  </div>
                                )}
                              </Form.List>
                            </div>
                          </Card>
                        ))}

                        <Button
                          type="dashed"
                          block
                          icon={<PlusOutlined />}
                          onClick={() =>
                            add({
                              form_type: 'SPECIAL',
                              form_label: 'Thể bổ sung',
                              pattern: '',
                              explanation: '',
                              examples: [
                                { sentence_en: '', sentence_vi: '', highlight: '' },
                              ],
                            })
                          }
                        >
                          {tUi('Thêm thể công thức mới')}
                        </Button>
                      </div>
                    )}
                  </Form.List>
                </div>
              ),
            },
            {
              key: '4',
              label: tUi('4. Bẫy & Mẹo TOEIC'),
              children: (
                <div className="space-y-4">
                  <Form.Item
                    name="common_mistakes"
                    label={tUi('Lỗi sai & Bẫy thường gặp (Common Mistakes)')}
                  >
                    <Input.TextArea
                      rows={4}
                      placeholder={tUi('Các lỗi nhầm lẫn điển hình trong đề thi TOEIC, cách tránh mất điểm...')}
                    />
                  </Form.Item>

                  <Form.Item
                    name="usage_notes"
                    label={tUi('Chiến thuật & Mẹo giải nhanh 5 giây (TOEIC Tips)')}
                  >
                    <Input.TextArea
                      rows={4}
                      placeholder={tUi('Mẹo làm bài nhanh Part 5/Part 6, các dấu hiệu nhận biết thần tốc...')}
                    />
                  </Form.Item>
                </div>
              ),
            },
          ]}
        />
      </Form>
    </Drawer>
  )
}


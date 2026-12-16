// Trang chỉnh sửa chi tiết chủ điểm ngữ pháp (Grammar Topic).

import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { BookOpen } from 'lucide-react'
import { PracticeEditorPage } from '@/features/practice/components/practice.editor.page'
import { usePracticeEditorExit } from '@/features/practice/hooks/use.practice.editor.exit'
import { Alert, Button, Card, Form, Input, Space, Spin, Switch, TreeSelect } from 'antd'
import { toast } from '@/store/toast.store'
import { CustomSelect } from '@/components/custom.select'
import { usePracticeText, localizedPracticeName } from '@/features/practice/hooks/use.practice.text'
import { applyPracticeFormError } from '@/features/practice/helpers/practice-form-error.helper'
import { grammarAdminKeys, useGrammarMutations, useGrammarTree } from '@/features/practice/hooks/use.grammar.admin'
import { grammarAdminService } from '@/features/practice/services/grammar-admin.service'
import { grammarDescendants, grammarTopicPayload } from '@/features/practice/helpers/grammar-admin.helper'
import { ipaError } from '@/features/practice/helpers/ipa-admin.helper'
import { ipaLevels } from '@/features/practice/types/ipa-admin.types'
import { grammarCategories, grammarCategoryLabels, type GrammarTopicPayload } from '@/features/practice/types/grammar-admin.types'
import { usePermission } from '@/features/rbac/hooks/use.permission'

export function GrammarTopicEditor({ id, readOnly, trash, onClose }: { id: string | null; readOnly: boolean; trash: boolean; onClose: () => void }) {
  const p = usePracticeText()
  const { can } = usePermission()
  const canWrite = id ? can('PUT', '/practice/admin/grammar/:kind/:id') : can('POST', '/practice/admin/grammar/:kind')
  const [form] = Form.useForm<GrammarTopicPayload>(); const [editing, setEditing] = useState(!readOnly && canWrite); const [dirty, setDirty] = useState(false); const [error, setError] = useState(''); const [saving, setSaving] = useState(false)
  const tree = useGrammarTree(); const result = useQuery({ queryKey: [...grammarAdminKeys, 'topic', id, trash], queryFn: () => grammarAdminService.topic(id!, trash), enabled: Boolean(id) }); const mutations = useGrammarMutations()
  useEffect(() => { if (!dirty && (result.data || !id)) form.setFieldsValue(grammarTopicPayload(result.data)) }, [result.data, dirty, form, id])
  const { close, holder } = usePracticeEditorExit({ dirty, busy: saving, onClose })
  const save = async (status?: string) => { if (saving || (id && !result.data)) return; try { await form.validateFields() } catch { return } setSaving(true); setError(''); try { const values = form.getFieldsValue(true); await mutations.saveTopic.mutateAsync({ id, payload: grammarTopicPayload({ ...result.data, ...values, _id: id || '', revision: form.getFieldValue('expected_revision') ?? result.data?.revision ?? 0, status: status || values.status }) }); setDirty(false); toast.success(p("Đã lưu chủ điểm")); onClose() } catch (cause) { applyPracticeFormError(form, cause); setError(ipaError(cause)) } finally { setSaving(false) } }
  const disabled = !editing || trash || saving || Boolean(id && !result.data)
  const excluded = id ? grammarDescendants(tree.data || [], id) : []
  return <PracticeEditorPage title={p("{{p0}} chủ điểm ngữ pháp", { p0: id ? editing ? p("Sửa") : p("Xem") : p("Thêm") })} icon={BookOpen} dirty={dirty} busy={saving} onBack={close} actions={<>
    {!editing && !trash && canWrite && <Button type="primary" onClick={() => setEditing(true)}>{p("Chỉnh sửa")}</Button>}{editing && <><Button disabled={disabled} onClick={() => { void save('INACTIVE') }}>{p("Lưu ngừng sử dụng")}</Button><Button aria-label={p("Lưu thay đổi")} aria-busy={saving} disabled={disabled} loading={saving} onClick={() => { void save() }}>{p("Lưu thay đổi")}</Button><Button type="primary" disabled={disabled} onClick={() => { void save('ACTIVE') }}>{p("Lưu & kích hoạt")}</Button></>}
  </>}>
    {holder}{error && <Alert type="error" showIcon title={error} style={{ marginBottom: 16 }} />}{id && result.isPending ? <Spin /> : result.error ? <Alert type="error" title={result.error.message} action={<Button onClick={() => result.refetch()}>{p("Thử lại")}</Button>} /> : <Form form={form} layout="vertical" disabled={disabled} onValuesChange={() => setDirty(true)}>
      <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2"><Form.Item name="code" label={p("Mã chủ điểm")} rules={[{ required: true, pattern: /^[A-Z][A-Z0-9_]{0,99}$/, message: p("Dùng chữ in hoa, số và dấu gạch dưới") }]}><Input /></Form.Item><Form.Item name="category" label={p("Nhóm ngữ pháp")}><CustomSelect options={grammarCategories.map(value => ({ value, label: p(grammarCategoryLabels[value] || value) }))} /></Form.Item><Form.Item name="name_en" label={p("Tên tiếng Anh")} rules={[{ required: true, whitespace: true }]}><Input /></Form.Item><Form.Item name="name_vi" label={p("Tên tiếng Việt")}><Input /></Form.Item><Form.Item name="parent_id" label={p("Chủ điểm cha")}><TreeSelect allowClear showSearch treeDataSimpleMode treeNodeFilterProp="title" treeData={(tree.data || []).filter(row => !excluded.includes(row._id)).map(row => ({ id: row._id, value: row._id, pId: row.parent_id, title: localizedPracticeName(row) }))} /></Form.Item><Form.Item name="cefr_level" label="CEFR"><CustomSelect options={ipaLevels.map(value => ({ value }))} /></Form.Item><Form.Item name="status" label={p("Trạng thái")}><CustomSelect options={[{ value: 'ACTIVE', label: p("Đang sử dụng") }, { value: 'INACTIVE', label: p("Ngừng sử dụng") }]} /></Form.Item></div>
      {result.data?.path_string && <p className="mb-4 text-sm text-slate-500">{p("Đường dẫn:")} {result.data.path_string}</p>}
      <Form.Item name="description" label={p("Lý thuyết (Anh)")}><Input.TextArea rows={5} /></Form.Item><Form.Item name="description_vi" label={p("Lý thuyết (Việt)")}><Input.TextArea rows={5} /></Form.Item><Form.Item name="structure_pattern" label={p("Cấu trúc ngữ pháp")}><Input.TextArea rows={3} /></Form.Item>
      <Form.List name="example_sentences">{(fields, { add, remove, move }) => <div className="space-y-3">{fields.map(field => <Card key={field.key} size="small" title={p("Ví dụ {{p0}}", { p0: field.name + 1 })} extra={<Space><Button size="small" disabled={disabled || field.name === 0} onClick={() => move(field.name, field.name - 1)}>{p("Lên")}</Button><Button size="small" disabled={disabled || field.name === fields.length - 1} onClick={() => move(field.name, field.name + 1)}>{p("Xuống")}</Button><Button size="small" danger disabled={disabled} onClick={() => remove(field.name)}>{p("Xóa ví dụ")}</Button></Space>}><Form.Item name={[field.name, 'en']} label={p("Ví dụ (Anh)")}><Input.TextArea rows={2} /></Form.Item><Form.Item name={[field.name, 'vi']} label={p("Ví dụ (Việt)")}><Input.TextArea rows={2} /></Form.Item><Form.Item name={[field.name, 'is_correct']} label={p("Ví dụ đúng")} valuePropName="checked"><Switch /></Form.Item></Card>)}<Button disabled={disabled} onClick={() => add({ en: '', vi: '', is_correct: true })}>{p("Thêm ví dụ")}</Button></div>}</Form.List>
      <Form.List name="common_mistakes">{(fields, { add, remove }) => <div className="mt-4 space-y-3">{fields.map(field => <Card key={field.key} size="small" title={p("Lỗi thường gặp {{p0}}", { p0: field.name + 1 })} extra={<Button size="small" danger disabled={disabled} onClick={() => remove(field.name)}>{p("Xóa lỗi")}</Button>}><Form.Item name={[field.name, 'wrong']} label={p("Câu sai")}><Input /></Form.Item><Form.Item name={[field.name, 'correct']} label={p("Câu sửa đúng")}><Input /></Form.Item><Form.Item name={[field.name, 'explanation']} label={p("Giải thích lỗi")}><Input.TextArea rows={3} /></Form.Item></Card>)}<Button disabled={disabled} onClick={() => add({ wrong: '', correct: '', explanation: '' })}>{p("Thêm lỗi thường gặp")}</Button></div>}</Form.List>
    </Form>}
  </PracticeEditorPage>
}

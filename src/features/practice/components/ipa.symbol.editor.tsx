// Trang chỉnh sửa ký hiệu âm IPA (IpaSymbolEditor).

import { useCallback, useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { AudioLines } from 'lucide-react'
import { PracticeEditorPage } from '@/features/practice/components/practice.editor.page'
import { usePracticeEditorExit } from '@/features/practice/hooks/use.practice.editor.exit'
import { Alert, Button, Divider, Form, Input, Spin } from 'antd'
import { api } from '@/services/api.client'
import { toast } from '@/store/toast.store'
import { CustomSelect } from '@/components/custom.select'
import { usePracticeText } from '@/features/practice/hooks/use.practice.text'
import { applyPracticeFormError } from '@/features/practice/helpers/practice-form-error.helper'
import { ipaAdminService } from '@/features/practice/services/ipa-admin.service'
import { ipaAdminKeys, useIpaMutations } from '@/features/practice/hooks/use.ipa.admin'
import { ipaAudioFields, ipaLevels, type SaveIpaSymbol } from '@/features/practice/types/ipa-admin.types'
import { ipaError, mediaKeyRule, symbolPayload } from '@/features/practice/helpers/ipa-admin.helper'
import { IpaAudioField } from '@/features/practice/components/ipa.audio.field'
import { usePermission } from '@/features/rbac/hooks/use.permission'

export function IpaSymbolEditor({ id, readOnly, onClose }: { id: string; readOnly: boolean; onClose: () => void }) {
  const p = usePracticeText()
  const { can } = usePermission()
  const canEdit = can('PUT', '/vocabulary/admin/ipa-symbols/:id')
  const [form] = Form.useForm<SaveIpaSymbol>()

  const [editing, setEditing] = useState(!readOnly && canEdit)
  const [dirty, setDirty] = useState(false)
  const [busy, setBusy] = useState(0)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [unconfirmed, setUnconfirmed] = useState<string[] | null>(null)
  const { data, isPending, error: loadError, refetch } = useQuery({ queryKey: [...ipaAdminKeys.all, 'symbol', id], queryFn: () => ipaAdminService.symbol(id) })
  const { data: related } = useQuery({ queryKey: [...ipaAdminKeys.all, 'symbol-options'], queryFn: () => ipaAdminService.symbols({ page: 1, limit: 100 }) })
  const { updateSymbol } = useIpaMutations()
  const onBusy = useCallback((delta: number) => setBusy(count => Math.max(0, count + delta)), [])
  useEffect(() => { if (data && !dirty) form.setFieldsValue(symbolPayload(data)) }, [data, form, dirty])
  const { close, holder } = usePracticeEditorExit({ dirty, busy: busy > 0 || saving, unconfirmed: Boolean(unconfirmed), onClose })
  const confirm = async (keys: string[]) => {
    if (keys.length) await api.post('/media/confirm', { file_urls: keys, content_id: id })
    setDirty(false); setUnconfirmed(null); toast.success(p("Đã lưu ký hiệu IPA")); onClose()
  }
  const save = async (values: SaveIpaSymbol) => {
    if (!data || busy || saving || unconfirmed) return
    setSaving(true)
    setError('')
    try {
      await updateSymbol.mutateAsync({ id, payload: { ...values, expected_revision: form.getFieldValue('expected_revision') } })
    } catch (cause) { applyPracticeFormError(form, cause); setError(ipaError(cause)); setSaving(false); return }
    const keys = ipaAudioFields.map(field => values[field]).filter((key): key is string => Boolean(key))
    try { await confirm(keys) } catch { setUnconfirmed(keys) } finally { setSaving(false) }
  }
  return <PracticeEditorPage title={p("{{p0}} ký hiệu /{{p1}}/", { p0: editing ? p("Chỉnh sửa") : p("Chi tiết"), p1: data?.symbol || "…" })} icon={AudioLines} dirty={dirty} busy={busy > 0 || saving} onBack={close} actions={<>
    {!editing ? (canEdit ? <Button type="primary" onClick={() => setEditing(true)}>{p("Chỉnh sửa")}</Button> : null) : <Button aria-label={p('Lưu thay đổi')} aria-busy={saving} type="primary" loading={saving} disabled={busy > 0 || saving || !data || Boolean(unconfirmed)} onClick={() => form.submit()}>{p("Lưu thay đổi")}</Button>}
  </>}>
    {holder}
    {isPending ? <Spin /> : loadError ? <Alert type="error" title={loadError.message} action={<Button onClick={() => refetch()}>{p("Thử lại")}</Button>} /> : <>
      <Alert type="info" showIcon title={p("Ký hiệu /{{p0}}/ cố định, không thể thay đổi hoặc xóa.", { p0: data?.symbol })} style={{ marginBottom: 16 }} />
      {error && <Alert type="error" showIcon title={error} style={{ marginBottom: 16 }} />}
      {unconfirmed && <Alert type="warning" title={p("Đã lưu dữ liệu, nhưng audio chưa được xác nhận lưu trữ. Hãy thử lại.")} action={<Button onClick={() => { void confirm(unconfirmed).catch(() => toast.error(p("Chưa xác nhận được audio"))) }}>{p("Thử lại")}</Button>} style={{ marginBottom: 16 }} />}
      <Form form={form} layout="vertical" disabled={!editing || saving || busy > 0 || Boolean(unconfirmed)} onValuesChange={() => setDirty(true)} onFinish={save}>
        <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
          <Form.Item name="symbol_type" label={p("Loại âm")} rules={[{ required: true }]}><CustomSelect options={['VOWEL', 'CONSONANT', 'DIPHTHONG'].map(value => ({ value, label: { VOWEL: p("Nguyên âm"), CONSONANT: p("Phụ âm"), DIPHTHONG: p("Nguyên âm đôi") }[value] }))} /></Form.Item>
          <Form.Item name="status" label={p("Trạng thái")} rules={[{ required: true }]}><CustomSelect options={[{ value: 'ACTIVE', label: p("Hoạt động") }, { value: 'INACTIVE', label: p("Tạm ẩn") }]} /></Form.Item>
          <Form.Item name="example_word" label={p("Từ ví dụ")} rules={[{ required: true, whitespace: true }]}><Input /></Form.Item>
          <Form.Item name="example_word_ipa" label={p("Phiên âm từ ví dụ")} rules={[{ required: true, whitespace: true }]}><Input /></Form.Item>
          <Form.Item name="description_en" label={p("Mô tả tiếng Anh")}><Input.TextArea rows={3} /></Form.Item>
          <Form.Item name="description_vi" label={p("Mô tả tiếng Việt")}><Input.TextArea rows={3} /></Form.Item>
          <Form.Item name="cefr_min_level" label="CEFR" rules={[{ required: true }]}><CustomSelect options={ipaLevels.map(value => ({ value }))} /></Form.Item>
          <Form.Item name="related_symbols" label={p("Âm liên quan")}><CustomSelect mode="multiple" showSearch options={related?.items.filter(item => item.id !== id).map(item => ({ value: item.symbol, label: `/${item.symbol}/` }))} /></Form.Item>
        </div>
        <Divider>{p("Audio âm IPA")}</Divider>
        {ipaAudioFields.slice(0, 3).map((field, index) => <Form.Item key={field} name={field} label={[p("Audio chung"), p("Giọng Mỹ (US)"), p("Giọng Anh (UK)")][index]} rules={[mediaKeyRule]}><IpaAudioField disabled={!editing || saving || busy > 0 || Boolean(unconfirmed)} onBusy={onBusy} /></Form.Item>)}
        <Divider>{p("Audio từ ví dụ")}</Divider>
        {ipaAudioFields.slice(3).map((field, index) => <Form.Item key={field} name={field} label={[p("Audio ví dụ chung"), p("Ví dụ giọng Mỹ (US)"), p("Ví dụ giọng Anh (UK)")][index]} rules={[mediaKeyRule]}><IpaAudioField disabled={!editing || saving || busy > 0 || Boolean(unconfirmed)} onBusy={onBusy} /></Form.Item>)}
      </Form>
      <p className="text-xs text-slate-500">{p("· Phiên bản:")} {data?.revision || 0}</p>
    </>}
  </PracticeEditorPage>
}

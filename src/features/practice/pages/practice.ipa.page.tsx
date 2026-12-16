// Trang quản lý phát âm ngữ âm (IPA) dành cho quản trị viên.

import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { usePracticeEditorNavigation } from '@/features/practice/hooks/use.practice.editor.navigation'
import { ForbiddenPage } from '@/features/system/pages/status.result.page'
import { useTranslation } from 'react-i18next'
import { Button, Segmented, Space, Tag } from 'antd'
import { AdminTabs } from '@/components/admin.tabs'
import { TableStatusSwitch } from '@/components/table.status.switch'
import { Plus, RotateCcw } from 'lucide-react'
import dayjs from 'dayjs'
import { toast } from '@/store/toast.store'
import { CustomSelect } from '@/components/custom.select'
import { DataTable, type IpaColumn } from '@/components/data.table'
import { IpaAudioPreview } from '@/features/practice/components/ipa.audio.field'
import { IpaRowActions } from '@/features/practice/components/ipa.row.actions'
import { IpaSymbolEditor } from '@/features/practice/components/ipa.symbol.editor'
import { IpaExerciseEditor } from '@/features/practice/components/ipa.exercise.editor'
import { useIpaTableState } from '@/features/practice/hooks/use.ipa.table-state'
import { useIpaExercises, useIpaMutations, useIpaSymbols } from '@/features/practice/hooks/use.ipa.admin'
import { usePracticeContexts } from '@/features/practice/hooks/use.practice.contexts'
import { ipaAdminService } from '@/features/practice/services/ipa-admin.service'
import { exercisePayload, ipaError, symbolPayload } from '@/features/practice/helpers/ipa-admin.helper'
import { ipaAudioFields, ipaLevels, ipaTypes, ipaTypeLabels, type IpaExerciseRecord, type IpaSymbolRecord } from '@/features/practice/types/ipa-admin.types'
import { usePermission } from '@/features/rbac/hooks/use.permission'
import { tUi, useUiLanguage } from '@/i18n/ui.text'

const ipaEnTypes: Record<string, string> = {
  MINIMAL_PAIR_LISTEN: 'Minimal Pairs (Listen)',
  PHONEME_LISTEN: 'Phoneme Identification',
  WORD_TRANSCRIPTION: 'Transcription Listening'
}

const levels = ipaLevels.map(value => ({ value, label: value }))
const date = (value?: string) => value ? <div className="font-mono text-xs leading-tight text-slate-600 dark:text-slate-400"><div className="whitespace-nowrap font-medium">{dayjs(value).format('DD/MM/YYYY')}</div><div className="text-[10px] text-slate-400 dark:text-slate-500 whitespace-nowrap">{dayjs(value).format('HH:mm')}</div></div> : '—'

function SymbolsTable() {
  useUiLanguage()
  const { i18n } = useTranslation()
  const isVi = i18n.language === 'vi'
  const { can } = usePermission()
  const canUpdateSymbol = can('PUT', '/vocabulary/admin/ipa-symbols/:id')

  const types = [
    { value: 'VOWEL', label: isVi ? 'Nguyên âm' : 'Vowel' },
    { value: 'CONSONANT', label: isVi ? 'Phụ âm' : 'Consonant' },
    { value: 'DIPHTHONG', label: isVi ? 'Nguyên âm đôi' : 'Diphthong' }
  ]
  const symbolStatuses = [
    { value: 'ACTIVE', label: isVi ? 'Hoạt động' : 'Active' },
    { value: 'INACTIVE', label: isVi ? 'Tạm ẩn' : 'Inactive' }
  ]
  const audio = (key?: string) => key ? <IpaAudioPreview value={key} /> : <span className="text-slate-400">{isVi ? 'Chưa có' : 'None'}</span>

  const state = useIpaTableState()
  const result = useIpaSymbols(state.query)
  const { openEditor } = usePracticeEditorNavigation('ipa')
  const { updateSymbol } = useIpaMutations()
  const [working, setWorking] = useState<string | null>(null)

  useEffect(() => {
    if (!result.isPlaceholderData && result.data && state.query.page > Math.max(1, result.data.pagination.totalPages)) {
      state.change({ page: String(Math.max(1, result.data.pagination.totalPages)) })
    }
  }, [result.data, result.isPlaceholderData, state])

  const toggle = async (record: IpaSymbolRecord, active: boolean) => {
    setWorking(record.id)
    try {
      const detail = await ipaAdminService.symbol(record.id)
      await updateSymbol.mutateAsync({ id: record.id, payload: { ...symbolPayload(detail), status: active ? 'ACTIVE' : 'INACTIVE' } })
      toast.success(isVi ? 'Đã cập nhật trạng thái IPA' : 'IPA symbol status updated')
    } catch (error) {
      toast.error(ipaError(error))
    } finally {
      setWorking(null)
    }
  }

  const audioLabelsVi = ['Audio âm', 'Audio âm US', 'Audio âm UK', 'Audio ví dụ', 'Audio ví dụ US', 'Audio ví dụ UK']
  const audioLabelsEn = ['Phoneme Audio', 'Phoneme US Audio', 'Phoneme UK Audio', 'Example Audio', 'Example US Audio', 'Example UK Audio']

  const columns: IpaColumn<IpaSymbolRecord>[] = [
    { key: 'symbol', label: isVi ? 'Ký hiệu IPA' : 'IPA Symbol', width: 110, filterKind: 'text', render: value => <strong className="font-mono text-base text-indigo-600 dark:text-indigo-400">/{value}/</strong> },
    { key: 'symbol_type', label: isVi ? 'Loại âm' : 'Type', width: 110, filterKind: 'enum', filterOptions: types, render: value => types.find(type => type.value === value)?.label || value },
    { key: 'description_vi', label: isVi ? 'Mô tả tiếng Việt' : 'Vietnamese Description', width: 200, ellipsis: true, filterKind: 'text', initiallyHidden: true },
    { key: 'description_en', label: isVi ? 'Mô tả tiếng Anh' : 'English Description', width: 200, ellipsis: true, filterKind: 'text', initiallyHidden: true },
    { key: 'example_word', label: isVi ? 'Từ ví dụ' : 'Example Word', width: 125, filterKind: 'text' },
    { key: 'example_word_ipa', label: isVi ? 'Phiên âm ví dụ' : 'Example IPA', width: 125, filterKind: 'text' },
    { key: 'related_symbols', label: isVi ? 'Âm liên quan' : 'Related Symbols', width: 120, filterKind: 'text', initiallyHidden: true, render: values => ((values || []) as string[]).map(value => `/${value}/`).join(', ') },
    { key: 'cefr_min_level', label: 'CEFR', width: 90, filterKind: 'enum', filterOptions: levels },
    ...ipaAudioFields.map((field, index): IpaColumn<IpaSymbolRecord> => ({ key: field, label: isVi ? audioLabelsVi[index] : audioLabelsEn[index], width: 155, filterKind: 'media', render: value => audio(value), initiallyHidden: index !== 0 })),
    { key: 'status', label: isVi ? 'Trạng thái' : 'Status', width: 110, align: 'center', filterKind: 'enum', filterOptions: symbolStatuses, render: (_, record) => <TableStatusSwitch checked={record.status === 'ACTIVE'} loading={working === record.id} disabled={Boolean(working) || !canUpdateSymbol} checkedChildren={tUi('Bật')} unCheckedChildren={tUi('Ẩn')} ariaLabel={tUi('Trạng thái âm /{{v0}}/', { v0: record.symbol })} onChange={active => { if (canUpdateSymbol) void toggle(record, active) }} /> },
    { key: 'created_at', label: isVi ? 'Ngày tạo' : 'Created At', width: 105, filterKind: 'date', render: date, initiallyHidden: true },
    { key: 'updated_at', label: isVi ? 'Cập nhật' : 'Updated At', width: 105, filterKind: 'date', render: date, initiallyHidden: true },
    { key: 'actions', label: isVi ? 'Thao tác' : 'Actions', width: 95, render: (_, record) => <IpaRowActions onView={() => openEditor('symbols', { id: record.id, readOnly: true })} onEdit={canUpdateSymbol ? () => openEditor('symbols', { id: record.id, readOnly: false }) : undefined} isVi={isVi} /> },
  ]

  return <>
    <div className="mb-3 flex items-center justify-between">
      <p className="text-sm text-slate-500">{isVi ? 'Danh mục âm cố định · chỉ xem và chỉnh sửa' : 'Fixed phoneme inventory · view and edit only'}</p>
      <Button icon={<RotateCcw size={14} />} loading={result.isFetching} onClick={() => result.refetch()}>{isVi ? 'Làm mới' : 'Refresh'}</Button>
    </div>
    <DataTable columns={columns} items={result.data?.items || []} total={result.data?.pagination.total || 0} loading={result.isFetching} error={result.error} retry={result.refetch} state={state} extraFilters={<>
      <CustomSelect mode="multiple" aria-label={isVi ? "Lọc loại âm" : "Filter type"} placeholder={isVi ? "Loại âm" : "Type"} className="w-40" allowClear options={types} value={state.filters.symbol_type || []} onChange={values => state.setFilter('symbol_type', values)} />
      <CustomSelect mode="multiple" aria-label={tUi('Lọc CEFR')} placeholder="CEFR" className="w-28" allowClear options={levels} value={state.filters.cefr_min_level || []} onChange={values => state.setFilter('cefr_min_level', values)} />
      <CustomSelect mode="multiple" aria-label={isVi ? "Lọc trạng thái" : "Filter status"} placeholder={isVi ? "Trạng thái" : "Status"} className="w-36" allowClear options={symbolStatuses} value={state.filters.status || []} onChange={values => state.setFilter('status', values)} />
    </>} />
  </>
}

function ExercisesTable() {
  useUiLanguage()
  const { i18n } = useTranslation()
  const isVi = i18n.language === 'vi'
  const { can } = usePermission()
  const canCreate = can('POST', '/practice/admin/ipa-exercises')
  const canUpdate = can('PUT', '/practice/admin/ipa-exercises/:id')
  const canDelete = can('DELETE', '/practice/admin/ipa-exercises/:id')
  const canRestore = can('POST', '/practice/admin/ipa-exercises/:id/restore')

  const exerciseStatuses = [
    { value: 'DRAFT', label: isVi ? 'Nháp' : 'Draft' },
    { value: 'PUBLISHED', label: isVi ? 'Đã xuất bản' : 'Published' },
    { value: 'ARCHIVED', label: isVi ? 'Lưu trữ' : 'Archived' }
  ]
  const difficulties = [
    { value: 'EASY', label: isVi ? 'Dễ' : 'Easy' },
    { value: 'MEDIUM', label: isVi ? 'Vừa' : 'Medium' },
    { value: 'HARD', label: isVi ? 'Khó' : 'Hard' }
  ]

  const state = useIpaTableState()
  const result = useIpaExercises(state.query)
  const { contexts } = usePracticeContexts()
  const contextOptions = contexts.map(item => ({
    value: item._id,
    label: isVi ? (item.name_vi || (item as typeof item & { name_en?: string }).name_en || item.name || item.code) : ((item as typeof item & { name_en?: string }).name_en || item.name_vi || item.name || item.code)
  }))
  const { openEditor } = usePracticeEditorNavigation('ipa')
  const { saveExercise, deleteExercise, restoreExercise } = useIpaMutations()
  const [working, setWorking] = useState<string | null>(null)
  const trash = state.query.trash === 'true'

  const totalPages = result.data?.pagination?.totalPages
  const currentPage = state.query.page
  const { change } = state

  useEffect(() => {
    if (!result.isPlaceholderData && totalPages !== undefined && currentPage > Math.max(1, totalPages)) {
      change({ page: String(Math.max(1, totalPages)) })
    }
  }, [result.isPlaceholderData, totalPages, currentPage, change])

  const toggle = async (record: IpaExerciseRecord, published: boolean) => {
    setWorking(record._id)
    try {
      const detail = await ipaAdminService.exercise(record._id)
      await saveExercise.mutateAsync({ id: record._id, payload: { ...exercisePayload(detail), status: published ? 'PUBLISHED' : 'DRAFT' } })
      toast.success(isVi ? 'Đã cập nhật trạng thái bài tập' : 'Exercise status updated')
    } catch (error) {
      toast.error(ipaError(error))
    } finally {
      setWorking(null)
    }
  }

  const removeOrRestore = async (record: IpaExerciseRecord) => {
    setWorking(record._id)
    try {
      if (trash) {
        await restoreExercise.mutateAsync({ id: record._id, revision: record.revision })
        toast.success(isVi ? 'Đã khôi phục bài tập về nháp' : 'Restored exercise to draft')
      } else {
        await deleteExercise.mutateAsync({ id: record._id, revision: record.revision })
        toast.success(isVi ? 'Đã chuyển bài tập vào thùng rác' : 'Moved exercise to trash')
      }
    } catch (error) {
      toast.error(ipaError(error))
    } finally {
      setWorking(null)
    }
  }

  const columns: IpaColumn<IpaExerciseRecord>[] = [
    { key: 'title', label: isVi ? 'Tiêu đề' : 'Title', width: 160, filterKind: 'text', render: (_, record) => <Button type="link" style={{ padding: 0, textAlign: 'left', whiteSpace: 'normal', height: 'auto', lineHeight: '1.3' }} onClick={() => openEditor('exercises', { id: record._id, readOnly: true })}><span className="font-semibold text-xs text-indigo-600 dark:text-indigo-400 hover:underline">{record.title}</span></Button> },
    { key: 'exercise_type', label: isVi ? 'Dạng bài' : 'Exercise Type', width: 140, filterKind: 'enum', filterOptions: ipaTypes.map(type => ({ value: type, label: isVi ? ipaTypeLabels[type] : (ipaEnTypes[type] || type) })), render: value => (isVi ? ipaTypeLabels[value as typeof ipaTypes[number]] || value : (ipaEnTypes[value as string] || value)) },
    { key: 'target_phoneme', label: isVi ? 'Âm mục tiêu' : 'Target Phoneme', width: 90, filterKind: 'text', render: value => <Tag color="indigo">/{value}/</Tag> },
    { key: 'context_id', label: isVi ? 'Chủ đề' : 'Context', width: 120, filterOptions: contextOptions, filterKind: 'enum', render: value => contextOptions.find(item => item.value === value)?.label || (isVi ? 'Chưa gán' : 'None') },
    { key: 'cefr_level', label: 'CEFR', width: 55, filterKind: 'enum', filterOptions: levels },
    { key: 'difficulty_level', label: isVi ? 'Độ khó' : 'Difficulty', width: 65, filterKind: 'enum', filterOptions: difficulties, render: value => difficulties.find(item => item.value === value)?.label || value },
    { key: 'status', label: isVi ? 'Trạng thái' : 'Status', width: 100, align: 'center', filterKind: 'enum', filterOptions: exerciseStatuses, render: (_, record) => trash ? <Tag>{isVi ? 'Đã xóa' : 'Deleted'}</Tag> : <TableStatusSwitch checked={record.status === 'PUBLISHED'} loading={working === record._id} disabled={Boolean(working) || !canUpdate} checkedChildren={tUi('Bật')} unCheckedChildren={tUi('Ẩn')} ariaLabel={tUi('Xuất bản bài tập {{v0}}', { v0: record.title })} onChange={checked => { if (canUpdate) void toggle(record, checked) }} /> },
    { key: 'created_at', label: isVi ? 'Ngày tạo' : 'Created At', width: 105, filterKind: 'date', render: date, initiallyHidden: true },
    { key: 'updated_at', label: isVi ? 'Cập nhật' : 'Updated At', width: 105, filterKind: 'date', render: date, initiallyHidden: true },
    { key: 'actions', label: isVi ? 'Thao tác' : 'Actions', width: 85, render: (_, record) => <IpaRowActions onView={() => openEditor('exercises', { id: record._id, readOnly: true })} onEdit={!trash && canUpdate ? () => openEditor('exercises', { id: record._id, readOnly: false }) : undefined} onDeleteOrRestore={(trash ? canRestore : canDelete) ? () => removeOrRestore(record) : undefined} trash={trash} loading={working === record._id} disabled={Boolean(working)} isVi={isVi} deleteTitle={trash ? (isVi ? 'Khôi phục bài tập về nháp?' : 'Restore exercise to draft?') : (isVi ? 'Chuyển bài tập vào thùng rác?' : 'Move exercise to trash?')} /> },
  ]

  return <>
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <Segmented value={String(trash)} options={[{ value: 'false', label: isVi ? 'Bài tập' : 'Exercises' }, { value: 'true', label: isVi ? 'Thùng rác' : 'Trash' }]} onChange={value => state.change({ trash: value, page: '1' })} />
      <Space>
        <Button icon={<RotateCcw size={14} />} loading={result.isFetching} onClick={() => result.refetch()}>{isVi ? 'Làm mới' : 'Refresh'}</Button>
        {!trash && canCreate && <Button type="primary" icon={<Plus size={15} />} onClick={() => openEditor('exercises', { id: null, readOnly: false })}>{isVi ? 'Thêm bài tập' : 'Add Exercise'}</Button>}
      </Space>
    </div>
    <DataTable columns={columns} items={result.data?.items || []} total={result.data?.pagination.total || 0} loading={result.isFetching} error={result.error} retry={result.refetch} state={state} searchLabel={isVi ? "Tìm kiếm bài tập" : "Search exercises"} searchPlaceholder={isVi ? "Tìm tiêu đề, từ, âm, mô tả..." : "Search title, word, phoneme, description..."} extraFilters={<>
      <CustomSelect mode="multiple" aria-label={isVi ? "Lọc CEFR" : "Filter CEFR"} placeholder="CEFR" className="w-28" allowClear options={levels} value={state.filters.cefr_level || []} onChange={values => state.setFilter('cefr_level', values)} />
      <CustomSelect mode="multiple" aria-label={isVi ? "Lọc độ khó" : "Filter difficulty"} placeholder={isVi ? "Độ khó" : "Difficulty"} className="w-32" allowClear options={difficulties} value={state.filters.difficulty_level || []} onChange={values => state.setFilter('difficulty_level', values)} />
      <CustomSelect mode="multiple" aria-label={isVi ? "Lọc trạng thái" : "Filter status"} placeholder={isVi ? "Trạng thái" : "Status"} className="w-40" allowClear options={exerciseStatuses} value={state.filters.status || []} onChange={values => state.setFilter('status', values)} />
    </>} />
  </>
}

export function PracticeIpaPage() {
  const { route, backToList } = usePracticeEditorNavigation('ipa')
  const [params] = useSearchParams()
  const state = useIpaTableState()
  const { i18n } = useTranslation()
  const isVi = i18n.language === 'vi'
  const { can } = usePermission()
  const canViewSymbols =
    can('GET', '/vocabulary/admin/ipa-symbols') ||
    can('PUT', '/vocabulary/admin/ipa-symbols/:id')
  const canViewExercises = can('GET', '/practice/admin/ipa-exercises')

  const requestedTab = params.get('tab') === 'exercises' ? 'exercises' : 'symbols'
  const tab =
    requestedTab === 'exercises' && canViewExercises
      ? 'exercises'
      : canViewSymbols
        ? 'symbols'
        : 'exercises'
  if (route) {
    if (route.section === 'symbols') {
      if (!canViewSymbols || !route.id) return <ForbiddenPage />
      return <IpaSymbolEditor key={route.id} id={route.id} readOnly={route.readOnly} onClose={backToList} />
    }
    if (!canViewExercises) return <ForbiddenPage />
    const filteredType = state.filters.exercise_type?.length === 1 ? state.filters.exercise_type[0] : ''
    const initialType = ipaTypes.includes(filteredType as typeof ipaTypes[number]) ? filteredType as typeof ipaTypes[number] : 'MINIMAL_PAIR_LISTEN'
    return <IpaExerciseEditor key={route.id || 'new'} id={route.id} type={initialType} readOnly={route.readOnly} trash={params.get('trash') === 'true'} onClose={backToList} />
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">{isVi ? 'Ngữ âm & IPA' : 'Phonetics & IPA'}</h1>
        <p className="mt-1 text-sm text-slate-500">{isVi ? 'Quản lý bảng âm cố định và bài tập nhận diện âm, cặp âm, phiên âm.' : 'Manage standard IPA chart, minimal pairs, phoneme recognition and transcription.'}</p>
      </div>
      <AdminTabs
        activeKey={tab}
        onChange={state.switchTab}
        items={[
          ...(canViewSymbols
            ? [{ key: 'symbols', label: isVi ? 'Bảng âm IPA' : 'IPA Symbols', children: tab === 'symbols' ? <SymbolsTable /> : null }]
            : []),
          ...(canViewExercises
            ? [{ key: 'exercises', label: isVi ? 'Bài tập IPA' : 'IPA Exercises', children: tab === 'exercises' ? <ExercisesTable /> : null }]
            : []),
        ]}
      />
    </div>
  )
}

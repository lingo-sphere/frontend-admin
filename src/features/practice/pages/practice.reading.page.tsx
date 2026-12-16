// Trang quản lý bài luyện đọc (Reading) dành cho quản trị viên.

import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Button, Segmented, Space, Tag } from 'antd'
import { AdminTabs } from '@/components/admin.tabs'
import { TableStatusSwitch } from '@/components/table.status.switch'
import { Plus, RotateCcw } from 'lucide-react'
import dayjs from 'dayjs'
import { toast } from '@/store/toast.store'
import { CustomSelect } from '@/components/custom.select'
import { DataTable, type IpaColumn } from '@/components/data.table'
import { ReadingMediaPreview } from '@/features/practice/components/reading.media.field'
import { ReadingAdminEditor } from '@/features/practice/components/reading.admin.editor'
import { IpaRowActions } from '@/features/practice/components/ipa.row.actions'
import { useIpaTableState } from '@/features/practice/hooks/use.ipa.table-state'
import { useReadingAdmin, useReadingMutations } from '@/features/practice/hooks/use.reading.admin'
import { usePracticeContexts } from '@/features/practice/hooks/use.practice.contexts'
import { readingAdminService } from '@/features/practice/services/reading-admin.service'
import { readingPayload } from '@/features/practice/helpers/reading-admin.helper'
import { ipaError } from '@/features/practice/helpers/ipa-admin.helper'
import { ipaLevels } from '@/features/practice/types/ipa-admin.types'
import { readingLabels, readingTypes, type ReadingRecord, type ReadingType } from '@/features/practice/types/reading-admin.types'
import { usePermission } from '@/features/rbac/hooks/use.permission'
import { tUi, useUiLanguage } from '@/i18n/ui.text'

const readingEnLabels: Record<ReadingType, string> = {
  PART_6: 'Part 6 · Text Completion',
  PART_7: 'Part 7 · Reading Comprehension',
  REAL_WORLD_TASK: 'Real-world Tasks',
  INFO_MATCHING: 'Information Matching'
}

function ReadingTable({ type }: { type: ReadingType }) {
  useUiLanguage()
  const { i18n } = useTranslation()
  const isVi = i18n.language === 'vi'
  const { can } = usePermission()
  const canCreate = can('POST', '/practice/admin/reading')
  const canUpdate = can('PUT', '/practice/admin/reading/:id')
  const canDelete = can('DELETE', '/practice/admin/reading/:id')
  const canRestore = can('POST', '/practice/admin/reading/:id/restore')

  const statuses = [
    { value: 'DRAFT', label: isVi ? 'Nháp' : 'Draft' },
    { value: 'PUBLISHED', label: isVi ? 'Đã xuất bản' : 'Published' },
    { value: 'ARCHIVED', label: isVi ? 'Lưu trữ' : 'Archived' }
  ]
  const levels = ipaLevels.map(value => ({ value, label: value }))
  const difficulties = [
    { value: 'EASY', label: isVi ? 'Dễ' : 'Easy' },
    { value: 'MEDIUM', label: isVi ? 'Vừa' : 'Medium' },
    { value: 'HARD', label: isVi ? 'Khó' : 'Hard' }
  ]

  const state = useIpaTableState()
  const readingQuery = useMemo(() => ({
    ...state.query,
    filters: JSON.stringify({ ...state.filters, reading_type: [type] })
  }), [state.query, state.filters, type])
  const result = useReadingAdmin(readingQuery)
  const mutations = useReadingMutations()
  const { contexts, isLoading: loadingContexts } = usePracticeContexts()
  const contextOptions = contexts.map(context => ({
    value: context._id,
    label: isVi ? (context.name_vi || context.name || context.code) : (context.name || context.name_vi || context.code),
    pId: context.parent_id
  }))
  const contextSelectOptions = useMemo(() => {
    const l0 = contexts.filter(c => c.level === 0 || !c.parent_id)
    if (l0.length > 0) {
      return l0.map(parent => {
        const parentName = isVi ? (parent.name_vi || parent.name || parent.code) : (parent.name || parent.name_vi || parent.code)
        const children = contexts.filter(c => c.parent_id === parent._id)
        if (children.length === 0) {
          return {
            value: parent._id,
            label: parentName,
          }
        }
        return {
          label: parentName,
          options: [
            { value: parent._id, label: `${parentName} (${isVi ? 'Tất cả' : 'All'})` },
            ...children.map(child => ({
              value: child._id,
              label: isVi ? (child.name_vi || child.name || child.code) : (child.name || child.name_vi || child.code),
            }))
          ]
        }
      })
    }
    return contexts.map(c => ({
      value: c._id,
      label: isVi ? (c.name_vi || c.name || c.code) : (c.name || c.name_vi || c.code),
    }))
  }, [contexts, isVi])
  const navigate = useNavigate()
  const location = useLocation()
  const openEditor = ({ id, readOnly }: { id: string | null; readOnly: boolean }) => {
    const params = new URLSearchParams(location.search)
    params.set('tab', type)
    const target = id ? `${encodeURIComponent(id)}/${readOnly ? 'view' : 'edit'}` : 'create'
    navigate(`/practice/reading/${type}/${target}?${params}`)
  }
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

  const status = async (row: ReadingRecord, published: boolean) => {
    setWorking(row._id)
    try {
      const detail = await readingAdminService.detail(row._id)
      await mutations.save.mutateAsync({ id: row._id, payload: { ...readingPayload(type, detail), status: published ? 'PUBLISHED' : 'DRAFT' } })
      toast.success(isVi ? 'Đã cập nhật trạng thái Reading' : 'Reading exercise status updated')
    } catch (cause) {
      toast.error(ipaError(cause))
    } finally {
      setWorking(null)
    }
  }

  const removeOrRestore = async (row: ReadingRecord) => {
    setWorking(row._id)
    try {
      await (trash ? mutations.restore : mutations.remove).mutateAsync({ id: row._id, revision: row.revision })
      toast.success(trash ? (isVi ? 'Đã khôi phục về nháp' : 'Restored to draft') : (isVi ? 'Đã chuyển vào thùng rác' : 'Moved to trash'))
    } catch (cause) {
      toast.error(ipaError(cause))
    } finally {
      setWorking(null)
    }
  }

  const columns: IpaColumn<ReadingRecord>[] = [
    { key: 'title', label: isVi ? 'Tiêu đề' : 'Title', width: 200, filterKind: 'text', render: (_, row) => <Button type="link" style={{ padding: 0, textAlign: 'left', whiteSpace: 'normal', height: 'auto', lineHeight: '1.3' }} onClick={() => openEditor({ id: row._id, readOnly: true })}><span className="font-semibold text-xs text-indigo-600 dark:text-indigo-400 hover:underline">{row.title}</span></Button> },
    { key: 'title_vi', label: isVi ? 'Tiêu đề tiếng Việt' : 'Vietnamese Title', width: 180, filterKind: 'text', initiallyHidden: true },
    { key: 'context_id', label: isVi ? 'Chủ đề' : 'Context', width: 155, filterKind: 'tree', filterOptions: contextSelectOptions, render: value => contextOptions.find(context => context.value === value)?.label || (isVi ? 'Chưa gán' : 'None') },
    { key: 'media_id', label: 'Media', width: 95, filterKind: 'media', initiallyHidden: type !== 'PART_7', render: (value, row) => value ? <ReadingMediaPreview value={value} kind={row.media_type === 'VIDEO' ? 'VIDEO' : 'IMAGE'} /> : (isVi ? 'Chưa có' : 'None') },
    { key: 'word_count', label: isVi ? 'Số từ' : 'Words', width: 115, filterKind: 'number' },
    { key: 'question_count', label: isVi ? 'Số câu' : 'Questions', width: 115, filterKind: 'number' },
    { key: 'cefr_level', label: 'CEFR', width: 90, filterKind: 'enum', filterOptions: levels },
    { key: 'difficulty_level', label: isVi ? 'Độ khó' : 'Difficulty', width: 105, filterKind: 'enum', filterOptions: difficulties, render: value => difficulties.find(item => item.value === value)?.label || value },
    { key: 'status', label: isVi ? 'Trạng thái' : 'Status', width: 110, align: 'center', filterKind: 'enum', filterOptions: statuses, render: (_, row) => trash ? <Tag>{isVi ? 'Đã xóa' : 'Deleted'}</Tag> : <TableStatusSwitch checked={row.status === 'PUBLISHED'} disabled={Boolean(working) || !canUpdate} loading={working === row._id} checkedChildren={tUi('Bật')} unCheckedChildren={tUi('Ẩn')} ariaLabel={tUi('Xuất bản {{v0}}', { v0: row.title })} onChange={value => { if (canUpdate) void status(row, value) }} /> },
    { key: 'created_at', label: isVi ? 'Ngày tạo' : 'Created At', width: 115, filterKind: 'date', initiallyHidden: true, render: value => value ? <div className="font-mono text-xs leading-tight text-slate-600 dark:text-slate-400"><div className="whitespace-nowrap font-medium">{dayjs(value).format('DD/MM/YYYY')}</div><div className="text-[10px] text-slate-400 dark:text-slate-500 whitespace-nowrap">{dayjs(value).format('HH:mm')}</div></div> : '—' },
    { key: 'updated_at', label: isVi ? 'Cập nhật' : 'Updated At', width: 115, filterKind: 'date', render: value => value ? <div className="font-mono text-xs leading-tight text-slate-600 dark:text-slate-400"><div className="whitespace-nowrap font-medium">{dayjs(value).format('DD/MM/YYYY')}</div><div className="text-[10px] text-slate-400 dark:text-slate-500 whitespace-nowrap">{dayjs(value).format('HH:mm')}</div></div> : '—' },
    { key: 'actions', label: isVi ? 'Thao tác' : 'Actions', width: 95, render: (_, row) => <IpaRowActions onView={() => openEditor({ id: row._id, readOnly: true })} onEdit={!trash && canUpdate ? () => openEditor({ id: row._id, readOnly: false }) : undefined} onDeleteOrRestore={(trash ? canRestore : canDelete) ? () => removeOrRestore(row) : undefined} trash={trash} loading={working === row._id} disabled={Boolean(working)} isVi={isVi} /> },
  ]

  return <>
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <Segmented value={String(trash)} options={[{ value: 'false', label: isVi ? 'Bài đọc' : 'Exercises' }, { value: 'true', label: isVi ? 'Thùng rác' : 'Trash' }]} onChange={value => state.change({ trash: value, page: '1' })} />
      <Space>
        <Button icon={<RotateCcw size={14} />} loading={result.isFetching} onClick={() => result.refetch()}>{isVi ? 'Làm mới' : 'Refresh'}</Button>
        {!trash && canCreate && <Button type="primary" icon={<Plus size={15} />} onClick={() => openEditor({ id: null, readOnly: false })}>{isVi ? 'Thêm bài đọc' : 'Add Exercise'}</Button>}
      </Space>
    </div>
    <DataTable columns={columns} items={result.data?.items || []} total={result.data?.pagination.total || 0} loading={result.isFetching} error={result.error} retry={result.refetch} state={state} searchLabel={isVi ? 'Tìm kiếm bài đọc' : 'Search reading exercises'} searchPlaceholder={isVi ? 'Tìm tiêu đề, đề bài, văn bản, bối cảnh, đoạn thông tin...' : 'Search title, passage, context, question...'} extraFilters={<>
      <CustomSelect aria-label={isVi ? 'Lọc chủ đề' : 'Filter context'} mode="multiple" placeholder={isVi ? 'Chủ đề' : 'Context'} allowClear className="w-48" options={contextSelectOptions} loading={loadingContexts} value={state.filters.context_id || []} onChange={values => state.setFilter('context_id', values)} />
      <CustomSelect aria-label={tUi('Lọc CEFR')} mode="multiple" placeholder="CEFR" allowClear className="w-28" options={levels} value={state.filters.cefr_level || []} onChange={values => state.setFilter('cefr_level', values)} />
      <CustomSelect aria-label={isVi ? 'Lọc độ khó' : 'Filter difficulty'} mode="multiple" placeholder={isVi ? 'Độ khó' : 'Difficulty'} allowClear className="w-32" options={difficulties} value={state.filters.difficulty_level || []} onChange={values => state.setFilter('difficulty_level', values)} />
      <CustomSelect aria-label={isVi ? 'Lọc trạng thái' : 'Filter status'} mode="multiple" placeholder={isVi ? 'Trạng thái' : 'Status'} allowClear className="w-40" options={statuses} value={state.filters.status || []} onChange={values => state.setFilter('status', values)} />
    </>} />
  </>
}

export function PracticeReadingPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const state = useIpaTableState()
  const { i18n } = useTranslation()
  const isVi = i18n.language === 'vi'

  const type = readingTypes.includes(params.get('tab') as ReadingType) ? params.get('tab') as ReadingType : 'PART_7'
  const editorRoute = location.pathname.match(/^\/practice\/reading\/(PART_6|PART_7|REAL_WORLD_TASK|INFO_MATCHING)\/(create|([^/]+)\/(edit|view))\/?$/)
  if (editorRoute) {
    const editorType = editorRoute[1] as ReadingType
    const editorId = editorRoute[3] ? decodeURIComponent(editorRoute[3]) : null
    const listParams = new URLSearchParams(location.search)
    listParams.set('tab', editorType)
    return <ReadingAdminEditor
      key={`${editorType}:${editorId || 'new'}`}
      type={editorType}
      id={editorId}
      readOnly={editorRoute[4] === 'view'}
      trash={params.get('trash') === 'true'}
      onClose={() => navigate(`/practice/reading?${listParams}`)}
    />
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">{isVi ? 'Quản lý Luyện đọc' : 'Reading Management'}</h1>
        <p className="mt-1 text-sm text-slate-500">{isVi ? 'Quản lý bốn nhóm bài đọc, nội dung và câu hỏi trong cùng một màn hình.' : 'Manage Part 6, Part 7, real-world tasks and information matching.'}</p>
      </div>
      <AdminTabs
        activeKey={type}
        onChange={tab => state.change({ tab, page: '1', sort: undefined, order: undefined, filters: JSON.stringify(Object.fromEntries(Object.entries(state.filters).filter(([key]) => ['context_id', 'cefr_level', 'difficulty_level', 'status'].includes(key)))) })}
        items={readingTypes.map(value => ({
          key: value,
          label: isVi ? readingLabels[value] : readingEnLabels[value],
          children: value === type ? <ReadingTable key={value} type={value} /> : null,
        }))}
      />
    </div>
  )
}

// Bảng giám sát tin nhắn trực tiếp trong phòng chat cộng đồng với phân trang và bộ lọc dữ liệu.
import { useState, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Button, Tooltip, Image } from 'antd'
import {
  Pin,
  PinOff,
  CornerDownRight,
  Search,
  RotateCcw,
  AlertCircle,
  ShieldAlert,
} from 'lucide-react'
import type { AdminChatMessage } from '@/features/community/types/community.admin.types'
import { DataTable, type DataTableColumn } from '@/components/data.table'
import { CustomSelect } from '@/components/custom.select'
import { TableRowActions, renderTableDate } from '@/components/table.row.actions'
import { CommunityPinReplaceModal } from '@/features/community/components/community.pin.replace.modal'
import type { SanctionTargetUser } from '@/features/community/components/community.sanction.modal'
import { resolveMediaUrl, IMAGE_FALLBACK_PLACEHOLDER } from '@/lib/media.utils'
import { toast } from '@/store/toast.store'

interface CommunityMessagesTableProps {
  messages: AdminChatMessage[]
  isLoading: boolean
  onRefresh: () => void
  onDeleteMessage?: (messageId: string) => Promise<void>
  onTogglePin?: (messageId: string, isPinned: boolean) => Promise<void>
  canPin?: boolean
  canUnpin?: boolean
  onOpenSanctionModal?: (user: SanctionTargetUser) => void
}

export function CommunityMessagesTable({
  messages,
  isLoading,
  onRefresh,
  onDeleteMessage,
  onTogglePin,
  canPin,
  canUnpin,
  onOpenSanctionModal,
}: CommunityMessagesTableProps) {
  const allowPin = canPin ?? Boolean(onTogglePin)
  const allowUnpin = canUnpin ?? Boolean(onTogglePin)
  const { t, i18n } = useTranslation()
  const isVi = i18n.language === 'vi'

  const [filterText, setFilterText] = useState('')
  const [statusFilters, setStatusFilters] = useState<string[]>([])
  const [searchQuery, setSearchQuery] = useState<{ text: string; statuses: string[] }>({ text: '', statuses: [] })
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [sortKey, setSortKey] = useState<string | null>(null)
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc' | null>(null)

  const [pinningId, setPinningId] = useState<string | null>(null)
  const [replaceTargetMessage, setReplaceTargetMessage] = useState<AdminChatMessage | null>(null)

  const safeMessages = Array.isArray(messages) ? messages : []

  const pinnedMessages = useMemo(
    () => safeMessages.filter((m) => m.is_pinned && !m.is_deleted),
    [safeMessages]
  )
  const pinnedCount = pinnedMessages.length

  const handleSearch = (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    setSearchQuery({
      text: filterText.trim().toLowerCase(),
      statuses: statusFilters,
    })
    setCurrentPage(1)
  }

  const handleResetFilters = async () => {
    setFilterText('')
    setStatusFilters([])
    setSearchQuery({ text: '', statuses: [] })
    setSortKey(null)
    setSortOrder(null)
    setCurrentPage(1)
    await onRefresh()
    toast.success(isVi ? 'Đã đặt lại bộ lọc tin nhắn' : 'Message filters reset')
  }

  const filteredMessages = useMemo(() => {
    const list = safeMessages.filter((m) => {
      const matchText =
        !searchQuery.text ||
        m.content.toLowerCase().includes(searchQuery.text) ||
        m.sender_name.toLowerCase().includes(searchQuery.text) ||
        m.sender_id.toLowerCase().includes(searchQuery.text)

      const matchStatus =
        searchQuery.statuses.length === 0 ||
        searchQuery.statuses.some((status) => {
          if (status === 'PINNED') return Boolean(m.is_pinned && !m.is_deleted)
          if (status === 'DELETED') return Boolean(m.is_deleted)
          if (status === 'ACTIVE') return !m.is_deleted
          return true
        })

      return matchText && matchStatus
    })

    if (sortKey) {
      return [...list].sort((a, b) => {
        if (sortKey === 'sender') {
          const comp = (a.sender_name || '').localeCompare(b.sender_name || '')
          return sortOrder === 'asc' ? comp : -comp
        }
        if (sortKey === 'content') {
          const comp = (a.content || '').localeCompare(b.content || '')
          return sortOrder === 'asc' ? comp : -comp
        }
        if (sortKey === 'created_at') {
          const timeA = new Date(a.created_at).getTime()
          const timeB = new Date(b.created_at).getTime()
          return sortOrder === 'asc' ? timeA - timeB : timeB - timeA
        }
        return 0
      })
    }

    return [...list].sort((a, b) => {
      const aPinned = Boolean(a.is_pinned && !a.is_deleted)
      const bPinned = Boolean(b.is_pinned && !b.is_deleted)
      if (aPinned !== bPinned) {
        return aPinned ? -1 : 1
      }
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    })
  }, [safeMessages, searchQuery, sortKey, sortOrder])

  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * pageSize
    return filteredMessages.slice(start, start + pageSize)
  }, [filteredMessages, currentPage, pageSize])

  const handleTogglePin = async (messageId: string, isPinned: boolean) => {
    if (!onTogglePin || pinningId) return
    setPinningId(messageId)
    try {
      await onTogglePin(messageId, isPinned)
    } finally {
      setPinningId(null)
    }
  }

  const handleTogglePinClick = (msg: AdminChatMessage) => {
    if (!onTogglePin || pinningId) return
    const isCurrentlyPinned = Boolean(msg.is_pinned)
    if (!isCurrentlyPinned && pinnedCount >= 3) {
      setReplaceTargetMessage(msg)
      return
    }
    handleTogglePin(msg._id, !isCurrentlyPinned)
  }

  const handleConfirmReplacePin = async (unpinId: string, pinId: string) => {
    if (!onTogglePin) return
    setPinningId(pinId)
    try {
      await onTogglePin(unpinId, false)
      await onTogglePin(pinId, true)
    } finally {
      setPinningId(null)
    }
  }

  const getBadgeStyle = (badge: string) => {
    switch (badge) {
      case 'ADMIN':
        return 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-800'
      case 'MODERATOR':
        return 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-800'
      case 'PRO':
        return 'bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border-indigo-300 dark:border-indigo-800'
      default:
        return 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800'
    }
  }

  const columns: DataTableColumn<AdminChatMessage>[] = [
    {
      key: 'sender',
      title: t('community.colSender'),
      width: 280,
      render: (msg) => (
        <div className="w-full flex items-center justify-between gap-3 pr-2">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center font-bold text-xs text-slate-700 dark:text-slate-200 overflow-hidden shrink-0 shadow-2xs">
              {msg.sender_avatar ? (
                <img
                  src={resolveMediaUrl(msg.sender_avatar)}
                  alt={msg.sender_name}
                  className="w-full h-full object-cover"
                />
              ) : (
                msg.sender_name.charAt(0).toUpperCase()
              )}
            </div>
            <div className="min-w-0 flex-1">
              <span
                className="font-semibold text-xs text-slate-900 dark:text-slate-100 truncate block min-w-0"
                title={msg.sender_name}
              >
                {msg.sender_name}
              </span>
              <span className="text-[11px] text-slate-400 font-mono block">
                ID: {msg.sender_id.slice(-6)}
              </span>
            </div>
          </div>
          <div className="w-20 shrink-0 flex justify-center">
            <span
              className={`w-full py-0.5 rounded text-[10px] font-bold border text-center ${getBadgeStyle(
                msg.sender_badge
              )}`}
            >
              {msg.sender_badge}
            </span>
          </div>
        </div>
      ),
    },
    {
      key: 'content',
      title: t('community.colContent'),
      minWidth: '320px',
      render: (msg) => (
        <div className="max-w-xl pl-4">
          {msg.is_deleted ? (
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-rose-500 dark:text-rose-400">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{t('community.removedByAdmin')}</span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 italic break-words whitespace-pre-wrap pl-5">
                "{msg.content}"
              </p>
            </div>
          ) : (
            <div>
              {msg.content ? (
                <p
                  className={`text-xs break-words whitespace-pre-wrap ${
                    msg.is_pinned && !msg.is_deleted
                      ? 'text-amber-600 dark:text-amber-400 font-semibold'
                      : 'text-slate-800 dark:text-slate-200'
                  }`}
                >
                  {msg.content}
                </p>
              ) : (
                <span className="text-xs italic text-slate-400 dark:text-slate-500">
                  {msg.attachments && msg.attachments.length > 0
                    ? `[${isVi ? 'Hình ảnh đính kèm' : 'Attached image'}]`
                    : '-'}
                </span>
              )}
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'attachments',
      title: t('community.colAttachments'),
      width: '260px',
      render: (msg) => (
        <div className="space-y-1.5">
          {msg.reply_to && (
            <div className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded-md w-full min-w-0 truncate">
              <CornerDownRight className="w-3 h-3 text-indigo-500 shrink-0" />
              <span className="font-medium text-indigo-600 dark:text-indigo-400">
                @{msg.reply_to.sender_name}:
              </span>
              <span className="truncate">{msg.reply_to.content}</span>
            </div>
          )}
          {msg.attachments && msg.attachments.length > 0 && (
            <div className="flex items-center gap-2 flex-wrap">
              <Image.PreviewGroup>
                {msg.attachments.map((url, idx) => (
                  <div
                    key={idx}
                    className="overflow-hidden rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/80 shadow-2xs hover:border-indigo-400 dark:hover:border-indigo-500 transition-all flex items-center justify-center shrink-0"
                    style={{ width: 44, height: 44 }}
                  >
                    <Image
                      src={resolveMediaUrl(url)}
                      fallback={IMAGE_FALLBACK_PLACEHOLDER}
                      alt={`attachment-${idx + 1}`}
                      width={44}
                      height={44}
                      style={{
                        objectFit: 'cover',
                        width: '100%',
                        height: '100%',
                        display: 'block',
                      }}
                      className="cursor-pointer transition-transform duration-200 hover:scale-110"
                    />
                  </div>
                ))}
              </Image.PreviewGroup>
            </div>
          )}
          {!msg.reply_to && (!msg.attachments || msg.attachments.length === 0) && (
            <span className="text-xs text-slate-400">-</span>
          )}
        </div>
      ),
    },
    {
      key: 'created_at',
      title: t('community.colTime'),
      align: 'center',
      width: '145px',
      sortable: true,
      render: (msg) => renderTableDate(msg.created_at),
    },
    {
      key: 'actions',
      title: t('community.colActions'),
      width: '120px',
      align: 'center',
      render: (msg) => {
        if (msg.is_deleted) {
          return (
            <span className="text-xs text-slate-400 italic">{t('community.removed')}</span>
          )
        }
        const showPinButton = Boolean(onTogglePin) && (msg.is_pinned ? allowUnpin : allowPin && (pinnedCount < 3 || allowUnpin))
        return (
          <TableRowActions
            onDelete={onDeleteMessage ? () => onDeleteMessage(msg._id) : undefined}
            deleteTitle={t('community.confirmDeleteTitle')}
            deleteDescription={t('community.confirmDeleteMessage')}
            extraActions={
              <>
                {showPinButton && (
                  <Tooltip
                    title={msg.is_pinned ? t('community.unpinTitle') : t('community.pinTitle')}
                  >
                    <Button
                      size="small"
                      loading={pinningId === msg._id}
                      icon={
                        msg.is_pinned ? (
                          <PinOff className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                        ) : (
                          <Pin className="w-3.5 h-3.5" />
                        )
                      }
                      onClick={() => handleTogglePinClick(msg)}
                      className="!text-amber-600 !border-amber-200/80 !bg-amber-50/80 hover:!bg-amber-100 hover:!border-amber-300 dark:!bg-amber-950/60 dark:!border-amber-800 dark:!text-amber-400 dark:hover:!bg-amber-900/60 shadow-2xs"
                    />
                  </Tooltip>
                )}

                {onOpenSanctionModal && msg.sender_badge !== 'ADMIN' && (
                  <Tooltip title={t('community.disciplineTitle')}>
                    <Button
                      size="small"
                      danger
                      icon={<ShieldAlert className="w-3.5 h-3.5" />}
                      className="!text-rose-600 !border-rose-200/80 !bg-rose-50/80 hover:!bg-rose-100 hover:!border-rose-300 dark:!bg-rose-950/60 dark:!border-rose-800 dark:!text-rose-400 dark:hover:!bg-rose-900/60 shadow-2xs"
                      onClick={() =>
                        onOpenSanctionModal({
                          user_id: msg.sender_id,
                          user_name: msg.sender_name,
                          user_avatar: msg.sender_avatar,
                          sender_badge: msg.sender_badge,
                        })
                      }
                    />
                  </Tooltip>
                )}
              </>
            }
          />
        )
      },
    },
  ]

  const filterSlot = (
    <form onSubmit={handleSearch} className="flex flex-wrap items-center gap-3 w-full">
      <div className="relative flex-1 min-w-[200px] sm:max-w-xs">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={filterText}
          onChange={(e) => setFilterText(e.target.value)}
          placeholder={t('community.searchPlaceholder')}
          className="w-full h-9 pl-9 pr-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 transition-all"
        />
      </div>

      <CustomSelect<string[]>
        mode="multiple"
        allowClear
        size="sm"
        value={statusFilters}
        onChange={(vals) => {
          setStatusFilters(vals)
          setSearchQuery((prev) => ({ ...prev, statuses: vals }))
          setCurrentPage(1)
        }}
        placeholder={t('community.statusAll')}
        options={[
          { value: 'PINNED', label: t('community.statusPinned') },
          { value: 'ACTIVE', label: t('community.statusActive') },
          { value: 'DELETED', label: t('community.statusDeleted') },
        ]}
        className="w-44"
      />

      <button
        type="submit"
        className="h-9 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors cursor-pointer"
      >
        {t('community.searchButton')}
      </button>
    </form>
  )

  const extraActions = (
    <div className="flex items-center gap-2">
      {pinnedCount > 0 && (
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/80">
          <Pin className="w-3.5 h-3.5 fill-amber-500 text-amber-600" />
          <span>{t('community.pinnedCount', { count: pinnedCount })}</span>
        </span>
      )}

      <button
        type="button"
        onClick={onRefresh}
        disabled={isLoading}
        className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
        title={t('community.refreshTooltip')}
      >
        <RotateCcw className={`w-4 h-4 ${isLoading ? 'animate-spin text-indigo-600' : ''}`} />
      </button>
    </div>
  )

  return (
    <div className="space-y-4">
      <DataTable<AdminChatMessage>
        columns={columns}
        data={paginatedData}
        rowKey={(m) => m._id}
        isLoading={isLoading}
        emptyText={t('community.emptyMessages')}
        sortKey={sortKey}
        sortOrder={sortOrder}
        onSortChange={(k, o) => {
          setSortKey(k)
          setSortOrder(o)
          setCurrentPage(1)
        }}
        filterSlot={filterSlot}
        extraActions={extraActions}
        onResetFilters={handleResetFilters}
        pagination={{
          currentPage,
          pageSize,
          totalItems: filteredMessages.length,
          onPageChange: setCurrentPage,
          onPageSizeChange: (size) => {
            setPageSize(size)
            setCurrentPage(1)
          },
        }}
      />

      <CommunityPinReplaceModal
        isOpen={Boolean(replaceTargetMessage)}
        onClose={() => setReplaceTargetMessage(null)}
        targetMessage={replaceTargetMessage}
        pinnedMessages={pinnedMessages}
        onConfirmReplace={handleConfirmReplacePin}
      />
    </div>
  )
}

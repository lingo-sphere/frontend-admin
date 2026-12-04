// Quản lý danh sách đen, học viên bị cấm hoặc phạt tắt tiếng trong cộng đồng với phân trang DataTable.
import { useState, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Button, Popconfirm, Space, Tooltip } from 'antd'
import { Ban, VolumeX, ShieldAlert, CheckCircle, Clock, UserX, Search } from 'lucide-react'
import type { AdminCommunityMember } from '@/features/community/types/community.admin.types'
import { DataTable, type DataTableColumn } from '@/components/data.table'
import { toast } from '@/store/toast.store'
import { resolveMediaUrl } from '@/lib/media.utils'

interface CommunitySanctionsTabProps {
  bannedMembers: AdminCommunityMember[]
  isLoading: boolean
  onOpenSanctionModal?: () => void
  onUnbanMember?: (userId: string) => Promise<void>
  onUnmuteMember?: (userId: string) => Promise<void>
  onRefresh?: () => void | Promise<void>
}

export function CommunitySanctionsTab({
  bannedMembers,
  isLoading,
  onOpenSanctionModal,
  onUnbanMember,
  onUnmuteMember,
  onRefresh,
}: CommunitySanctionsTabProps) {
  const { t, i18n } = useTranslation()
  const isVi = i18n.language === 'vi'

  const [filterText, setFilterText] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  const safeMembers = Array.isArray(bannedMembers) ? bannedMembers : []

  const handleSearch = (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    setSearchQuery(filterText.trim().toLowerCase())
    setCurrentPage(1)
  }

  const handleResetFilters = async () => {
    setFilterText('')
    setSearchQuery('')
    setCurrentPage(1)
    if (onRefresh) {
      await onRefresh()
    }
    toast.success(isVi ? 'Đã đặt lại bộ lọc kỷ luật' : 'Sanction filters reset')
  }

  const filteredMembers = useMemo(() => {
    if (!searchQuery) return safeMembers
    return safeMembers.filter(
      (m) =>
        m.user_name.toLowerCase().includes(searchQuery) ||
        m.user_id.toLowerCase().includes(searchQuery) ||
        (m.banned_reason && m.banned_reason.toLowerCase().includes(searchQuery))
    )
  }, [safeMembers, searchQuery])

  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * pageSize
    return filteredMembers.slice(start, start + pageSize)
  }, [filteredMembers, currentPage, pageSize])

  const isMutedActive = (mutedUntil?: string) => {
    if (!mutedUntil) return false
    return new Date(mutedUntil).getTime() > Date.now()
  }

  const isKickedActive = (cooldownUntil?: string) => {
    if (!cooldownUntil) return false
    return new Date(cooldownUntil).getTime() > Date.now()
  }

  const columns: DataTableColumn<AdminCommunityMember>[] = [
    {
      key: 'member',
      dataIndex: 'user_name',
      title: t('community.colViolator'),
      width: '240px',
      render: (member) => (
        <div className="flex items-center gap-3">
          <div className="relative w-9 h-9 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center font-bold text-xs text-slate-700 dark:text-slate-200 overflow-hidden shrink-0">
            <span>{member.user_name.charAt(0).toUpperCase()}</span>
            {member.user_avatar ? (
              <img
                src={resolveMediaUrl(member.user_avatar)}
                alt={member.user_name}
                className="absolute inset-0 w-full h-full object-cover"
                onError={(e) => {
                  e.currentTarget.style.display = 'none'
                }}
              />
            ) : null}
          </div>
          <div>
            <div className="font-semibold text-xs text-slate-900 dark:text-slate-100">
              {member.user_name}
            </div>
            <div className="text-[11px] text-slate-400 font-mono">
              User ID: {member.user_id}
            </div>
          </div>
        </div>
      ),
    },
    {
      key: 'sanction_type',
      dataIndex: 'sanction_type',
      title: t('community.colSanctionType'),
      sortable: true,
      align: 'center',
      render: (member) => {
        const muted = isMutedActive(member.muted_until)
        const kicked = isKickedActive(member.kicked_cooldown_until)
        return (
          <div className="flex flex-col items-center gap-1">
            {member.is_banned && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900 w-fit">
                <Ban className="w-3 h-3" />
                {t('community.badgeBan')}
              </span>
            )}
            {muted && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-900 w-fit">
                <VolumeX className="w-3 h-3" />
                {t('community.badgeMute')}
              </span>
            )}
            {kicked && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold bg-orange-100 dark:bg-orange-950/60 text-orange-700 dark:text-orange-300 border border-orange-200 dark:border-orange-900 w-fit">
                <Clock className="w-3 h-3" />
                {t('community.badgeKick')}
              </span>
            )}
          </div>
        )
      },
    },
    {
      key: 'reason',
      title: t('community.colReason'),
      render: (member) => (
        <div className="max-w-xs">
          <p className="text-xs text-slate-700 dark:text-slate-300 break-words">
            {member.banned_reason || t('community.reasonDefault')}
          </p>
          {member.banned_by && (
            <span className="text-[10px] text-slate-400">
              {t('community.byAdminMod', { id: member.banned_by.slice(-6) })}
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'duration',
      dataIndex: 'expires_at',
      title: t('community.colDuration'),
      sortable: true,
      align: 'center',
      render: (member) => {
        const muted = isMutedActive(member.muted_until)
        const kicked = isKickedActive(member.kicked_cooldown_until)
        return (
          <span className="text-xs font-mono text-slate-500 whitespace-nowrap">
            {member.is_banned ? (
              <span className="text-rose-600 font-semibold">{t('community.durationIndefinite')}</span>
            ) : muted && member.muted_until ? (
              <span>{t('community.durationUntil', { time: new Date(member.muted_until).toLocaleString(isVi ? 'vi-VN' : 'en-US') })}</span>
            ) : kicked && member.kicked_cooldown_until ? (
              <span>{t('community.durationUntil', { time: new Date(member.kicked_cooldown_until).toLocaleString(isVi ? 'vi-VN' : 'en-US') })}</span>
            ) : (
              <span>{t('community.durationExpired')}</span>
            )}
          </span>
        )
      },
    },
    {
      key: 'actions',
      title: t('community.colActions'),
      width: '100px',
      align: 'center',
      render: (member) => {
        const muted = isMutedActive(member.muted_until)
        return (
          <Space size={4} onClick={(e: React.MouseEvent) => e.stopPropagation()}>
            {member.is_banned && onUnbanMember && (
              <Popconfirm
                title={t('community.unbanConfirmTitle')}
                description={t('community.unbanConfirmMessage')}
                onConfirm={() => onUnbanMember(member.user_id)}
                okText={t('community.confirmUnban')}
                cancelText={t('common.cancel')}
                okButtonProps={{ size: 'small' }}
                cancelButtonProps={{ size: 'small' }}
              >
                <Tooltip title={t('community.unban')}>
                  <Button
                    size="small"
                    className="!text-emerald-600 !border-emerald-200/80 !bg-emerald-50/80 hover:!bg-emerald-100 hover:!border-emerald-300 dark:!bg-emerald-950/60 dark:!border-emerald-800 dark:!text-emerald-400 dark:hover:!bg-emerald-900/60 shadow-2xs"
                    icon={<CheckCircle className="w-3.5 h-3.5" />}
                  />
                </Tooltip>
              </Popconfirm>
            )}
            {muted && onUnmuteMember && (
              <Popconfirm
                title={t('community.unmuteConfirmTitle')}
                description={t('community.unmuteConfirmMessage')}
                onConfirm={() => onUnmuteMember(member.user_id)}
                okText={t('community.confirmUnmute')}
                cancelText={t('common.cancel')}
                okButtonProps={{ size: 'small' }}
                cancelButtonProps={{ size: 'small' }}
              >
                <Tooltip title={t('community.unmute')}>
                  <Button
                    size="small"
                    className="!text-amber-600 !border-amber-200/80 !bg-amber-50/80 hover:!bg-amber-100 hover:!border-amber-300 dark:!bg-amber-950/60 dark:!border-amber-800 dark:!text-amber-400 dark:hover:!bg-amber-900/60 shadow-2xs"
                    icon={<CheckCircle className="w-3.5 h-3.5" />}
                  />
                </Tooltip>
              </Popconfirm>
            )}
          </Space>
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
          placeholder={t('community.searchSanctionsPlaceholder')}
          className="w-full h-9 pl-9 pr-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-rose-500 transition-all"
        />
      </div>
      <button
        type="submit"
        className="h-9 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold transition-colors cursor-pointer"
      >
        {t('community.searchButton')}
      </button>
    </form>
  )

  const extraActions = onOpenSanctionModal ? (
    <button
      type="button"
      onClick={onOpenSanctionModal}
      className="flex items-center gap-1.5 h-9 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-bold text-white shadow-sm shadow-rose-600/30 transition-all cursor-pointer"
    >
      <UserX className="w-4 h-4" />
      <span>{t('community.disciplineLearner')}</span>
    </button>
  ) : undefined

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-rose-600 dark:text-rose-400" />
            <span>{t('community.sanctionsTitle')}</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {t('community.sanctionsDesc')}
          </p>
        </div>
      </div>

      <DataTable<AdminCommunityMember>
        columns={columns}
        data={paginatedData}
        rowKey={(m) => m.user_id}
        isLoading={isLoading}
        emptyText={t('community.emptySanctions')}
        filterSlot={filterSlot}
        extraActions={extraActions}
        onResetFilters={handleResetFilters}
        pagination={{
          currentPage,
          pageSize,
          totalItems: filteredMembers.length,
          onPageChange: setCurrentPage,
          onPageSizeChange: (size) => {
            setPageSize(size)
            setCurrentPage(1)
          },
        }}
      />
    </div>
  )
}

// Bảng điều khiển cấu hình phòng chat cộng đồng gồm đổi tên nhóm, bật/tắt chat và chế độ gửi tin chậm.
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Check,
  Clock,
  Lock,
  MessageSquare,
  Pencil,
  Save,
  Unlock,
  X,
} from 'lucide-react'
import type {
  AdminChatRoom,
  UpdateRoomSettingPayload,
} from '@/features/community/types/community.admin.types'
import { CustomSelect, type SelectOption } from '@/components/custom.select'

interface CommunityRoomControlsProps {
  room: AdminChatRoom | null
  isLoading: boolean
  onUpdate?: (payload: UpdateRoomSettingPayload) => Promise<void>
  onRenameRoom?: (title: string) => Promise<void>
}

export function CommunityRoomControls({
  room,
  isLoading,
  onUpdate,
  onRenameRoom,
}: CommunityRoomControlsProps) {
  const { t } = useTranslation()
  const [isChatEnabled, setIsChatEnabled] = useState<boolean>(true)
  const [slowModeSeconds, setSlowModeSeconds] = useState<number>(0)
  const [isSaving, setIsSaving] = useState(false)

  const [isEditingTitle, setIsEditingTitle] = useState(false)
  const [titleDraft, setTitleDraft] = useState('')
  const [isSavingTitle, setIsSavingTitle] = useState(false)
  const [titleError, setTitleError] = useState<string | null>(null)

  const slowModeOptions: SelectOption[] = [
    { value: '0', label: t('community.slowModeOff') },
    { value: '3', label: t('community.slowModeSeconds', { seconds: 3 }) },
    { value: '5', label: t('community.slowModeSeconds', { seconds: 5 }) },
    { value: '10', label: t('community.slowModeSeconds', { seconds: 10 }) },
    { value: '30', label: t('community.slowModeSeconds', { seconds: 30 }) },
    { value: '60', label: t('community.slowModeSeconds', { seconds: 60 }) },
  ]

  useEffect(() => {
    if (room) {
      setIsChatEnabled(room.is_chat_enabled)
      setSlowModeSeconds(room.slow_mode_seconds || 0)
    }
  }, [room])

  const handleSave = async () => {
    if (!onUpdate) return
    setIsSaving(true)
    try {
      await onUpdate({
        is_chat_enabled: isChatEnabled,
        slow_mode_seconds: slowModeSeconds,
      })
    } finally {
      setIsSaving(false)
    }
  }

  const handleStartEditTitle = () => {
    setTitleDraft(room?.title || '')
    setTitleError(null)
    setIsEditingTitle(true)
  }

  const handleCancelEditTitle = () => {
    setIsEditingTitle(false)
    setTitleError(null)
  }

  const handleSaveTitle = async () => {
    if (!onRenameRoom) return
    const trimmed = titleDraft.trim()
    if (trimmed.length < 3 || trimmed.length > 100) {
      setTitleError(t('community.renameRoomInvalidLength'))
      return
    }
    if (room && trimmed === room.title.trim()) {
      setIsEditingTitle(false)
      setTitleError(null)
      return
    }
    setIsSavingTitle(true)
    setTitleError(null)
    try {
      await onRenameRoom(trimmed)
      setIsEditingTitle(false)
    } catch {
      return
    } finally {
      setIsSavingTitle(false)
    }
  }

  const hasChanges = room
    ? room.is_chat_enabled !== isChatEnabled ||
      (room.slow_mode_seconds || 0) !== slowModeSeconds
    : false

  const trimmedDraft = titleDraft.trim()
  const isTitleChanged = Boolean(room ? trimmedDraft !== room.title.trim() : trimmedDraft.length >= 3)

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-6 dark:border-slate-800 md:flex-row md:items-center">
        <div className="flex min-w-0 flex-1 items-start gap-3 sm:items-center">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-400">
            <MessageSquare className="h-6 w-6" />
          </div>

          <div className="min-w-0 flex-1">
            {isEditingTitle && onRenameRoom ? (
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={titleDraft}
                    maxLength={100}
                    autoFocus
                    disabled={isSavingTitle}
                    onChange={(e) => {
                      setTitleDraft(e.target.value)
                      if (titleError) setTitleError(null)
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        void handleSaveTitle()
                      } else if (e.key === 'Escape') {
                        handleCancelEditTitle()
                      }
                    }}
                    placeholder={t('community.renameRoomPlaceholder')}
                    className="h-9 min-w-[240px] flex-1 max-w-md rounded-xl border border-indigo-400 bg-white px-3 text-sm font-semibold text-slate-900 outline-none ring-2 ring-indigo-500/20 transition dark:border-indigo-500 dark:bg-slate-950 dark:text-slate-100"
                  />
                  <button
                    type="button"
                    onClick={() => void handleSaveTitle()}
                    disabled={
                      isSavingTitle ||
                      trimmedDraft.length < 3 ||
                      trimmedDraft.length > 100 ||
                      !isTitleChanged
                    }
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-indigo-600 px-3 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>
                      {isSavingTitle
                        ? t('community.saving')
                        : t('community.renameRoomSave')}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={handleCancelEditTitle}
                    disabled={isSavingTitle}
                    className="inline-flex h-9 items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                    <span>{t('community.renameRoomCancel')}</span>
                  </button>
                </div>
                <div className="flex items-center gap-3 text-[11px]">
                  {titleError ? (
                    <span className="font-medium text-rose-600 dark:text-rose-400">
                      {titleError}
                    </span>
                  ) : (
                    <span className="text-slate-400 dark:text-slate-500">
                      {trimmedDraft.length}/100
                    </span>
                  )}
                </div>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                    {room?.title || t('community.roomTitleDefault')}
                  </h2>
                  <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-semibold text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300">
                    #{room?.room_code || 'general-lounge'}
                  </span>
                  {onRenameRoom && (
                    <button
                      type="button"
                      onClick={handleStartEditTitle}
                      disabled={isLoading}
                      className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50/80 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 transition hover:bg-indigo-100 disabled:opacity-50 dark:border-indigo-800/70 dark:bg-indigo-950/50 dark:text-indigo-300 dark:hover:bg-indigo-900/60 cursor-pointer"
                      title={t('community.renameRoom')}
                    >
                      <Pencil className="h-3 w-3" />
                      <span>{t('community.renameRoom')}</span>
                    </button>
                  )}
                </div>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {t('community.roomDescription')}
                </p>
              </>
            )}
          </div>
        </div>

        {onUpdate && (
          <button
            type="button"
            onClick={handleSave}
            disabled={!hasChanges || isSaving || isLoading}
            className="inline-flex shrink-0 items-center gap-2 self-start rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-all hover:bg-indigo-700 disabled:opacity-50 cursor-pointer md:self-auto"
          >
            <Save className="h-4 w-4" />
            <span>{isSaving ? t('community.saving') : t('community.saveSettings')}</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 pt-6 md:grid-cols-2">
        <div className="flex items-start justify-between rounded-xl border border-slate-200 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-800/30">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              {isChatEnabled ? (
                <Unlock className="h-4 w-4 text-emerald-600" />
              ) : (
                <Lock className="h-4 w-4 text-rose-600" />
              )}
              <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {t('community.chatPermissionTitle')}
              </span>
            </div>
            <p className="max-w-sm text-xs text-slate-500 dark:text-slate-400">
              {isChatEnabled
                ? t('community.chatPermissionOpen')
                : t('community.chatPermissionLocked')}
            </p>
          </div>

          <label
            className={`relative inline-flex items-center ${
              onUpdate ? 'cursor-pointer' : 'cursor-not-allowed opacity-60'
            }`}
          >
            <input
              type="checkbox"
              checked={isChatEnabled}
              disabled={!onUpdate}
              onChange={(e) => onUpdate && setIsChatEnabled(e.target.checked)}
              className="peer sr-only"
            />
            <div className="peer h-6 w-11 rounded-full bg-slate-300 after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:border after:border-slate-300 after:bg-white after:transition-all after:content-[''] peer-checked:bg-indigo-600 peer-checked:after:translate-x-full peer-checked:after:border-white peer-focus:outline-none dark:bg-slate-700" />
          </label>
        </div>

        <div className="flex items-start justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-800/30">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-amber-500" />
              <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {t('community.slowModeTitle')}
              </span>
            </div>
            <p className="max-w-sm text-xs text-slate-500 dark:text-slate-400">
              {t('community.slowModeDesc')}
            </p>
          </div>

          <div className="w-32 shrink-0">
            <CustomSelect
              value={String(slowModeSeconds)}
              disabled={!onUpdate}
              onChange={(val) => onUpdate && setSlowModeSeconds(Number(val))}
              options={slowModeOptions}
              size="sm"
              showSearch={false}
            />
          </div>
        </div>
      </div>
    </div>
  )
}

// Component chọn đa kênh phát thông báo (Trong ứng dụng, Push Mobile, Email) trong modal tạo thông báo.

import { Bell, Check, Mail, Radio, Smartphone } from 'lucide-react'
import type { NotificationChannel } from '@/features/notifications/services/notification.service'
import { tUi, useUiLanguage } from '@/i18n/ui.text'

interface CreateNotificationChannelSelectorProps {
  selectedChannels: NotificationChannel[]
  onToggleChannel: (channel: NotificationChannel) => void
  onSelectAll: () => void
}

interface ChannelOptionItem {
  value: NotificationChannel
  label: string
  description: string
  icon: typeof Bell
  activeIconClass: string
}

const CHANNEL_OPTIONS: ChannelOptionItem[] = [
  {
    value: 'IN_APP',
    get label() { return tUi('Trong ứng dụng') },
    get description() { return tUi('Chuông thông báo & hộp thư Web / App') },
    icon: Bell,
    activeIconClass: 'bg-indigo-100 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-300',
  },
  {
    value: 'PUSH',
    label: 'Push Mobile',
    get description() { return tUi('Thông báo đẩy trên thiết bị di động') },
    icon: Smartphone,
    activeIconClass: 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-300',
  },
  {
    value: 'EMAIL',
    get label() { return tUi('Thư điện tử (Email)') },
    get description() { return tUi('Gửi trực tiếp tới email học viên') },
    icon: Mail,
    activeIconClass: 'bg-amber-100 dark:bg-amber-500/20 text-amber-600 dark:text-amber-300',
  },
]

export function CreateNotificationChannelSelector({
  selectedChannels,
  onToggleChannel,
  onSelectAll,
}: CreateNotificationChannelSelectorProps) {
  useUiLanguage()
  const isAllSelected = CHANNEL_OPTIONS.every((item) => selectedChannels.includes(item.value))

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
          <Radio className="w-4 h-4 text-indigo-500" />
          <span>
            {tUi('Kênh Phát Thông Báo')} <span className="text-rose-500">*</span>
          </span>
        </label>

        <div className="flex items-center gap-2">
          <span className="px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
            {tUi('Đã chọn')} {selectedChannels.length}/{CHANNEL_OPTIONS.length} {tUi('kênh')}
          </span>
          <button
            type="button"
            onClick={onSelectAll}
            className="text-[11px] font-bold text-indigo-600 hover:text-indigo-500 dark:text-indigo-400 cursor-pointer"
          >
            {isAllSelected ? tUi('Chỉ trong ứng dụng') : tUi('Chọn tất cả')}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {CHANNEL_OPTIONS.map((item) => {
          const isSelected = selectedChannels.includes(item.value)
          const Icon = item.icon

          return (
            <button
              key={item.value}
              type="button"
              role="checkbox"
              aria-checked={isSelected}
              onClick={() => onToggleChannel(item.value)}
              className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex items-start gap-2.5 ${
                isSelected
                  ? 'bg-indigo-50/70 dark:bg-indigo-500/12 border-indigo-500 ring-2 ring-indigo-500/15 shadow-xs'
                  : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <div
                className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                  isSelected
                    ? item.activeIconClass
                    : 'bg-white dark:bg-slate-900 text-slate-400 dark:text-slate-500 border border-slate-200/80 dark:border-slate-800'
                }`}
              >
                <Icon className="w-4 h-4" />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1.5">
                  <span
                    className={`text-xs font-bold truncate ${
                      isSelected
                        ? 'text-indigo-950 dark:text-slate-100'
                        : 'text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {item.label}
                  </span>
                  <span
                    className={`w-4 h-4 rounded-md border flex items-center justify-center shrink-0 transition-all ${
                      isSelected
                        ? 'bg-indigo-600 border-indigo-600 text-white'
                        : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700'
                    }`}
                  >
                    {isSelected && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                  </span>
                </div>
                <p className="mt-0.5 text-[10.5px] leading-snug text-slate-500 dark:text-slate-400">
                  {item.description}
                </p>
              </div>
            </button>
          )
        })}
      </div>

      {selectedChannels.length === 0 && (
        <p className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
          {tUi('Vui lòng chọn ít nhất một kênh để phát thông báo.')}
        </p>
      )}
    </div>
  )
}

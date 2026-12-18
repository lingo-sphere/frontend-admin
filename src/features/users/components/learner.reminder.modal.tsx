// Modal nhắc nhở học tập dành cho học viên trong quản trị với hỗ trợ chọn kênh phát thông báo.

import { useState, useEffect } from 'react'
import { Bell, Send, X, Smartphone, Sparkles, Flame, Target, BookOpen, Mail, CheckCircle2 } from 'lucide-react'
import type { User } from '@/features/users/types/learner.types'
import { notificationService } from '@/features/notifications/services/notification.service'
import { toast } from '@/store/toast.store'
import { tUi, useUiLanguage } from '@/i18n/ui.text'
import { ViewportOverlay } from '@/components/viewport.overlay'

export interface LearnerReminderModalProps {
  isOpen: boolean
  onClose: () => void
  user: User | null
  onSuccess?: () => void
}

export type ReminderChannel = 'IN_APP' | 'PUSH' | 'EMAIL'

interface ChannelOption {
  id: ReminderChannel
  title: string
  subtitle: string
  icon: typeof Bell
  badgeColor: string
}

const CHANNELS: ChannelOption[] = [
  {
    id: 'IN_APP',
    title: 'Website (In-App)',
    get subtitle() { return tUi('Chuông thông báo trên nền tảng web khi học viên truy cập') },
    icon: Bell,
    badgeColor: 'text-violet-600 dark:text-violet-400 bg-violet-500/10 border-violet-500/20',
  },
  {
    id: 'PUSH',
    get title() { return tUi('Push Di Động') },
    get subtitle() { return tUi('Thông báo đẩy bật lên màn hình khóa điện thoại học viên') },
    icon: Smartphone,
    badgeColor: 'text-sky-600 dark:text-sky-400 bg-sky-500/10 border-sky-500/20',
  },
  {
    id: 'EMAIL',
    get title() { return tUi('Hòm Thư Email') },
    get subtitle() { return tUi('Gửi thư điện tử nhắc nhở trực tiếp vào email học viên') },
    icon: Mail,
    badgeColor: 'text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/20',
  },
]

const PRESETS = [
  {
    id: 'streak',
    icon: Flame,
    get label() { return tUi('🔥 Nhắc giữ chuỗi Streak') },
    get title() { return tUi('Đừng để mất chuỗi Streak hôm nay! 🔥') },
    get content() { return tUi('Bạn đang có chuỗi học tập rất tốt! Hãy dành ra 5 phút hôm nay để giữ vững phong độ và bảo vệ chuỗi Streak nhé!') },
  },
  {
    id: 'goal',
    icon: Target,
    get label() { return tUi('🎯 Nhắc mục tiêu TOEIC') },
    get title() { return tUi('Mục tiêu học tiếng Anh hôm nay đang chờ bạn! 🎯') },
    get content() { return tUi('Dành ra 15 phút luyện tập hôm nay để giữ vững phong độ và sớm đạt mục tiêu điểm số TOEIC nhé!') },
  },
  {
    id: 'lesson',
    icon: BookOpen,
    get label() { return tUi('📚 Nhắc học bài mới') },
    get title() { return tUi('Tiếp tục bài học đang dang dở nào! 📚') },
    get content() { return tUi('Đã đến giờ học theo lộ trình của bạn. Hãy vào học tiếp bài giảng hôm nay để không bị trễ tiến độ nhé!') },
  },
]

export function LearnerReminderModal({ isOpen, onClose, user, onSuccess }: LearnerReminderModalProps) {
  const { i18n } = useUiLanguage()
  const isVi = !i18n.language?.toLowerCase().startsWith('en')
  const [title, setTitle] = useState('Mục tiêu học tiếng Anh hôm nay đang chờ bạn! 🎯')
  const [content, setContent] = useState('Dành ra 15 phút luyện tập hôm nay để giữ vững phong độ và bảo vệ chuỗi ngày học nhé!')
  const [selectedChannels, setSelectedChannels] = useState<ReminderChannel[]>(['IN_APP', 'PUSH', 'EMAIL'])
  const [previewTab, setPreviewTab] = useState<ReminderChannel>('PUSH')
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (isOpen) {
      if (user) {
        setTitle(tUi('⏰ [Nhắc học] {{v0}} ơi, vào học tiếng Anh thôi! 🎯', { v0: user.full_name || 'Bạn' }))
        setContent(`Chào ${user.full_name || 'bạn'}, hôm nay bạn chưa hoàn thành mục tiêu học tập. Hãy dành 15 phút ôn luyện để giữ vững phong độ nhé!`)
      } else {
        setTitle(tUi('Mục tiêu học tiếng Anh hôm nay đang chờ bạn! 🎯'))
        setContent('Dành ra 15 phút luyện tập hôm nay để giữ vững phong độ và bảo vệ chuỗi ngày học nhé!')
      }
    }
  }, [isOpen, user])

  useEffect(() => {
    if (!selectedChannels.includes(previewTab) && selectedChannels.length > 0) {
      setPreviewTab(selectedChannels[0])
    }
  }, [selectedChannels, previewTab])

  if (!isOpen) return null

  const isAll = !user
  const targetName = user ? (user.full_name || user.email) : tUi('toàn bộ học viên')
  const recipientEmail = user?.email || 'hocvien@lingosphere.edu.vn'

  const handleToggleChannel = (channelId: ReminderChannel) => {
    setSelectedChannels((prev) => {
      if (prev.includes(channelId)) {
        if (prev.length === 1) {
          toast.error(tUi('Vui lòng chọn ít nhất một kênh để phát thông báo!'))
          return prev
        }
        return prev.filter((c) => c !== channelId)
      }
      return [...prev, channelId]
    })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim() || !content.trim()) {
      toast.error(tUi('Vui lòng nhập đầy đủ tiêu đề và nội dung thông báo'))
      return
    }

    if (selectedChannels.length === 0) {
      toast.error(tUi('Vui lòng chọn ít nhất một kênh phát thông báo (Website, Push hoặc Email)'))
      return
    }

    setIsSubmitting(true)
    try {
      const userIds = user ? [user.user_id] : undefined
      const res = await notificationService.triggerDailyReminders(
        userIds,
        {
          title: title.trim(),
          content: content.trim(),
        },
        selectedChannels
      )

      const channelDetails = [
        res.sent_count ? `${res.sent_count} web` : null,
        res.push_sent_count ? `${res.push_sent_count} push (${isVi ? 'Expo tiếp nhận' : 'accepted by Expo'})` : null,
        res.email_sent_count ? `${res.email_sent_count} email` : null,
      ].filter(Boolean).join(', ')

      const countMsg = channelDetails ? ` (${channelDetails})` : ''
      const totalSent = (res.sent_count || 0) + (res.push_sent_count || 0) + (res.email_sent_count || 0)
      if (totalSent === 0) {
        toast.warning(
          (res.skipped_reminder_count || 0) > 0
            ? (isVi ? 'Chưa gửi thông báo: học viên đã tắt nhắc học trong Cài đặt. Cần bật nhắc học trước khi gửi lại.' : 'No reminders sent: the learner has disabled study reminders in Settings. Enable reminders before retrying.')
            : (isVi ? 'Chưa gửi được thông báo qua các kênh đã chọn. Với Push, hãy kiểm tra học viên đã đăng nhập ứng dụng, bật quyền thông báo và cho phép nhận Push.' : 'No notifications were sent through the selected channels. For Push, check app sign-in, notification permission and Push preferences.'),
        )
        return
      }
      if (selectedChannels.includes('PUSH') && !res.push_sent_count) {
        toast.warning(isVi ? `Đã xử lý${countMsg}, nhưng chưa gửi được Push đến thiết bị học viên.` : `Processed${countMsg}, but no Push notification was accepted for the learner's device.`)
      } else toast.success(
        isAll
          ? tUi('Đã gửi thông báo nhắc học đến toàn bộ học viên thành công!{{v0}}', { v0: countMsg })
          : tUi('Đã gửi thông báo nhắc học đến {{v0}} thành công!{{v1}}', { v0: targetName, v1: countMsg })
      )
      onSuccess?.()
      onClose()
    } catch {
      toast.error(tUi('Gửi thông báo nhắc học thất bại, vui lòng thử lại'))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <ViewportOverlay
      onClick={onClose}
      className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-black/40 dark:bg-black/60 backdrop-blur-[2px] animate-in fade-in duration-150"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden animate-in zoom-in-95 duration-150 max-h-[92vh] flex flex-col"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 shrink-0">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-11 h-11 rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 shadow-xs">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                {isAll ? tUi('Nhắc nhở toàn bộ học viên') : tUi('Nhắc nhở học tập: {{v0}}', { v0: targetName })}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isAll
                  ? tUi('Phát thông báo học tập đến toàn bộ học viên qua các kênh bạn chọn')
                  : tUi('Phát thông báo học tập trực tiếp đến học viên ({{v0}})', { v0: user?.email })}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 dark:hover:text-slate-300 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 overflow-y-auto flex-1">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
              {tUi('Kênh phát thông báo')} <span className="text-rose-500">*</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {CHANNELS.map((ch) => {
                const isSelected = selectedChannels.includes(ch.id)
                const Icon = ch.icon
                return (
                  <div
                    key={ch.id}
                    onClick={() => handleToggleChannel(ch.id)}
                    className={`relative p-3.5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between gap-2.5 ${
                      isSelected
                        ? 'border-indigo-500/80 bg-indigo-50/40 dark:bg-indigo-950/20 shadow-xs ring-1 ring-indigo-500/30'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800/40 hover:border-slate-300 dark:hover:border-slate-700 opacity-65'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className={`w-8 h-8 rounded-xl flex items-center justify-center border ${ch.badgeColor}`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <div
                        className={`w-5 h-5 rounded-md flex items-center justify-center transition-colors border ${
                          isSelected
                            ? 'bg-indigo-600 border-indigo-600 text-white'
                            : 'border-slate-300 dark:border-slate-600 bg-transparent'
                        }`}
                      >
                        {isSelected && <CheckCircle2 className="w-3.5 h-3.5" />}
                      </div>
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                        {ch.title}
                      </h4>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2 leading-relaxed">
                        {ch.subtitle}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-2">
              {tUi('Gợi ý mẫu thông báo nhanh')}
            </label>
            <div className="flex flex-wrap gap-2">
              {PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setTitle(preset.title)
                    setContent(preset.content)
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 text-slate-700 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 border border-slate-200 dark:border-slate-700 hover:border-indigo-200 transition-colors cursor-pointer"
                >
                  <preset.icon className="w-3.5 h-3.5 text-indigo-500" />
                  <span>{preset.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              {tUi('Tiêu đề thông báo')} <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={tUi('Nhập tiêu đề thông báo...')}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-medium"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              {tUi('Nội dung thông báo')} <span className="text-rose-500">*</span>
            </label>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder={tUi('Nhập nội dung nhắc nhở học viên...')}
              rows={3}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all resize-none leading-relaxed"
              required
            />
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
                <span>{tUi('Xem trước giao diện nhận thông báo')}</span>
              </div>
              <div className="flex items-center gap-1 p-0.5 rounded-xl bg-slate-200/70 dark:bg-slate-700/60 text-xs font-bold">
                {selectedChannels.includes('PUSH') && (
                  <button
                    type="button"
                    onClick={() => setPreviewTab('PUSH')}
                    className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer flex items-center gap-1 text-[11px] ${
                      previewTab === 'PUSH'
                        ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-2xs font-bold'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                    }`}
                  >
                    <Smartphone className="w-3 h-3" />
                    <span>{tUi('Push Di Động')}</span>
                  </button>
                )}
                {selectedChannels.includes('IN_APP') && (
                  <button
                    type="button"
                    onClick={() => setPreviewTab('IN_APP')}
                    className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer flex items-center gap-1 text-[11px] ${
                      previewTab === 'IN_APP'
                        ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-2xs font-bold'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                    }`}
                  >
                    <Bell className="w-3 h-3" />
                    <span>{tUi('Chuông Web')}</span>
                  </button>
                )}
                {selectedChannels.includes('EMAIL') && (
                  <button
                    type="button"
                    onClick={() => setPreviewTab('EMAIL')}
                    className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer flex items-center gap-1 text-[11px] ${
                      previewTab === 'EMAIL'
                        ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-2xs font-bold'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                    }`}
                  >
                    <Mail className="w-3 h-3" />
                    <span>{tUi('Hộp Thư Email')}</span>
                  </button>
                )}
              </div>
            </div>

            {previewTab === 'PUSH' && (
              <div className="p-3.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700 shadow-xs">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 flex items-center gap-1">
                    <Sparkles className="w-3 h-3" /> LingoSphere
                  </span>
                  <span className="text-[10px] text-slate-400">{tUi('Vừa xong')}</span>
                </div>
                <p className="text-xs font-bold text-slate-800 dark:text-slate-200 line-clamp-1">
                  {title || tUi('Tiêu đề thông báo')}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 mt-0.5 leading-relaxed">
                  {content || tUi('Nội dung thông báo')}
                </p>
              </div>
            )}

            {previewTab === 'IN_APP' && (
              <div className="p-3.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700 shadow-xs flex items-start gap-3">
                <div className="w-8 h-8 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0 border border-indigo-500/20">
                  <Bell className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                      {title || tUi('Tiêu đề thông báo')}
                    </p>
                    <span className="text-[10px] text-slate-400 shrink-0 ml-2">{tUi('Vừa xong')}</span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                    {content || tUi('Nội dung thông báo')}
                  </p>
                  <div className="mt-2.5 flex items-center gap-2">
                    <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/50 px-2 py-0.5 rounded-md border border-indigo-200/60 dark:border-indigo-800/60">
                      {tUi('Hệ thống LingoSphere')}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {previewTab === 'EMAIL' && (
              <div className="p-3.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700 shadow-xs space-y-2">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-700/60 text-[11px] text-slate-500">
                  <span><strong>{tUi('Đến:')}</strong> {recipientEmail}</span>
                  <span className="text-[10px] text-slate-400">no-reply@lingosphere.edu.vn</span>
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                    {title || tUi('Tiêu đề email')}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
                    {content || tUi('Nội dung nhắc nhở học tập...')}
                  </p>
                </div>
                <div className="pt-2 flex justify-start">
                  <span className="inline-block px-3 py-1.5 rounded-lg text-[11px] font-bold text-white bg-indigo-600 shadow-xs">
                    {tUi('Vào ôn luyện ngay 🚀')}
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {tUi('Kênh đã chọn:')} <strong>{selectedChannels.length}{tUi('/3 kênh')}</strong>
            </span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer disabled:opacity-50"
              >
                {tUi('Hủy')}
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 transition-colors cursor-pointer shadow-sm shadow-indigo-500/20 disabled:opacity-60"
              >
                <Send className={`w-3.5 h-3.5 ${isSubmitting ? 'animate-spin' : ''}`} />
                <span>{isSubmitting ? tUi('Đang gửi thông báo...') : (isAll ? tUi('Gửi cho tất cả học viên') : tUi('Gửi nhắc nhở ngay'))}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </ViewportOverlay>
  )
}

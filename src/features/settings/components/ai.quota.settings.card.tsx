// Component quản lý cấu hình hạn mức gói miễn phí (AI, Luyện tập & Bộ thẻ từ vựng) và reset hạn mức toàn hệ thống.
import { useState, useEffect } from 'react'
import {
  Sliders,
  Save,
  RotateCcw,
  AlertTriangle,
  MessageSquare,
  BookOpen,
  Layers,
  FolderPlus,
  Bookmark,
  Mic,
  PenTool,
  Activity,
  Headphones,
  BookOpenCheck,
  Volume2,
  Infinity as InfinityIcon,
} from 'lucide-react'
import { aiAdminService, type FreeTierAiLimits } from '@/features/settings/services/ai.service'
import { ConfirmModal } from '@/components/confirm.modal'
import { toast } from '@/store/toast.store'
import { tUi, useUiLanguage } from '@/i18n/ui.text'

export function AiQuotaSettingsCard() {
  useUiLanguage()
  const [limits, setLimits] = useState<FreeTierAiLimits>({
    chat_quota_daily: 5,
    translation_quota_daily: 5,
    speaking_quota_daily: 5,
    writing_quota_daily: 5,
    listening_quota_daily: 5,
    reading_quota_daily: 5,
    grammar_quota_daily: 5,
    ipa_quota_daily: 5,
    diagnosis_quota_daily: 3,
    chat_messages_limit: 30,
    context_token_limit: 1000,
    translation_quota_monthly: 5,
    evaluation_quota_monthly: 15,
    free_owned_decks_limit: 2,
    free_saved_decks_limit: 3,
  })
  const [isLoading, setIsLoading] = useState<boolean>(false)
  const [isSaving, setIsSaving] = useState<boolean>(false)
  const [isResetting, setIsResetting] = useState<boolean>(false)
  const [isConfirmResetOpen, setIsConfirmResetOpen] = useState<boolean>(false)

  const loadLimits = async () => {
    setIsLoading(true)
    try {
      const data = await aiAdminService.getFreeTierLimits()
      if (data) {
        setLimits(data)
      }
    } catch {
      toast.error(tUi('Không thể tải cấu hình hạn mức AI'), tUi('Lỗi'))
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadLimits()
  }, [])

  const handleSaveLimits = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSaving(true)
    try {
      const updated = await aiAdminService.updateFreeTierLimits(limits)
      setLimits(updated)
      toast.success(tUi('Đã cập nhật hạn mức gói Miễn Phí (AI, Luyện tập & Từ vựng) thành công!'), tUi('Hạn Mức Gói Free'))
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : tUi('Không thể lưu cấu hình hạn mức.')
      toast.error(msg, tUi('Lỗi lưu cấu hình'))
    } finally {
      setIsSaving(false)
    }
  }

  const handleConfirmResetAll = async () => {
    setIsResetting(true)
    try {
      const res = await aiAdminService.resetAllUsersAiQuota()
      setIsConfirmResetOpen(false)
      toast.success(
        tUi('Đã reset lượt dùng AI & Luyện tập thành công cho {{v0}} tài khoản học viên!', { v0: res.modified_count }),
        tUi('Reset Toàn Hệ Thống'),
      )
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : tUi('Không thể reset hạn mức AI hệ thống.')
      toast.error(msg, tUi('Lỗi Reset'))
    } finally {
      setIsResetting(false)
    }
  }

  const inputClass =
    'w-full h-10 px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-bold text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-purple-500'

  return (
    <div className="space-y-6">
      <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-5">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
              <Sliders className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                {tUi('Hạn Mức Gói Miễn Phí (AI, Luyện Tập & Bộ Thẻ Từ Vựng)')}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {tUi('Thiết lập hạn mức mặc định theo ngày (làm mới lúc 0h giờ Việt Nam) áp dụng cho học viên chưa nâng cấp VIP')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
              {tUi('Chế độ: Động toàn sàn')}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-2xl border border-emerald-200/80 dark:border-emerald-900/50 bg-emerald-50/60 dark:bg-emerald-950/25 px-4 py-2.5 text-xs text-emerald-800 dark:text-emerald-300">
          <InfinityIcon className="w-4 h-4 shrink-0" />
          <span>
            {tUi('Chấm bài AI trong Khóa học (Course) & Đề thi (Exam) không giới hạn lượt. Giải thích lỗi Reading/Test AI đi chung hạn mức Luyện Đọc mỗi ngày.')}
          </span>
        </div>

        <form onSubmit={handleSaveLimits} className="space-y-6">
          <div className="space-y-3">
            <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
              {tUi('Hạn Mức Tính Năng AI (Theo Ngày — 0h Giờ Việt Nam)')}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800/80 space-y-2">
                <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300 text-xs font-bold">
                  <MessageSquare className="w-4 h-4 text-purple-500" />
                  <span>{tUi('Số Câu Hỏi AI / Ngày')}</span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {tUi('Giới hạn lượt trò chuyện với Gia sư AI mỗi ngày')}
                </p>
                <div className="pt-1">
                  <input
                    type="number"
                    min={1}
                    max={500}
                    required
                    disabled={isLoading || isSaving}
                    value={limits.chat_quota_daily}
                    onChange={(e) => setLimits({ ...limits, chat_quota_daily: Number(e.target.value) })}
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800/80 space-y-2">
                <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300 text-xs font-bold">
                  <BookOpen className="w-4 h-4 text-emerald-500" />
                  <span>{tUi('Lượt Dịch Thuật / Ngày')}</span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {tUi('Dịch văn bản & từ vựng thông minh')}
                </p>
                <div className="pt-1">
                  <input
                    type="number"
                    min={1}
                    max={500}
                    required
                    disabled={isLoading || isSaving}
                    value={limits.translation_quota_daily}
                    onChange={(e) => setLimits({ ...limits, translation_quota_daily: Number(e.target.value) })}
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800/80 space-y-2">
                <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300 text-xs font-bold">
                  <Mic className="w-4 h-4 text-fuchsia-500" />
                  <span>{tUi('Luyện Nói / Ngày')}</span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {tUi('Chấm phát âm & hội thoại AI theo ngày')}
                </p>
                <div className="pt-1">
                  <input
                    type="number"
                    min={1}
                    max={500}
                    required
                    disabled={isLoading || isSaving}
                    value={limits.speaking_quota_daily}
                    onChange={(e) => setLimits({ ...limits, speaking_quota_daily: Number(e.target.value) })}
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800/80 space-y-2">
                <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300 text-xs font-bold">
                  <PenTool className="w-4 h-4 text-orange-500" />
                  <span>{tUi('Luyện Viết / Ngày')}</span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {tUi('Chấm bài luận & sửa ngữ pháp AI theo ngày')}
                </p>
                <div className="pt-1">
                  <input
                    type="number"
                    min={1}
                    max={500}
                    required
                    disabled={isLoading || isSaving}
                    value={limits.writing_quota_daily}
                    onChange={(e) => setLimits({ ...limits, writing_quota_daily: Number(e.target.value) })}
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800/80 space-y-2">
                <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300 text-xs font-bold">
                  <Activity className="w-4 h-4 text-rose-500" />
                  <span>{tUi('Chẩn Đoán AI / Ngày')}</span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {tUi('Phân tích điểm yếu AI trên Dashboard (VIP mặc định 20/ngày)')}
                </p>
                <div className="pt-1">
                  <input
                    type="number"
                    min={1}
                    max={500}
                    required
                    disabled={isLoading || isSaving}
                    value={limits.diagnosis_quota_daily}
                    onChange={(e) => setLimits({ ...limits, diagnosis_quota_daily: Number(e.target.value) })}
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800/80 space-y-2">
                <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300 text-xs font-bold">
                  <Layers className="w-4 h-4 text-indigo-500" />
                  <span>Context Window (Tokens)</span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {tUi('Độ dài ngữ cảnh tối đa cho Chat & Dịch thuật Free')}
                </p>
                <div className="pt-1">
                  <input
                    type="number"
                    min={100}
                    max={32000}
                    step={1}
                    required
                    disabled={isLoading || isSaving}
                    value={limits.context_token_limit}
                    onChange={(e) => setLimits({ ...limits, context_token_limit: Number(e.target.value) })}
                    className={inputClass}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-slate-100 dark:border-slate-800 pt-5 space-y-3">
            <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
              {tUi('Hạn Mức Luyện Tập Kỹ Năng (Theo Ngày — 0h Giờ Việt Nam)')}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800/80 space-y-2">
                <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300 text-xs font-bold">
                  <Headphones className="w-4 h-4 text-blue-500" />
                  <span>{tUi('Luyện Nghe / Ngày')}</span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {tUi('Chung Part 1–4 & Dictation')}
                </p>
                <input
                  type="number"
                  min={1}
                  max={500}
                  required
                  disabled={isLoading || isSaving}
                  value={limits.listening_quota_daily}
                  onChange={(e) => setLimits({ ...limits, listening_quota_daily: Number(e.target.value) })}
                  className={inputClass}
                />
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800/80 space-y-2">
                <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300 text-xs font-bold">
                  <BookOpen className="w-4 h-4 text-sky-500" />
                  <span>{tUi('Luyện Đọc & Giải Thích AI / Ngày')}</span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {tUi('Dùng chung cho Reading & giải thích lỗi Reading/Test AI')}
                </p>
                <input
                  type="number"
                  min={1}
                  max={500}
                  required
                  disabled={isLoading || isSaving}
                  value={limits.reading_quota_daily}
                  onChange={(e) => setLimits({ ...limits, reading_quota_daily: Number(e.target.value) })}
                  className={inputClass}
                />
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800/80 space-y-2">
                <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300 text-xs font-bold">
                  <BookOpenCheck className="w-4 h-4 text-teal-500" />
                  <span>{tUi('Luyện Ngữ Pháp / Ngày')}</span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {tUi('Số phiên luyện ngữ pháp CEFR mỗi ngày')}
                </p>
                <input
                  type="number"
                  min={1}
                  max={500}
                  required
                  disabled={isLoading || isSaving}
                  value={limits.grammar_quota_daily}
                  onChange={(e) => setLimits({ ...limits, grammar_quota_daily: Number(e.target.value) })}
                  className={inputClass}
                />
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800/80 space-y-2">
                <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300 text-xs font-bold">
                  <Volume2 className="w-4 h-4 text-violet-500" />
                  <span>{tUi('Luyện IPA / Ngày')}</span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {tUi('Số phiên luyện phát âm IPA mỗi ngày')}
                </p>
                <input
                  type="number"
                  min={1}
                  max={500}
                  required
                  disabled={isLoading || isSaving}
                  value={limits.ipa_quota_daily}
                  onChange={(e) => setLimits({ ...limits, ipa_quota_daily: Number(e.target.value) })}
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          <div className="border-t border-slate-100 dark:border-slate-800 pt-5 space-y-3">
            <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
              {tUi('Hạn Mức Bộ Thẻ Từ Vựng (Gói Miễn Phí — VIP Không Giới Hạn)')}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800/80 space-y-2">
                <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300 text-xs font-bold">
                  <FolderPlus className="w-4 h-4 text-amber-500" />
                  <span>{tUi('Bộ Thẻ Cá Nhân Tự Tạo Tối Đa')}</span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {tUi('Số bộ thẻ cá nhân tối đa học viên Free được tạo mới hoặc tách bản sao từ cộng đồng (≤ 100 thẻ/bộ)')}
                </p>
                <div className="pt-1">
                  <input
                    type="number"
                    min={1}
                    max={50}
                    required
                    disabled={isLoading || isSaving}
                    value={limits.free_owned_decks_limit}
                    onChange={(e) => setLimits({ ...limits, free_owned_decks_limit: Number(e.target.value) })}
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800/80 space-y-2">
                <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300 text-xs font-bold">
                  <Bookmark className="w-4 h-4 text-sky-500" />
                  <span>{tUi('Bộ Thẻ Lưu / Học Song Song Tối Đa')}</span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {tUi('Tính chung cả bộ thẻ Hệ thống và bộ thẻ Cộng đồng mà học viên Free đang lưu học song song')}
                </p>
                <div className="pt-1">
                  <input
                    type="number"
                    min={1}
                    max={50}
                    required
                    disabled={isLoading || isSaving}
                    value={limits.free_saved_decks_limit}
                    onChange={(e) => setLimits({ ...limits, free_saved_decks_limit: Number(e.target.value) })}
                    className={inputClass}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="submit"
              disabled={isLoading || isSaving}
              className="flex items-center gap-2 h-10 px-5 rounded-xl bg-purple-600 hover:bg-purple-500 text-xs font-bold text-white shadow-md shadow-purple-600/20 transition-all cursor-pointer disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              <span>{isSaving ? tUi('Đang lưu...') : tUi('Lưu Cấu Hình Hạn Mức')}</span>
            </button>
          </div>
        </form>
      </div>

      <div className="p-6 rounded-3xl bg-rose-50/50 dark:bg-rose-950/20 border border-rose-200/80 dark:border-rose-900/40 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400 font-bold text-sm">
            <AlertTriangle className="w-4 h-4" />
            <span>{tUi('Khu Vực Quản Trị Chu Kỳ: Reset Hạn Mức Toàn Hệ Thống')}</span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed max-w-2xl">
            {tUi('Thao tác này sẽ đưa toàn bộ số lượt dùng AI, Chẩn đoán và Luyện tập trong ngày của')} <strong>{tUi('TẤT CẢ')}</strong> {tUi('học viên về 0 để học viên tiếp tục học ngay lập tức.')}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsConfirmResetOpen(true)}
          disabled={isResetting}
          className="flex items-center justify-center gap-2 h-10 px-5 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-bold text-white shadow-md shadow-rose-600/20 transition-all cursor-pointer disabled:opacity-60 shrink-0 self-start md:self-auto"
        >
          <RotateCcw className={`w-4 h-4 ${isResetting ? 'animate-spin' : ''}`} />
          <span>{tUi('Reset Toàn Bộ Học Viên')}</span>
        </button>
      </div>

      <ConfirmModal
        isOpen={isConfirmResetOpen}
        onClose={() => setIsConfirmResetOpen(false)}
        onConfirm={handleConfirmResetAll}
        type="danger"
        title={tUi('Xác Nhận Reset Hạn Mức AI & Luyện Tập Toàn Hệ Thống?')}
        description={tUi('Thao tác này sẽ đặt lại toàn bộ bộ đếm AI, Chẩn đoán và Luyện tập ngày hôm nay của tất cả học viên về 0.')}
        confirmText={tUi('Xác nhận Reset Toàn Sàn')}
        cancelText={tUi('Hủy bỏ')}
        isLoading={isResetting}
      />
    </div>
  )
}

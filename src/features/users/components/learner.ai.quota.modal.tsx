// Modal quản trị hạn mức AI, Luyện tập & Bộ thẻ từ vựng riêng và reset lượt dùng cho từng học viên.
import { useEffect } from 'react'
import {
  X,
  RotateCcw,
  Sparkles,
  MessageSquare,
  Crown,
  Save,
  CheckCircle,
  RefreshCw,
  Infinity as InfinityIcon,
} from 'lucide-react'
import type { User } from '@/features/users/types/learner.types'
import { useLearnerAiQuota } from '@/features/users/hooks/use.learner.ai.quota'
import { tUi, useUiLanguage } from '@/i18n/ui.text'
import { ViewportOverlay } from '@/components/viewport.overlay'

interface LearnerAiQuotaModalProps {
  user: User | null
  isOpen: boolean
  onClose: () => void
  onSuccess?: () => void
}

export function LearnerAiQuotaModal({
  user,
  isOpen,
  onClose,
  onSuccess,
}: LearnerAiQuotaModalProps) {
  useUiLanguage()
  const {
    quotaStatus,
    isLoading,
    isResetting,
    isSavingCustom,
    customChatLimit,
    setCustomChatLimit,
    customTransLimit,
    setCustomTransLimit,
    customSpeakingLimit,
    setCustomSpeakingLimit,
    customWritingLimit,
    setCustomWritingLimit,
    customDiagnosisLimit,
    setCustomDiagnosisLimit,
    customContextTokens,
    setCustomContextTokens,
    customListeningLimit,
    setCustomListeningLimit,
    customReadingLimit,
    setCustomReadingLimit,
    customGrammarLimit,
    setCustomGrammarLimit,
    customIpaLimit,
    setCustomIpaLimit,
    customOwnedDecksLimit,
    setCustomOwnedDecksLimit,
    customSavedDecksLimit,
    setCustomSavedDecksLimit,
    isUnlimited,
    chatUsed,
    chatLimit,
    chatPercent,
    transUsed,
    transLimit,
    hasAnyUsage,
    handleResetQuota,
    handleSaveCustomLimits,
  } = useLearnerAiQuota({ user, isOpen, onSuccess })

  useEffect(() => {
    if (isOpen && user) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [isOpen, user])

  if (!isOpen || !user) return null

  const inputClass =
    'w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-purple-500'

  const diagUsed = quotaStatus?.diagnosis?.used || 0
  const diagLimit = quotaStatus?.diagnosis?.limit ?? customDiagnosisLimit
  const listeningUsed = quotaStatus?.practice_limits?.LISTENING?.used || 0
  const listeningLimit = quotaStatus?.practice_limits?.LISTENING?.limit ?? customListeningLimit
  const readingUsed = quotaStatus?.practice_limits?.READING?.used || 0
  const readingLimit = quotaStatus?.practice_limits?.READING?.limit ?? customReadingLimit
  const readingExplainUsed = quotaStatus?.reading_explanation?.used || 0
  const readingExplainLimit = quotaStatus?.reading_explanation?.limit ?? customReadingLimit
  const grammarUsed = quotaStatus?.practice_limits?.GRAMMAR?.used || 0
  const grammarLimit = quotaStatus?.practice_limits?.GRAMMAR?.limit ?? customGrammarLimit
  const ipaUsed = quotaStatus?.practice_limits?.IPA?.used || 0
  const ipaLimit = quotaStatus?.practice_limits?.IPA?.limit ?? customIpaLimit

  return (
    <ViewportOverlay className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-black/30 dark:bg-black/50 backdrop-blur-[2px] animate-in fade-in duration-150">
      <div
        className="w-full max-w-2xl rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-purple-600/10 text-purple-600 dark:text-purple-400 border border-purple-500/20">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                {tUi('Hạn Mức AI Học Viên')}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {user.full_name} · <span className="font-mono">{user.email}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold border ${
                user.is_premium
                  ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'
                  : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 border-slate-200 dark:border-slate-700'
              }`}
            >
              {user.is_premium && <Crown className="w-3.5 h-3.5 text-amber-500" />}
              <span>{user.is_premium ? 'VIP Premium' : tUi('Gói Miễn Phí')}</span>
            </span>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-6 overflow-y-auto space-y-5">
          {isLoading ? (
            <div className="py-12 flex flex-col items-center justify-center gap-3 text-slate-400">
              <RefreshCw className="w-6 h-6 animate-spin text-purple-500" />
              <span className="text-xs">{tUi('Đang tải thông tin hạn mức AI...')}</span>
            </div>
          ) : (
            <>
              <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800/80 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-slate-100">
                    <MessageSquare className="w-4 h-4 text-purple-500" />
                    <span>{tUi('Gia Sư AI (Theo Ngày)')}</span>
                  </div>
                  <span className="text-xs font-bold text-purple-600 dark:text-purple-400 font-mono">
                    {isUnlimited ? tUi('Vô Hạn (VIP)') : tUi('{{v0}} / {{v1}} câu / ngày', { v0: chatUsed, v1: chatLimit })}
                  </span>
                </div>

                {!isUnlimited && (
                  <div className="space-y-1.5">
                    <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 ${
                          chatPercent >= 100
                            ? 'bg-rose-500'
                            : chatPercent >= 80
                            ? 'bg-amber-500'
                            : 'bg-purple-600'
                        }`}
                        style={{ width: `${chatPercent}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                      <span>{tUi('Đã dùng:')} {chatPercent}%</span>
                      <span>{tUi('Còn lại:')} {Math.max(0, chatLimit - chatUsed)} {tUi('câu')}</span>
                    </div>
                  </div>
                )}

                <div className="pt-3 border-t border-slate-200/60 dark:border-slate-800/60 grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                  <div>
                    <span className="text-slate-500 dark:text-slate-400 text-[11px] block">{tUi('Dịch thuật / ngày:')}</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200 font-mono">
                      {isUnlimited ? tUi('Vô hạn') : tUi('{{v0}} / {{v1}} lượt', { v0: transUsed, v1: transLimit })}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400 text-[11px] block">{tUi('Luyện nói / ngày:')}</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200 font-mono">
                      {isUnlimited ? tUi('Vô hạn') : tUi('{{v0}} / {{v1}} lượt', { v0: quotaStatus?.practice_speaking?.used || 0, v1: quotaStatus?.practice_speaking?.limit ?? customSpeakingLimit })}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400 text-[11px] block">{tUi('Luyện viết / ngày:')}</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200 font-mono">
                      {isUnlimited ? tUi('Vô hạn') : tUi('{{v0}} / {{v1}} lượt', { v0: quotaStatus?.practice_writing?.used || 0, v1: quotaStatus?.practice_writing?.limit ?? customWritingLimit })}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400 text-[11px] block">{tUi('Giải thích Reading/Test / ngày:')}</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200 font-mono">
                      {isUnlimited ? tUi('Vô hạn') : tUi('{{v0}} / {{v1}} lượt', { v0: readingExplainUsed, v1: readingExplainLimit })}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400 text-[11px] block">{tUi('Chẩn đoán AI / ngày:')}</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200 font-mono">
                      {tUi('{{v0}} / {{v1}} lượt', { v0: diagUsed, v1: diagLimit })}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400 text-[11px] block">Context tokens:</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200 font-mono">
                      {quotaStatus?.context_token_limit || 1000} tokens
                    </span>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-200/60 dark:border-slate-800/60 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div>
                    <span className="text-slate-500 dark:text-slate-400 text-[11px] block">{tUi('Nghe / ngày:')}</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200 font-mono">
                      {isUnlimited ? tUi('Vô hạn') : tUi('{{v0}} / {{v1}} lượt', { v0: listeningUsed, v1: listeningLimit })}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400 text-[11px] block">{tUi('Đọc / ngày:')}</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200 font-mono">
                      {isUnlimited ? tUi('Vô hạn') : tUi('{{v0}} / {{v1}} lượt', { v0: readingUsed, v1: readingLimit })}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400 text-[11px] block">{tUi('Ngữ pháp / ngày:')}</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200 font-mono">
                      {isUnlimited ? tUi('Vô hạn') : tUi('{{v0}} / {{v1}} lượt', { v0: grammarUsed, v1: grammarLimit })}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400 text-[11px] block">{tUi('IPA / ngày:')}</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200 font-mono">
                      {isUnlimited ? tUi('Vô hạn') : tUi('{{v0}} / {{v1}} lượt', { v0: ipaUsed, v1: ipaLimit })}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400 text-[11px] block">{tUi('Bộ thẻ tự tạo:')}</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200 font-mono">
                      {isUnlimited ? tUi('Vô hạn') : tUi('Tối đa {{v0}} bộ', { v0: quotaStatus?.vocab_decks?.owned_limit ?? customOwnedDecksLimit })}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400 text-[11px] block">{tUi('Lưu thẻ cộng đồng:')}</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200 font-mono">
                      {isUnlimited ? tUi('Vô hạn') : tUi('Tối đa {{v0}} bộ', { v0: quotaStatus?.vocab_decks?.saved_limit ?? customSavedDecksLimit })}
                    </span>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-200/60 dark:border-slate-800/60 flex items-center gap-1.5 text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">
                  <InfinityIcon className="w-3.5 h-3.5 shrink-0" />
                  <span>{tUi('Chấm bài Course / Exam: Không giới hạn lượt')}</span>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-200/80 dark:border-indigo-900/40 flex items-center justify-between gap-3">
                <div className="space-y-1">
                  <span className="text-xs font-bold text-indigo-900 dark:text-indigo-200 flex items-center gap-1.5">
                    <RotateCcw className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                    {tUi('Reset Lượt Sử Dụng Trong Ngày (Cá Nhân)')}
                  </span>
                  <p className="text-[11px] text-indigo-700 dark:text-indigo-300">
                    {tUi('Đưa toàn bộ bộ đếm AI, Chẩn đoán và Luyện tập 4 kỹ năng hôm nay về 0.')}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={isResetting || !hasAnyUsage}
                  onClick={handleResetQuota}
                  className="flex items-center gap-1.5 h-9 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white shadow-xs transition-all cursor-pointer disabled:opacity-50 shrink-0"
                >
                  <RotateCcw className={`w-3.5 h-3.5 ${isResetting ? 'animate-spin' : ''}`} />
                  <span>{isResetting ? tUi('Đang reset...') : tUi('Reset Về 0')}</span>
                </button>
              </div>

              <form onSubmit={handleSaveCustomLimits} className="space-y-5 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-slate-100">
                  <CheckCircle className="w-4 h-4 text-emerald-500" />
                  <span>{tUi('Thiết Lập Hạn Mức Riêng Cho Học Viên Này')}</span>
                </div>

                <div className="space-y-2.5">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    {tUi('1. Hạn mức AI theo ngày & Ngữ cảnh')}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <label className="space-y-1.5 block">
                      <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 block">
                        {tUi('Câu hỏi Gia sư AI / ngày')}
                      </span>
                      <input
                        type="number"
                        min={1}
                        max={500}
                        required
                        value={customChatLimit}
                        onChange={(e) => setCustomChatLimit(Number(e.target.value))}
                        className={inputClass}
                      />
                    </label>

                    <label className="space-y-1.5 block">
                      <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 block">
                        {tUi('Lượt dịch thuật AI / ngày')}
                      </span>
                      <input
                        type="number"
                        min={1}
                        max={500}
                        required
                        value={customTransLimit}
                        onChange={(e) => setCustomTransLimit(Number(e.target.value))}
                        className={inputClass}
                      />
                    </label>

                    <label className="space-y-1.5 block">
                      <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 block">
                        {tUi('Luyện Nói AI / ngày')}
                      </span>
                      <input
                        type="number"
                        min={1}
                        max={500}
                        required
                        value={customSpeakingLimit}
                        onChange={(e) => setCustomSpeakingLimit(Number(e.target.value))}
                        className={inputClass}
                      />
                    </label>

                    <label className="space-y-1.5 block">
                      <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 block">
                        {tUi('Luyện Viết AI / ngày')}
                      </span>
                      <input
                        type="number"
                        min={1}
                        max={500}
                        required
                        value={customWritingLimit}
                        onChange={(e) => setCustomWritingLimit(Number(e.target.value))}
                        className={inputClass}
                      />
                    </label>

                    <label className="space-y-1.5 block">
                      <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 block">
                        {tUi('Chẩn đoán điểm yếu AI / ngày')}
                      </span>
                      <input
                        type="number"
                        min={1}
                        max={500}
                        required
                        value={customDiagnosisLimit}
                        onChange={(e) => setCustomDiagnosisLimit(Number(e.target.value))}
                        className={inputClass}
                      />
                    </label>

                    <label className="space-y-1.5 block">
                      <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 block">
                        {tUi('Độ dài ngữ cảnh (Tokens)')}
                      </span>
                      <input
                        type="number"
                        min={100}
                        max={32000}
                        step={1}
                        required
                        value={customContextTokens}
                        onChange={(e) => setCustomContextTokens(Number(e.target.value))}
                        className={inputClass}
                      />
                    </label>
                  </div>
                </div>

                <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800/80">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    {tUi('2. Hạn mức Luyện tập kỹ năng theo ngày (0h VN)')}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <label className="space-y-1.5 block">
                      <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 block">
                        {tUi('Luyện Nghe / ngày')}
                      </span>
                      <input
                        type="number"
                        min={1}
                        max={500}
                        required
                        value={customListeningLimit}
                        onChange={(e) => setCustomListeningLimit(Number(e.target.value))}
                        className={inputClass}
                      />
                    </label>

                    <label className="space-y-1.5 block">
                      <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 block">
                        {tUi('Luyện Đọc & Giải thích Reading/Test AI / ngày')}
                      </span>
                      <input
                        type="number"
                        min={1}
                        max={500}
                        required
                        value={customReadingLimit}
                        onChange={(e) => setCustomReadingLimit(Number(e.target.value))}
                        className={inputClass}
                      />
                    </label>

                    <label className="space-y-1.5 block">
                      <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 block">
                        {tUi('Luyện Ngữ pháp / ngày')}
                      </span>
                      <input
                        type="number"
                        min={1}
                        max={500}
                        required
                        value={customGrammarLimit}
                        onChange={(e) => setCustomGrammarLimit(Number(e.target.value))}
                        className={inputClass}
                      />
                    </label>

                    <label className="space-y-1.5 block">
                      <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 block">
                        {tUi('Luyện IPA / ngày')}
                      </span>
                      <input
                        type="number"
                        min={1}
                        max={500}
                        required
                        value={customIpaLimit}
                        onChange={(e) => setCustomIpaLimit(Number(e.target.value))}
                        className={inputClass}
                      />
                    </label>
                  </div>
                </div>

                <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800/80">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      {tUi('3. Hạn mức Bộ thẻ từ vựng (Chỉ áp dụng gói Free)')}
                    </p>
                    {isUnlimited && (
                      <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                        {tUi('VIP không giới hạn tạo & lưu bộ thẻ cộng đồng')}
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <label className="space-y-1.5 block">
                      <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 block">
                        {tUi('Bộ thẻ tự tạo tối đa')}
                      </span>
                      <input
                        type="number"
                        min={1}
                        max={50}
                        required
                        disabled={isUnlimited}
                        value={customOwnedDecksLimit}
                        onChange={(e) => setCustomOwnedDecksLimit(Number(e.target.value))}
                        className={`${inputClass} disabled:opacity-50 disabled:cursor-not-allowed`}
                      />
                    </label>

                    <label className="space-y-1.5 block">
                      <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 block">
                        {tUi('Bộ thẻ lưu / học song song tối đa')}
                      </span>
                      <input
                        type="number"
                        min={1}
                        max={50}
                        required
                        disabled={isUnlimited}
                        value={customSavedDecksLimit}
                        onChange={(e) => setCustomSavedDecksLimit(Number(e.target.value))}
                        className={`${inputClass} disabled:opacity-50 disabled:cursor-not-allowed`}
                      />
                    </label>
                  </div>
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    type="submit"
                    disabled={isSavingCustom}
                    className="flex items-center gap-1.5 h-9 px-4 rounded-xl bg-purple-600 hover:bg-purple-500 text-xs font-bold text-white shadow-xs transition-all cursor-pointer disabled:opacity-60"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{isSavingCustom ? tUi('Đang lưu...') : tUi('Lưu Hạn Mức Riêng')}</span>
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </ViewportOverlay>
  )
}

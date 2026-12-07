// Chuẩn hóa URL audio từ vựng qua dịch vụ media và thông báo lỗi phát âm thanh.
import { resolveMediaUrl } from '@/lib/media.utils'
import { toast } from '@/store/toast.store'

export type VocabularyTabType = 'words' | 'topics' | 'decks'

export function resolveVocabularyAudioUrl(url?: string | null): string {
  if (!url || typeof url !== 'string') return ''
  const trimmed = url.trim()
  if (!trimmed) return ''

  if (trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('blob:') || trimmed.startsWith('data:')) {
    return trimmed
  }

  return resolveMediaUrl(trimmed)
}

export function playAudio(url?: string | null): void {
  if (!url) return
  const resolvedUrl = resolveVocabularyAudioUrl(url)
  if (!resolvedUrl) return

  const audio = new Audio(resolvedUrl)
  audio.play().catch(() => {
    toast.error('Không phát được audio. Vui lòng kiểm tra tệp âm thanh và thử lại.')
  })
}

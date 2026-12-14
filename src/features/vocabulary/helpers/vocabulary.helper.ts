// Chuẩn hóa URL audio từ vựng qua dịch vụ media và thông báo lỗi phát âm thanh.
import { resolveMediaUrl } from '@/lib/media.utils'
import { toast } from '@/store/toast.store'
import { vocabularyService } from '@/features/vocabulary/services/vocabulary.service'
import { tUi } from '@/i18n/ui.text'

export type VocabularyTabType = 'words' | 'topics' | 'decks'

interface PronunciationContext {
  word: string
  accent: 'us' | 'uk'
  cefr_level?: string
  lexical_item_id?: string
  onRecovered?: (url: string) => void
}

let activeAudio: HTMLAudioElement | null = null
let playbackRequest = 0
const recoveredUrls = new Map<string, string>()
const pendingRecovery = new Map<string, Promise<string>>()

function recoverAudio(context: PronunciationContext, key: string): Promise<string> {
  const pending = pendingRecovery.get(key)
  if (pending) return pending
  toast.info(tUi('Đang tạo lại bản phát âm. Vui lòng chờ trong giây lát.'))
  const generation = (async () => {
    try {
      const result = await vocabularyService.autoGenerateAudio({
        lexical_item_id: context.lexical_item_id,
        word: context.word,
        accent: context.accent,
        cefr_level: context.cefr_level,
      })
      const url = context.accent === 'us' ? result.audio_url_us : result.audio_url_uk
      if (!result.success || !url) throw new Error('Audio generation failed')
      recoveredUrls.set(key, url)
      return url
    } finally {
      pendingRecovery.delete(key)
    }
  })()
  pendingRecovery.set(key, generation)
  return generation
}

export function resolveVocabularyAudioUrl(url?: string | null): string {
  if (!url || typeof url !== 'string') return ''
  const trimmed = url.trim()
  if (!trimmed) return ''

  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('blob:') ||
    trimmed.startsWith('data:')
  ) {
    return trimmed
  }

  return resolveMediaUrl(trimmed)
}

export function playAudio(url?: string | null, context?: PronunciationContext): void {
  const request = ++playbackRequest
  activeAudio?.pause()
  const key = JSON.stringify([
    url,
    context?.lexical_item_id,
    context?.word,
    context?.accent,
    context?.cefr_level,
  ])
  const play = async (value: string) => {
    if (request !== playbackRequest) return
    const audio = new Audio(resolveVocabularyAudioUrl(value))
    activeAudio = audio
    await audio.play()
  }
  void (async () => {
    try {
      const source = recoveredUrls.get(key) || url
      if (source) {
        try {
          await play(source)
          return
        } catch (error) {
          if (request !== playbackRequest) return
          if (
            error instanceof DOMException &&
            ['NotAllowedError', 'AbortError'].includes(error.name)
          )
            throw error
          if (!context?.word.trim()) throw error
          recoveredUrls.delete(key)
        }
      }
      if (!context?.word.trim()) return
      const recovered = await recoverAudio(context, key)
      if (request !== playbackRequest) return
      context.onRecovered?.(recovered)
      await play(recovered)
    } catch {
      if (request === playbackRequest)
        toast.error(
          tUi('Không phát được hoặc tạo lại audio. Vui lòng kiểm tra dịch vụ phát âm và thử lại.')
        )
    }
  })()
}

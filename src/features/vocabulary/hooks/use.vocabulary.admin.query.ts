// Custom hook quản lý truy vấn và thao tác từ vựng, bộ thẻ bằng TanStack Query.
import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query'
import {
  vocabularyService,
  type SearchVocabParams,
  type FlashcardDeck as ApiFlashcardDeck,
  type LexicalItem as ApiLexicalItem,
  type Topic as ApiTopic,
  type IpaSymbol as ApiIpaSymbol,
} from '@/features/vocabulary/services/vocabulary.service'
import { vocabAdminKeys } from '@/features/vocabulary/keys/vocabulary.admin.keys'
import type { LexicalItem, Topic, FlashcardDeck, IpaSymbol } from '@/features/vocabulary/data/vocabulary.data'
import { tUi } from '@/i18n/ui.text'

interface VocabularyWordsResponse {
  items: LexicalItem[]
  total: number
  page: number
  limit: number
  total_pages: number
  next_cursor: string | null
}

interface PaginatedVocabularyResult {
  items?: ApiLexicalItem[]
  data?: ApiLexicalItem[]
  total?: number
  page?: number
  limit?: number
  total_pages?: number
  next_cursor?: string | null
}

interface PaginatedTopicsResult {
  items?: ApiTopic[]
  data?: ApiTopic[]
}

export function useVocabularyWordsQuery(params?: SearchVocabParams & { page?: number; limit?: number; cursor?: string }) {
  return useQuery<VocabularyWordsResponse>({
    queryKey: vocabAdminKeys.words(params as Record<string, unknown>),
    queryFn: async () => {
      const res = await vocabularyService.listVocabulary(params)

      let items: ApiLexicalItem[] = []
      let total = 0
      let page = 1
      let limit = params?.limit || 10
      let totalPages = 1
      let nextCursor: string | null = null

      if (Array.isArray(res)) {
        items = res
        total = res.length
      } else if (res && typeof res === 'object') {
        const paginated = res as PaginatedVocabularyResult
        if (Array.isArray(paginated.items)) {
          items = paginated.items
          total = paginated.total || items.length
          page = paginated.page || 1
          limit = paginated.limit || params?.limit || 10
          totalPages = paginated.total_pages || 1
          nextCursor = paginated.next_cursor || null
        } else if (Array.isArray(paginated.data)) {
          items = paginated.data
          total = paginated.total || items.length
          page = paginated.page || 1
          limit = paginated.limit || params?.limit || 10
          totalPages = paginated.total_pages || 1
          nextCursor = paginated.next_cursor || null
        }
      }

      const mappedItems = (items || []).map((w: ApiLexicalItem) => ({
        id: String(w._id || w.id || ''),
        word: w.word || '',
        word_lowercase: w.word_lowercase || undefined,
        slug: w.slug || undefined,
        word_type: w.word_type || undefined,
        lexical_type: w.lexical_type || 'word',
        cefr_level: w.cefr_level || '',
        pronunciation: w.pronunciation || undefined,
        audio_url_us: w.audio_url_us || undefined,
        audio_url_uk: w.audio_url_uk || undefined,
        syllables: w.syllables || undefined,
        stress_pattern: w.stress_pattern || undefined,
        frequency_rank: w.frequency_rank || undefined,
        is_root_word: w.is_root_word || false,
        is_irregular: w.is_irregular || false,
        is_active: w.is_active !== false,
        is_verified: w.is_verified || false,
        source: w.source || undefined,
        meanings_count: w.meanings_count || (w.meanings?.length || 1),
        examples_count: w.examples_count || (w.meanings?.reduce((acc, m) => acc + (Array.isArray(m.examples) ? m.examples.length : 0), 0) || 0),
        created_at: typeof w.created_at === 'string' ? w.created_at : (w.created_at ? new Date(w.created_at).toISOString() : ''),
        updated_at: typeof w.updated_at === 'string' ? w.updated_at : (w.updated_at ? new Date(w.updated_at).toISOString() : ''),
      }))

      return {
        items: mappedItems,
        total,
        page,
        limit,
        total_pages: totalPages,
        next_cursor: nextCursor,
      }
    },
    placeholderData: keepPreviousData,
    staleTime: 60 * 1000,
    refetchOnWindowFocus: false,
  })
}

export function useVocabularyTopicsQuery(options?: { enabled?: boolean }) {
  return useQuery<Topic[]>({
    queryKey: vocabAdminKeys.topics(),
    queryFn: async () => {
      const res = await vocabularyService.getAllTopics()
      let items: ApiTopic[] = []
      if (Array.isArray(res)) {
        items = res
      } else if (res && typeof res === 'object') {
        const paginated = res as PaginatedTopicsResult
        if (Array.isArray(paginated.items)) {
          items = paginated.items
        } else if (Array.isArray(paginated.data)) {
          items = paginated.data
        }
      }
      return (items || []).map((t: ApiTopic) => ({
        id: t._id,
        _id: t._id,
        name_vi: t.name_vi || undefined,
        name_en: t.name_en || t.name || undefined,
        slug: t.slug,
        description: t.description || '',
        description_en: t.description_en || t.description || '',
        description_vi: t.description_vi || '',
        icon: t.icon_url || undefined,
        icon_url: t.icon_url || undefined,
        cefr_level: t.cefr_level || undefined,
        is_featured: t.is_featured,
        display_order: t.display_order ?? undefined,
        status: t.status,
        lexical_count: t.lexical_count || 0,
        deck_count: t.deck_count || 0,
        created_at: typeof t.created_at === 'string' ? t.created_at : (t.created_at ? new Date(t.created_at).toISOString() : ''),
      }))
    },
    enabled: options?.enabled !== false,
    placeholderData: keepPreviousData,
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  })
}

export function useCreateTopicMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: Partial<ApiTopic>) => vocabularyService.createTopic(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: vocabAdminKeys.topics() })
      queryClient.invalidateQueries({ queryKey: vocabAdminKeys.all })
    },
  })
}

export function useUpdateTopicMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<ApiTopic> }) =>
      vocabularyService.updateTopic(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: vocabAdminKeys.topics() })
      queryClient.invalidateQueries({ queryKey: vocabAdminKeys.all })
    },
  })
}

export function useDeleteTopicMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => vocabularyService.deleteTopic(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: vocabAdminKeys.topics() })
      queryClient.invalidateQueries({ queryKey: vocabAdminKeys.all })
    },
  })
}

export function useVocabularyDecksQuery(options?: { enabled?: boolean }) {
  return useQuery<FlashcardDeck[]>({
    queryKey: vocabAdminKeys.decks(),
    queryFn: async () => {
      const res = await vocabularyService.getAllFlashcardDecks()
      return (res || []).map((d: ApiFlashcardDeck) => ({
        id: d._id,
        _id: d._id,
        name: d.name || d.title || 'Bộ thẻ',
        title: d.title || d.name || tUi('Bộ thẻ'),
        creator_id: d.creator_id || undefined,
        creator_type: d.creator_type || (d.is_system === false ? 'USER' : 'SYSTEM'),
        creator_name: d.creator_name || ((d.creator_type || '').toUpperCase() === 'USER' ? tUi('Người dùng') : 'LingoSphere Master'),
        name_vi: d.name_vi || d.title || d.name,
        name_en: d.title || d.name,
        description: d.description || '',
        description_vi: d.description_vi || '',
        topic_id: d.topic_id || undefined,
        topic_name: d.topic_name || undefined,
        cefr_level: d.cefr_level || undefined,
        card_count: d.card_count ?? d.total_cards ?? (d.cards?.length || 0),
        total_cards: d.total_cards ?? d.card_count ?? (d.cards?.length || 0),
        visibility: d.visibility || 'PUBLIC',
        is_featured: Boolean(d.is_featured),
        cards: d.cards as FlashcardDeck['cards'] || [],
        created_at: typeof d.created_at === 'string' ? d.created_at : (d.created_at instanceof Date ? d.created_at.toISOString() : new Date().toISOString()),
      }))
    },
    enabled: options?.enabled !== false,
    placeholderData: keepPreviousData,
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  })
}

export function useDeckDetailsQuery(deckId?: string) {
  return useQuery<FlashcardDeck>({
    queryKey: [...vocabAdminKeys.decks(), deckId],
    queryFn: async () => {
      if (!deckId) throw new Error('Deck ID is required')
      const d = await vocabularyService.getFlashcardDeckById(deckId)
      return {
        id: d._id,
        _id: d._id,
        name: d.name || d.title || 'Bộ thẻ',
        title: d.title || d.name || tUi('Bộ thẻ'),
        name_vi: d.name_vi || d.title || d.name,
        name_en: d.title || d.name,
        description: d.description || '',
        description_vi: d.description_vi || '',
        topic_id: d.topic_id || undefined,
        topic_name: d.topic_name || undefined,
        cefr_level: d.cefr_level || undefined,
        card_count: d.card_count ?? d.total_cards ?? (d.cards?.length || 0),
        total_cards: d.total_cards ?? d.card_count ?? (d.cards?.length || 0),
        visibility: d.visibility || 'PUBLIC',
        is_featured: Boolean(d.is_featured),
        cards: d.cards as FlashcardDeck['cards'] || [],
        created_at: typeof d.created_at === 'string' ? d.created_at : (d.created_at instanceof Date ? d.created_at.toISOString() : new Date().toISOString()),
      }
    },
    enabled: Boolean(deckId),
  })
}

export function useUpdateDeckMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<ApiFlashcardDeck> }) =>
      vocabularyService.updateFlashcardDeck(id, payload),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: vocabAdminKeys.decks() })
      queryClient.invalidateQueries({ queryKey: vocabAdminKeys.publicDecks() })
      queryClient.invalidateQueries({ queryKey: [...vocabAdminKeys.decks(), variables.id] })
    },
  })
}

export function useDeleteDeckMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => vocabularyService.deleteFlashcardDeck(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: vocabAdminKeys.decks() })
      queryClient.invalidateQueries({ queryKey: vocabAdminKeys.publicDecks() })
      queryClient.invalidateQueries({ queryKey: vocabAdminKeys.topics() })
    },
  })
}

export function useAddCardToDeckMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ deckId, payload }: { deckId: string; payload: Record<string, unknown> }) =>
      vocabularyService.addCardToDeck(deckId, payload),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: vocabAdminKeys.decks() })
      queryClient.invalidateQueries({ queryKey: [...vocabAdminKeys.decks(), variables.deckId] })
    },
  })
}

export function useRemoveCardFromDeckMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ deckId, cardId }: { deckId: string; cardId: string }) =>
      vocabularyService.removeCardFromDeck(deckId, cardId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: vocabAdminKeys.decks() })
      queryClient.invalidateQueries({ queryKey: [...vocabAdminKeys.decks(), variables.deckId] })
    },
  })
}

export function usePublicDecksQuery(options?: { enabled?: boolean }) {
  return useQuery<FlashcardDeck[]>({
    queryKey: vocabAdminKeys.publicDecks(),
    queryFn: async () => {
      const res = await vocabularyService.explorePublicDecks()
      return (res || []).map((d: ApiFlashcardDeck) => ({
        id: d._id,
        _id: d._id,
        name: d.name || d.title || 'Bộ thẻ',
        title: d.title || d.name || tUi('Bộ thẻ'),
        creator_id: d.creator_id || undefined,
        creator_type: d.creator_type || (d.is_system === false ? 'USER' : 'SYSTEM'),
        creator_name: d.creator_name || ((d.creator_type || '').toUpperCase() === 'USER' ? tUi('Người dùng') : 'LingoSphere Master'),
        name_vi: d.name_vi || d.title || d.name,
        name_en: d.title || d.name,
        description: d.description || '',
        description_vi: d.description_vi || '',
        topic_id: d.topic_id || undefined,
        topic_name: d.topic_name || undefined,
        cefr_level: d.cefr_level || undefined,
        card_count: d.card_count ?? d.total_cards ?? (d.cards?.length || 0),
        total_cards: d.total_cards ?? d.card_count ?? (d.cards?.length || 0),
        visibility: d.visibility || 'PUBLIC',
        cards: (d.cards as FlashcardDeck['cards']) || [],
        is_featured: Boolean(d.is_featured),
        created_at: typeof d.created_at === 'string' ? d.created_at : (d.created_at instanceof Date ? d.created_at.toISOString() : new Date().toISOString()),
      }))
    },
    enabled: options?.enabled !== false,
    placeholderData: keepPreviousData,
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  })
}

export function useDeleteWordMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => vocabularyService.deleteLexicalItem(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: vocabAdminKeys.all })
    },
  })
}

export function useVocabularyIpaSymbolsQuery(symbolType?: string, options?: { enabled?: boolean }) {
  return useQuery<IpaSymbol[]>({
    queryKey: [...vocabAdminKeys.all, 'ipa-symbols', symbolType],
    queryFn: async () => {
      const res = await vocabularyService.getAllIpaSymbols(symbolType)
      return (res || []).map((s: ApiIpaSymbol) => ({
        id: s._id || s.id || '',
        symbol: s.symbol || '',
        symbol_type: s.symbol_type || undefined,
        description_en: s.description_en || undefined,
        description_vi: s.description_vi || undefined,
        example_word: s.example_word || undefined,
        example_word_ipa: s.example_word_ipa || undefined,
        audio_url: s.audio_url || undefined,
        example_audio_url: s.example_audio_url || undefined,
        related_symbols: s.related_symbols || [],
        cefr_min_level: s.cefr_min_level || undefined,
        status: s.status || 'ACTIVE',
        created_at: s.created_at ? String(s.created_at) : undefined,
      }))
    },
    enabled: options?.enabled !== false,
    placeholderData: keepPreviousData,
    staleTime: 10 * 60 * 1000,
    refetchOnWindowFocus: false,
  })
}

export function useUpdateIpaSymbolMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<ApiIpaSymbol> }) =>
      vocabularyService.updateIpaSymbol(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [...vocabAdminKeys.all, 'ipa-symbols'] })
    },
  })
}

export function useUploadIpaAudioMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, file, audioType }: { id: string; file: File; audioType: 'symbol' | 'example' }) =>
      vocabularyService.uploadIpaSymbolAudio(id, file, audioType),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [...vocabAdminKeys.all, 'ipa-symbols'] })
    },
  })
}

export function useCreatePublicDeckMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: Partial<ApiFlashcardDeck>) => vocabularyService.createFlashcardDeck(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: vocabAdminKeys.publicDecks() })
      queryClient.invalidateQueries({ queryKey: vocabAdminKeys.decks() })
    },
  })
}

export function useVocabularyContributionsQuery(
  params?: { q?: string; page?: number; limit?: number },
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: vocabAdminKeys.contributions(params as Record<string, unknown>),
    queryFn: () => vocabularyService.listContributions(params),
    enabled: options?.enabled !== false,
    placeholderData: keepPreviousData,
    staleTime: 30 * 1000,
    refetchOnWindowFocus: false,
  })
}

export function useApproveContributionMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => vocabularyService.approveContribution(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: vocabAdminKeys.all })
    },
  })
}

export function useRejectContributionMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => vocabularyService.rejectContribution(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: vocabAdminKeys.all })
    },
  })
}

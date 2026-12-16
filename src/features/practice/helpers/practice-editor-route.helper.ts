import { speakingTypes } from '@/features/practice/types/speaking-admin.types'
import { writingTypes } from '@/features/practice/types/writing-admin.types'

const sections = {
  speaking: speakingTypes,
  writing: writingTypes,
  grammar: ['topics', 'questions'],
  ipa: ['symbols', 'exercises'],
} as const

export type PracticeEditorFeature = keyof typeof sections
export interface PracticeEditorRoute {
  feature: PracticeEditorFeature
  section: string
  id: string | null
  readOnly: boolean
}

export function parsePracticeEditorRoute(pathname: string): PracticeEditorRoute | null {
  const parts = pathname.replace(/\/$/, '').split('/')
  if (parts[1] !== 'practice' || !Object.hasOwn(sections, parts[2])) return null
  const feature = parts[2] as PracticeEditorFeature
  const section = parts[3]
  if (!(sections[feature] as readonly string[]).includes(section)) return null
  if (parts.length === 5 && parts[4] === 'create') {
    if (feature === 'ipa' && section === 'symbols') return null
    return { feature, section, id: null, readOnly: false }
  }
  if (parts.length !== 6 || !parts[4] || !['edit', 'view'].includes(parts[5])) return null
  try {
    const id = decodeURIComponent(parts[4])
    if (!id || id.includes('/') || id.includes('\\')) return null
    return { feature, section, id, readOnly: parts[5] === 'view' }
  } catch { return null }
}

export function practiceEditorListParams(feature: PracticeEditorFeature, section: string, search: string) {
  const params = new URLSearchParams(search)
  params.set('tab', section)
  if (feature === 'grammar') params.set('mainTab', 'practice_bank')
  return params
}

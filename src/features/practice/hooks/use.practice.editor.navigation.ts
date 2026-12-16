import { useLocation, useNavigate } from 'react-router-dom'
import { parsePracticeEditorRoute, practiceEditorListParams, type PracticeEditorFeature } from '@/features/practice/helpers/practice-editor-route.helper'

export function usePracticeEditorNavigation(feature: PracticeEditorFeature) {
  const location = useLocation()
  const navigate = useNavigate()
  const parsed = parsePracticeEditorRoute(location.pathname)
  const route = parsed?.feature === feature ? parsed : null
  const openEditor = (section: string, { id, readOnly }: { id: string | null; readOnly: boolean }) => {
    const target = id ? `${encodeURIComponent(id)}/${readOnly ? 'view' : 'edit'}` : 'create'
    navigate(`/practice/${feature}/${section}/${target}?${practiceEditorListParams(feature, section, location.search)}`)
  }
  const backToList = () => {
    if (!route) return
    navigate(`/practice/${feature}?${practiceEditorListParams(feature, route.section, location.search)}`, { replace: true })
  }
  return { route, openEditor, backToList }
}

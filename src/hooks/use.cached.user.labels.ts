import { useCallback, useMemo, useSyncExternalStore } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { collectUserLabels } from '@/lib/user.labels'

/** Display names from existing caches without starting profile requests per row. */
export function useCachedUserLabels(): Map<string, string> {
  const client = useQueryClient()
  const cache = client.getQueryCache()
  const profile = useAuthStore(state => state.profile)
  const subscribe = useCallback((notify: () => void) => cache.subscribe(notify), [cache])
  const snapshot = useCallback(() => cache.getAll()
    .filter(query => /user|learner|profile/i.test(query.queryHash))
    .map(query => `${query.queryHash}:${query.state.dataUpdatedAt}`).join('|'), [cache])
  const revision = useSyncExternalStore(subscribe, snapshot, snapshot)
  return useMemo(() => collectUserLabels([
    profile,
    ...cache.getAll().filter(query => /user|learner|profile/i.test(query.queryHash)).map(query => query.state.data),
  ]), [cache, profile, revision])
}

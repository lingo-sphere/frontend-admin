// Hook để lấy và lưu bộ nhớ đệm ngữ cảnh luyện tập từ dịch vụ luyện tập.

import { useCallback, useMemo } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  practiceService,
  type CreatePracticeContextPayload,
  type PracticeContext,
  type UpdatePracticeContextPayload,
} from '@/features/practice/services/practice.service'

export interface ContextOption {
  value: string
  label: string
  labelVi: string
  level: number
  parentId?: string
}

export interface GroupedContexts {
  level0: PracticeContext[]
  level1: PracticeContext[]
  level2: PracticeContext[]
}

export function usePracticeContexts() {
  const { data: contexts = [], isLoading, error, refetch } = useQuery<PracticeContext[]>({
    queryKey: ['practice-contexts'],
    queryFn: () => practiceService.getContexts(),
    staleTime: 5 * 60 * 1000,
    gcTime: 15 * 60 * 1000,
  })

  const grouped: GroupedContexts = useMemo(() => ({
    level0: contexts.filter((c) => c.level === 0),
    level1: contexts.filter((c) => c.level === 1),
    level2: contexts.filter((c) => c.level === 2),
  }), [contexts])

  const allOptions: ContextOption[] = useMemo(() => contexts.map((c) => {
    const enLabel = c.name_en || c.name || c.code
    const viLabel = c.name_vi || enLabel
    return {
      value: c._id,
      label: enLabel,
      labelVi: viLabel,
      level: c.level,
      parentId: c.parent_id,
    }
  }), [contexts])

  const contextById = useMemo(() => {
    const map = new Map<string, PracticeContext>()
    for (const c of contexts) map.set(c._id, c)
    return map
  }, [contexts])

  const childrenOptionsByParent = useMemo(() => {
    const map = new Map<string, ContextOption[]>()
    for (const opt of allOptions) {
      if (!opt.parentId) continue
      const list = map.get(opt.parentId)
      if (list) list.push(opt)
      else map.set(opt.parentId, [opt])
    }
    return map
  }, [allOptions])

  const getChildren = useCallback((parentId: string): ContextOption[] => {
    return childrenOptionsByParent.get(parentId) || []
  }, [childrenOptionsByParent])

  const getContextById = useCallback((id: string): PracticeContext | undefined => {
    return contextById.get(id)
  }, [contextById])

  const hierarchyOptions = useMemo(() => {
    const level1ByL0 = new Map<string, ContextOption[]>()
    for (const l1 of grouped.level1) {
      if (!l1.parent_id) continue
      const l1En = l1.name_en || l1.name || l1.code
      const l1Vi = l1.name_vi || l1En
      const item: ContextOption = {
        value: l1._id,
        label: l1En,
        labelVi: l1Vi,
        level: 1,
        parentId: l1.parent_id,
      }
      const list = level1ByL0.get(l1.parent_id)
      if (list) list.push(item)
      else level1ByL0.set(l1.parent_id, [item])
    }

    const level2ByL1 = new Map<string, ContextOption[]>()
    for (const l2 of grouped.level2) {
      const parentId = l2.parent_id || ''
      const enLabel = l2.name_en || l2.name || l2.code
      const viLabel = l2.name_vi || enLabel
      const item: ContextOption = {
        value: l2._id,
        label: enLabel,
        labelVi: viLabel,
        level: 2,
        parentId: l2.parent_id,
      }
      const list = level2ByL1.get(parentId)
      if (list) list.push(item)
      else level2ByL1.set(parentId, [item])
    }

    return grouped.level0.map((l0) => {
      const level1Options = level1ByL0.get(l0._id) || []
      const level2Map = new Map<string, ContextOption[]>()
      for (const l1 of level1Options) {
        const l2List = level2ByL1.get(l1.value)
        if (l2List && l2List.length > 0) {
          level2Map.set(l1.value, l2List)
        }
      }

      const l0En = l0.name_en || l0.name || l0.code
      const l0Vi = l0.name_vi || l0En

      return {
        level0: {
          value: l0._id,
          label: l0En,
          labelVi: l0Vi,
          level: 0,
        },
        level1Options,
        level2ByParent: level2Map,
      }
    })
  }, [grouped])

  return {
    contexts,
    grouped,
    allOptions,
    hierarchyOptions,
    getChildren,
    getContextById,
    isLoading,
    error,
    refetch,
  }
}

export function usePracticeContextsAdmin(options?: { status?: string; include_disabled?: boolean }) {
  const { include_disabled = true, status } = options || {}
  const queryClient = useQueryClient()

  const query = useQuery<PracticeContext[]>({
    queryKey: ['practice-contexts-admin', { status, include_disabled }],
    queryFn: () => practiceService.getContexts({ include_disabled, status }),
    staleTime: 2 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  })

  const createMutation = useMutation({
    mutationFn: (payload: CreatePracticeContextPayload) => practiceService.createContext(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['practice-contexts-admin'] })
      queryClient.invalidateQueries({ queryKey: ['practice-contexts'] })
    },
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdatePracticeContextPayload }) =>
      practiceService.updateContext(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['practice-contexts-admin'] })
      queryClient.invalidateQueries({ queryKey: ['practice-contexts'] })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => practiceService.deleteContext(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['practice-contexts-admin'] })
      queryClient.invalidateQueries({ queryKey: ['practice-contexts'] })
    },
  })

  const reorderMutation = useMutation({
    mutationFn: (items: { id: string; sort_order: number }[]) => practiceService.reorderContexts(items),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['practice-contexts-admin'] })
      queryClient.invalidateQueries({ queryKey: ['practice-contexts'] })
    },
  })

  return {
    ...query,
    contexts: query.data || [],
    createContext: createMutation,
    updateContext: updateMutation,
    deleteContext: deleteMutation,
    reorderContexts: reorderMutation,
  }
}

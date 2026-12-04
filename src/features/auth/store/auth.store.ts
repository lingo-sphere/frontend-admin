// Store quản lý trạng thái phiên đăng nhập, quyền hạn và thông tin quản trị viên
interface StoreApi<T> {
  getState: () => T
  getInitialState: () => T
  setState: (updater: Partial<T> | ((state: T) => Partial<T>)) => void
  subscribe: (listener: () => void) => () => void
}

function createStore<T>() {
  return (
    initializer: (
      set: (updater: Partial<T> | ((state: T) => Partial<T>)) => void,
      get: () => T,
    ) => T,
  ): StoreApi<T> => {
    let state: T
    const listeners = new Set<() => void>()
    const getState = () => state
    const setState = (updater: Partial<T> | ((state: T) => Partial<T>)) => {
      const next = typeof updater === 'function' ? updater(state) : updater
      state = { ...state, ...next }
      listeners.forEach((listener) => listener())
    }
    const subscribe = (listener: () => void) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    }
    state = initializer(setState, getState)
    const initialState = state
    return {
      getState,
      getInitialState: () => initialState,
      setState,
      subscribe,
    }
  }
}

import { useSyncExternalStore } from 'react'
import { advanceAuthSession, getAuthSessionRevision } from '@/features/auth/helpers/auth.session'
import {
  authService,
  type LoginCredentials,
} from '@/features/auth/services/auth.service'
import { userService } from '@/features/users/services/user.service'
import { ApiRequestError } from '@/services/api.client'
import { queryClient } from '@/config/query.config'
import { storage, STORAGE_KEYS } from '@/lib/storage'
import type { AuthUser, PermissionItem, UserProfile } from '@/types/api.types'

interface AuthState {
  user: AuthUser | null
  profile: UserProfile | null
  token: string | null
  permissions: PermissionItem[]
  isAuthenticated: boolean
  isLoading: boolean
  error: string | null
  login: (credentials: LoginCredentials) => Promise<boolean>
  logout: () => Promise<void>
  clearLocalSession: () => void
  fetchCurrentUser: () => Promise<void>
  refreshPermissions: (force?: boolean) => Promise<void>
  updateProfile: (data: Partial<UserProfile>) => Promise<UserProfile>
  initAuth: () => Promise<void>
  hasPermission: (method: string, apiPath: string) => boolean
  hasModulePermission: (module: string) => boolean
}

const matchPermissionTemplate = (pattern: string, path: string): boolean => {
  if (!pattern || !path) return false
  if (pattern === path) return true
  const cleanPattern = pattern.replace(/\/+$/, '')
  const cleanPath = path.replace(/\/+$/, '')
  if (cleanPattern === cleanPath) return true
  const segments = cleanPattern.split('/')
  const targetSegments = cleanPath.split('/')
  return (
    segments.length === targetSegments.length &&
    segments.every(
      (segment, index) =>
        segment === targetSegments[index] ||
        (segment.startsWith(':') && targetSegments[index].startsWith(':')),
    )
  )
}

const getStoredToken = (): string | null => {
  return (
    storage.get<string>(STORAGE_KEYS.ACCESS_TOKEN) ||
    storage.session.get<string>(STORAGE_KEYS.ACCESS_TOKEN) ||
    storage.cookie.get(STORAGE_KEYS.ACCESS_TOKEN)
  )
}

const hasRefreshToken = (): boolean => {
  return Boolean(
    storage.cookie.get(STORAGE_KEYS.REFRESH_TOKEN) ||
      storage.get<string>(STORAGE_KEYS.REFRESH_TOKEN) ||
      storage.session.get<string>(STORAGE_KEYS.REFRESH_TOKEN),
  )
}

const RESIDUAL_ADMIN_STORAGE_KEYS = [
  STORAGE_KEYS.ACTIVE_STUDENT_PROGRESS,
  STORAGE_KEYS.ACTIVE_EXAM,
  'lingosphere_admin_vocab_import_history',
]

const clearStoredAdminAuth = (): void => {
  storage.remove(STORAGE_KEYS.ACCESS_TOKEN)
  storage.remove(STORAGE_KEYS.REFRESH_TOKEN)
  storage.remove(STORAGE_KEYS.USER)
  storage.session.remove(STORAGE_KEYS.ACCESS_TOKEN)
  storage.session.remove(STORAGE_KEYS.REFRESH_TOKEN)
  storage.session.remove(STORAGE_KEYS.USER)
  storage.cookie.remove(STORAGE_KEYS.ACCESS_TOKEN)
  storage.cookie.remove(STORAGE_KEYS.REFRESH_TOKEN)
  storage.cookie.remove(STORAGE_KEYS.USER)
  for (const key of RESIDUAL_ADMIN_STORAGE_KEYS) {
    storage.remove(key)
    storage.session.remove(key)
  }
}

const serializePermissions = (perms: PermissionItem[]): string => {
  return perms
    .map(
      (p) =>
        `${(p.method || 'GET').toUpperCase()}:${(p.api_path || '').trim()}:${(p.module || '').toUpperCase()}`,
    )
    .sort()
    .join('|')
}


let lastPermissionRefreshAt = 0
let inFlightPermissionRefresh: Promise<void> | null = null

const getStoredUser = (): AuthUser | null => {
  const user =
    storage.get<AuthUser>(STORAGE_KEYS.USER) ||
    storage.session.get<AuthUser>(STORAGE_KEYS.USER)
  if (user) {
    const role = (user.role || '').toUpperCase()
    if (role !== 'ADMIN' && role !== 'INSTRUCTOR') {
      return null
    }
  }
  return user
}

export const authStore = createStore<AuthState>()((set, get) => ({
  user: getStoredUser(),
  profile: null,
  token: getStoredToken(),
  permissions: getStoredUser()?.permissions || [],
  isAuthenticated: false,
  isLoading: false,
  error: null,

  hasPermission: (method: string, apiPath: string) => {
    const { user, profile, permissions } = get()
    const role = (user?.role || profile?.role || '').toUpperCase()
    if (role === 'ADMIN') return true

    const targetMethod = method.toUpperCase()
    return permissions.some((p) => {
      const methodMatches = (p.method || 'GET').toUpperCase() === targetMethod
      const pathMatches = matchPermissionTemplate(p.api_path, apiPath)
      return methodMatches && pathMatches
    })
  },

  hasModulePermission: (module: string) => {
    const { user, profile, permissions } = get()
    const role = (user?.role || profile?.role || '').toUpperCase()
    if (role === 'ADMIN') return true

    const targetModule = module.toUpperCase()
    return permissions.some((p) => p.module?.toUpperCase() === targetModule)
  },

  login: async (credentials: LoginCredentials) => {
    const revision = advanceAuthSession()
    inFlightPermissionRefresh = null
    lastPermissionRefreshAt = 0
    set({
      isLoading: true,
      error: null,
      user: null,
      profile: null,
      permissions: [],
      isAuthenticated: false,
    })
    try {
      const res = await authService.login(credentials)
      if (revision !== getAuthSessionRevision()) return false
      const { user, access_token, refresh_token } = res
      const role = (user?.role || '').toUpperCase()
      if (role !== 'ADMIN' && role !== 'INSTRUCTOR') {
        throw new Error(
          'Tài khoản học viên (USER/LEARNER) không có quyền truy cập trang quản trị Admin.',
        )
      }

      const permissions: PermissionItem[] = user.permissions || []

      const updatedUser: AuthUser = { ...user, permissions }

      queryClient.clear()

      const isRemember = credentials.rememberMe !== false
      const primaryStorage = isRemember ? storage : storage.session
      const secondaryStorage = isRemember ? storage.session : storage

      secondaryStorage.remove(STORAGE_KEYS.ACCESS_TOKEN)
      secondaryStorage.remove(STORAGE_KEYS.REFRESH_TOKEN)
      secondaryStorage.remove(STORAGE_KEYS.USER)

      primaryStorage.set(STORAGE_KEYS.ACCESS_TOKEN, access_token)
      primaryStorage.remove(STORAGE_KEYS.REFRESH_TOKEN)
      if (refresh_token) {
        storage.cookie.set(STORAGE_KEYS.REFRESH_TOKEN, refresh_token, {
          days: 7,
        })
      }
      primaryStorage.set(STORAGE_KEYS.USER, updatedUser)

      set({
        user: updatedUser,
        token: access_token,
        permissions,
        isAuthenticated: true,
        isLoading: false,
        error: null,
      })

      try {
        const profile = await userService.getMyProfile()
        if (revision === getAuthSessionRevision()) set({ profile })
      } catch (profileErr) {
        console.warn('Could not fetch user profile immediately:', profileErr)
      }

      return true
    } catch (err: unknown) {
      if (revision !== getAuthSessionRevision()) return false
      const msg =
        err instanceof Error ? err.message : 'Đăng nhập không thành công'
      set({ isLoading: false, error: msg })
      throw err
    }
  },

  logout: async () => {
    const revision = advanceAuthSession()
    inFlightPermissionRefresh = null
    lastPermissionRefreshAt = 0
    set({ isLoading: true })
    try {
      await authService.logout()
    } catch (err) {
      console.warn('Logout error (clearing local session anyway):', err)
    } finally {
      if (revision === getAuthSessionRevision()) {
        clearStoredAdminAuth()
        queryClient.clear()
        set({
          user: null,
          profile: null,
          token: null,
          permissions: [],
          isAuthenticated: false,
          isLoading: false,
          error: null,
        })
      }
    }
  },

  clearLocalSession: () => {
    advanceAuthSession()
    inFlightPermissionRefresh = null
    lastPermissionRefreshAt = 0
    clearStoredAdminAuth()
    queryClient.clear()
    set({
      user: null,
      profile: null,
      token: null,
      permissions: [],
      isAuthenticated: false,
      isLoading: false,
      error: null,
    })
  },

  fetchCurrentUser: async () => {
    const revision = getAuthSessionRevision()
    const token = get().token || getStoredToken()
    if (!token && !hasRefreshToken()) return

    try {
      const user = await authService.getMe()
      if (revision !== getAuthSessionRevision()) return
      const role = (user?.role || '').toUpperCase()
      if (role !== 'ADMIN' && role !== 'INSTRUCTOR') {
        await get().logout()
        return
      }
      let profile: UserProfile | null = null
      try {
        profile = await userService.getMyProfile()
      } catch (profileErr) {
        console.warn(
          'Profile not found or not yet created, skipping profile load:',
          profileErr,
        )
      }

      if (revision !== getAuthSessionRevision()) return
      const permissions: PermissionItem[] = user.permissions || []

      const updatedUser: AuthUser = { ...user, permissions }

      if (storage.has(STORAGE_KEYS.USER)) {
        storage.set(STORAGE_KEYS.USER, updatedUser)
      } else {
        storage.session.set(STORAGE_KEYS.USER, updatedUser)
      }

      set({
        user: updatedUser,
        profile,
        token: getStoredToken(),
        permissions,
        isAuthenticated: true,
      })
    } catch (err: unknown) {
      if (revision !== getAuthSessionRevision()) return
      const isAuthFailure =
        err instanceof ApiRequestError &&
        (err.status === 401 || err.status === 403)
      if (isAuthFailure || (!getStoredToken() && !hasRefreshToken())) {
        get().clearLocalSession()
      } else {
        set({
          user: null,
          profile: null,
          permissions: [],
          isAuthenticated: false,
        })
      }
    }
  },

  refreshPermissions: async (force = false) => {
    const state = get()
    if (!state.isAuthenticated) return
    const revision = getAuthSessionRevision()
    const now = Date.now()
    if (!force && now - lastPermissionRefreshAt < 15000) return
    if (inFlightPermissionRefresh) return inFlightPermissionRefresh

    inFlightPermissionRefresh = (async () => {
      try {
        lastPermissionRefreshAt = Date.now()
        const latestUser = await authService.getMe()
        if (
          revision !== getAuthSessionRevision() ||
          get().user?.user_id !== state.user?.user_id
        )
          return
        const role = (latestUser?.role || '').toUpperCase()
        if (role !== 'ADMIN' && role !== 'INSTRUCTOR') {
          await get().logout()
          return
        }

        const latestPermissions: PermissionItem[] = latestUser.permissions || []

        const prevRole = (get().user?.role || '').toUpperCase()
        const prevSig = serializePermissions(get().permissions)
        const nextSig = serializePermissions(latestPermissions)
        const updatedUser: AuthUser = {
          ...latestUser,
          permissions: latestPermissions,
        }

        if (storage.has(STORAGE_KEYS.USER)) {
          storage.set(STORAGE_KEYS.USER, updatedUser)
        } else {
          storage.session.set(STORAGE_KEYS.USER, updatedUser)
        }

        set({
          user: updatedUser,
          permissions: latestPermissions,
        })
        if (prevRole !== role || prevSig !== nextSig) {
          queryClient.invalidateQueries()
        }
      } catch (err: unknown) {
        if (revision !== getAuthSessionRevision()) return
        if (
          err instanceof ApiRequestError &&
          (err.status === 401 || err.status === 403)
        ) {
          get().clearLocalSession()
        } else {
          set({
            permissions: [],
            user: null,
            profile: null,
            isAuthenticated: false,
          })
          queryClient.clear()
        }
      } finally {
        if (revision === getAuthSessionRevision()) inFlightPermissionRefresh = null
      }
    })()

    return inFlightPermissionRefresh
  },

  updateProfile: async (data: Partial<UserProfile>) => {
    const revision = getAuthSessionRevision()
    const updated = await userService.updateMyProfile(data)
    if (revision === getAuthSessionRevision()) set({ profile: updated })
    return updated
  },

  initAuth: async () => {
    const token = getStoredToken()
    if (token || hasRefreshToken()) {
      set({ token })
      await get().fetchCurrentUser()
    } else {
      get().clearLocalSession()
    }
  },
}))

if (typeof window !== 'undefined') {
  window.addEventListener('lingosphere:unauthorized', () => {
    authStore.getState().clearLocalSession()
  })
  window.addEventListener('lingosphere:token_refreshed', (e: Event) => {
    const customEvent = e as CustomEvent<{ accessToken?: string }>
    const nextToken = customEvent.detail?.accessToken || getStoredToken()
    if (nextToken) {
      authStore.setState({ token: nextToken })
      void authStore.getState().refreshPermissions(true)
    }
  })
  window.addEventListener('lingosphere:permissions_stale', () => {
    void authStore.getState().refreshPermissions(true)
  })
}

export function useAuthStore<T>(selector: (state: AuthState) => T): T {
  return useSyncExternalStore(
    authStore.subscribe,
    () => selector(authStore.getState()),
    () => selector(authStore.getInitialState()),
  )
}

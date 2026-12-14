// Service API client gọi backend cho chức năng quản trị viên hỗ trợ đa ngôn ngữ và làm mới token an toàn.
import axios, { AxiosError, type AxiosInstance, type InternalAxiosRequestConfig } from 'axios'
import i18n from '@/i18n/i18n'
import { API_CONFIG } from '@/config/api.config'
import { storage, STORAGE_KEYS } from '@/lib/storage'
import { coordinateTokenRefresh } from '@/lib/refresh-lock'
import { getAuthSessionRevision } from '@/features/auth/helpers/auth.session'
import type { ApiResponse } from '@/types/api.types'
import type { ZodType } from 'zod'
import { tUi } from '@/i18n/ui.text'

export interface ApiFieldError { path: (string | number)[]; messages: string[] }
interface AdminRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean
  adminSessionRevision?: number
}
export class ApiRequestError extends Error {
  constructor(message: string, public readonly status?: number, public readonly fieldErrors: ApiFieldError[] = []) { super(message); this.name = 'ApiRequestError' }
}

function readStoredAdminAccessToken(): string | null {
  return (
    storage.get<string>(STORAGE_KEYS.ACCESS_TOKEN) ||
    storage.session.get<string>(STORAGE_KEYS.ACCESS_TOKEN) ||
    storage.cookie.get(STORAGE_KEYS.ACCESS_TOKEN)
  )
}

function clearAllAdminTokens(): void {
  storage.remove(STORAGE_KEYS.ACCESS_TOKEN)
  storage.remove(STORAGE_KEYS.REFRESH_TOKEN)
  storage.remove(STORAGE_KEYS.USER)
  storage.session.remove(STORAGE_KEYS.ACCESS_TOKEN)
  storage.session.remove(STORAGE_KEYS.REFRESH_TOKEN)
  storage.session.remove(STORAGE_KEYS.USER)
  storage.cookie.remove(STORAGE_KEYS.ACCESS_TOKEN)
  storage.cookie.remove(STORAGE_KEYS.REFRESH_TOKEN)
  storage.cookie.remove(STORAGE_KEYS.USER)
}

function isAccountBlockedMessage(message: string): boolean {
  const lower = message.toLowerCase()
  return (
    lower.includes('không còn hoạt động') ||
    lower.includes('bị tạm khóa') ||
    lower.includes('bị khóa') ||
    lower.includes('account blocked')
  )
}

function isKickoutMessage(message: string): boolean {
  const lower = message.toLowerCase()
  return (
    lower.includes('thiết bị khác') ||
    lower.includes('đăng nhập trên một thiết bị') ||
    isAccountBlockedMessage(message)
  )
}

function extractRefreshErrorInfo(error: unknown): { status?: number; message: string } {
  if (error instanceof ApiRequestError) {
    return { status: error.status, message: error.message }
  }
  if (axios.isAxiosError<{ message?: string | string[]; error?: string }>(error)) {
    const rawMsg = error.response?.data?.message ?? error.response?.data?.error ?? error.message
    return {
      status: error.response?.status,
      message: Array.isArray(rawMsg) ? rawMsg.join(', ') : String(rawMsg || ''),
    }
  }
  return {
    message: error instanceof Error ? error.message : '',
  }
}

export const apiClient: AxiosInstance = axios.create({
  baseURL: API_CONFIG.BASE_URL,
  timeout: API_CONFIG.TIMEOUT,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    'x-client-app': 'admin',
  },
})

apiClient.interceptors.request.use(
  (config: AdminRequestConfig) => {
    if (config.adminSessionRevision === undefined) config.adminSessionRevision = getAuthSessionRevision()
    if (config.adminSessionRevision !== getAuthSessionRevision()) throw new ApiRequestError(tUi('Phiên đăng nhập đã thay đổi'))
    const token = readStoredAdminAccessToken()
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`
    }
    if (config.headers && !config.headers['x-correlation-id']) {
      config.headers['x-correlation-id'] = `trace_adm_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`
    }
    return config
  },
  (error) => Promise.reject(error),
)

const refreshingRevisions = new Set<number>()
let failedQueue: Array<{
  revision: number
  resolve: (token: string) => void
  reject: (error: unknown) => void
}> = []

const processQueue = (error: unknown, token: string | null, revision: number) => {
  failedQueue.forEach((prom) => {
    if (prom.revision !== revision) return
    if (error) {
      prom.reject(error)
    } else if (token) {
      prom.resolve(token)
    }
  })
  failedQueue = failedQueue.filter(prom => prom.revision !== revision)
}

apiClient.interceptors.response.use(
  (response) => {
    const config: AdminRequestConfig = response.config
    if (config.adminSessionRevision !== getAuthSessionRevision()) throw new ApiRequestError(tUi('Phiên đăng nhập đã thay đổi'))
    return response
  },
  async (error: AxiosError<{ message?: string | string[]; error?: string; statusCode?: number; field_errors?: unknown }>) => {
    const originalRequest = error.config as AdminRequestConfig | undefined
    const revision = originalRequest?.adminSessionRevision ?? getAuthSessionRevision()
    if (revision !== getAuthSessionRevision()) return Promise.reject(new ApiRequestError(tUi('Phiên đăng nhập đã thay đổi')))

    if (error.response?.status === 401 && originalRequest) {
      const rawMsg = error.response.data?.message || error.response.data?.error
      const errorMsg = Array.isArray(rawMsg) ? rawMsg.join(', ') : (rawMsg || '')
      const isKickout = isKickoutMessage(errorMsg)

      const isAuthEndpoint =
        originalRequest.url?.includes(API_CONFIG.ENDPOINTS.AUTH.LOGIN) ||
        originalRequest.url?.includes(API_CONFIG.ENDPOINTS.AUTH.REGISTER) ||
        originalRequest.url?.includes(API_CONFIG.ENDPOINTS.AUTH.FORGOT_PASSWORD) ||
        originalRequest.url?.includes(API_CONFIG.ENDPOINTS.AUTH.RESET_PASSWORD) ||
        originalRequest.url?.includes(API_CONFIG.ENDPOINTS.AUTH.REFRESH_TOKEN) ||
        originalRequest.url?.includes('/auth/login') ||
        originalRequest.url?.includes('/auth/register') ||
        originalRequest.url?.includes('/auth/refresh')

      if (isKickout) {
        clearAllAdminTokens()
        const isBlocked = isAccountBlockedMessage(errorMsg)
        const resolvedMsg = isBlocked
          ? tUi('Tài khoản của bạn đã bị tạm khóa bởi Quản trị viên. Bạn đã bị đăng xuất.')
          : errorMsg || tUi('Phiên đăng nhập đã bị đăng xuất từ thiết bị khác')
        if (typeof window !== 'undefined') {
          window.dispatchEvent(
            new CustomEvent('lingosphere:session_terminated', {
              detail: {
                message: resolvedMsg,
                reason: isBlocked ? 'ACCOUNT_BLOCKED' : 'OTHER_DEVICE',
              },
            }),
          )
        }
        return Promise.reject(new ApiRequestError(resolvedMsg, 401))
      }

      if (isAuthEndpoint) {
        return Promise.reject(new ApiRequestError(errorMsg || tUi('Email hoặc mật khẩu không chính xác. Vui lòng kiểm tra lại!'), 401))
      }

      const existingAccessToken = readStoredAdminAccessToken()
      const existingRefreshToken = storage.get(STORAGE_KEYS.REFRESH_TOKEN) || storage.session.get(STORAGE_KEYS.REFRESH_TOKEN) || storage.cookie.get(STORAGE_KEYS.REFRESH_TOKEN)

      if (!existingAccessToken && !existingRefreshToken) {
        return Promise.reject(new ApiRequestError(errorMsg || i18n.t('auth.loginFailed'), 401))
      }

      if (!originalRequest._retry) {
        if (refreshingRevisions.has(revision)) {
          return new Promise<string>((resolve, reject) => {
            failedQueue.push({ resolve, reject, revision })
          })
            .then((token) => {
              if (revision !== getAuthSessionRevision()) throw new ApiRequestError(tUi('Phiên đăng nhập đã thay đổi'))
              if (originalRequest.headers) {
                originalRequest.headers.Authorization = `Bearer ${token}`
              }
              return apiClient(originalRequest)
            })
            .catch((err) => Promise.reject(err))
        }

        originalRequest._retry = true
        refreshingRevisions.add(revision)

        const authHeader = originalRequest.headers?.Authorization
        const failedAccessToken =
          typeof authHeader === 'string' && authHeader.startsWith('Bearer ')
            ? authHeader.slice(7)
            : null

        try {
          const newAccessToken = await coordinateTokenRefresh(
            'lingosphere_admin_token_refresh',
            failedAccessToken,
            readStoredAdminAccessToken,
            async () => {
              if (revision !== getAuthSessionRevision()) throw new ApiRequestError(tUi('Phiên đăng nhập đã thay đổi'))
              const storedRefreshToken = storage.cookie.get(STORAGE_KEYS.REFRESH_TOKEN)
              const refreshHeaders: Record<string, string> = {
                'x-client-app': 'admin',
              }
              if (storedRefreshToken) {
                refreshHeaders['x-refresh-token'] = storedRefreshToken
              }

              const res = await axios.post<ApiResponse<{ access_token: string; refresh_token?: string }>>(
                `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.AUTH.REFRESH_TOKEN}`,
                {},
                {
                  headers: refreshHeaders,
                  withCredentials: true,
                },
              )
              if (revision !== getAuthSessionRevision()) throw new ApiRequestError(tUi('Phiên đăng nhập đã thay đổi'))

              const responseData = res.data as unknown as {
                data?: { access_token?: string; refresh_token?: string }
                access_token?: string
                refresh_token?: string
              }
              const tokenPayload = responseData?.data || responseData
              const freshAccessToken = tokenPayload?.access_token
              const freshRefreshToken = tokenPayload?.refresh_token

              if (!freshAccessToken) {
                return null
              }

              const isRemember =
                storage.has(STORAGE_KEYS.ACCESS_TOKEN) ||
                storage.has(STORAGE_KEYS.USER) ||
                (!storage.session.has(STORAGE_KEYS.ACCESS_TOKEN) && !storage.session.has(STORAGE_KEYS.USER))

              if (isRemember) {
                storage.set(STORAGE_KEYS.ACCESS_TOKEN, freshAccessToken)
              } else {
                storage.session.set(STORAGE_KEYS.ACCESS_TOKEN, freshAccessToken)
              }

              if (freshRefreshToken) {
                if (isRemember) {
                  storage.cookie.set(STORAGE_KEYS.REFRESH_TOKEN, freshRefreshToken, { days: 7 })
                } else {
                  storage.cookie.set(STORAGE_KEYS.REFRESH_TOKEN, freshRefreshToken)
                }
                storage.remove(STORAGE_KEYS.REFRESH_TOKEN)
                storage.session.remove(STORAGE_KEYS.REFRESH_TOKEN)
              }

              if (typeof window !== 'undefined') {
                window.dispatchEvent(
                  new CustomEvent('lingosphere:token_refreshed', { detail: { accessToken: freshAccessToken } }),
                )
              }

              return freshAccessToken
            },
          )
          if (revision !== getAuthSessionRevision()) throw new ApiRequestError(tUi('Phiên đăng nhập đã thay đổi'))

          if (newAccessToken) {
            if (originalRequest.headers) {
              originalRequest.headers.Authorization = `Bearer ${newAccessToken}`
            }

            processQueue(null, newAccessToken, revision)
            return apiClient(originalRequest)
          } else {
            throw new ApiRequestError('Invalid token response structure', 401)
          }
        } catch (refreshError: unknown) {
          if (revision !== getAuthSessionRevision()) {
            processQueue(refreshError, null, revision)
            return Promise.reject(refreshError)
          }
          const { status: refreshStatus, message: refreshMsg } = extractRefreshErrorInfo(refreshError)

          if (isKickoutMessage(refreshMsg)) {
            const isBlocked = isAccountBlockedMessage(refreshMsg)
            const kickoutErr = new ApiRequestError(
              isBlocked
                ? tUi('Tài khoản của bạn đã bị tạm khóa bởi Quản trị viên. Bạn đã bị đăng xuất.')
                : refreshMsg || tUi('Tài khoản Quản trị vừa được đăng nhập trên một thiết bị khác. Bạn đã bị đăng xuất.'),
              401,
            )
            processQueue(kickoutErr, null, revision)
            clearAllAdminTokens()
            if (typeof window !== 'undefined') {
              window.dispatchEvent(
                new CustomEvent('lingosphere:session_terminated', {
                  detail: {
                    message: kickoutErr.message,
                    reason: isBlocked ? 'ACCOUNT_BLOCKED' : 'OTHER_DEVICE',
                  },
                }),
              )
            }
            return Promise.reject(kickoutErr)
          }

          if (refreshStatus === 401 || refreshStatus === 403) {
            const sessionExpiredError = new ApiRequestError(tUi('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.'), 401)
            processQueue(sessionExpiredError, null, revision)
            clearAllAdminTokens()
            if (typeof window !== 'undefined') {
              window.dispatchEvent(new CustomEvent('lingosphere:unauthorized'))
            }
            return Promise.reject(sessionExpiredError)
          }

          const transientError = new ApiRequestError(
            refreshMsg || i18n.t('errors.serverErrorDesc'),
            refreshStatus,
          )
          processQueue(transientError, null, revision)
          return Promise.reject(transientError)
        } finally {
          refreshingRevisions.delete(revision)
        }
      }
    }

    if (error.response?.status === 403 && typeof window !== 'undefined') {
      const reqUrl = originalRequest?.url || ''
      const isPermissionLookup =
        reqUrl.includes('/auth/me') ||
        reqUrl.includes('/auth/login') ||
        reqUrl.includes('/roles/')
      if (!isPermissionLookup) {
        window.dispatchEvent(new CustomEvent('lingosphere:permissions_stale'))
      }
    }

    const rawError = error.response?.data?.message || error.response?.data?.error || error.response?.data || error.message
    const rawStr = Array.isArray(rawError) ? rawError.join(', ') : String(rawError || '')

    let cleanMessage = rawStr
    if (
      !cleanMessage ||
      cleanMessage.includes('ECONNREFUSED') ||
      cleanMessage.includes('is unavailable') ||
      cleanMessage.includes('Network Error') ||
      cleanMessage.includes('Failed to fetch') ||
      cleanMessage.includes('ENOTFOUND')
    ) {
      cleanMessage = i18n.t('errors.serverErrorDesc')
    } else if (cleanMessage.includes('timeout') || cleanMessage.includes('ETIMEDOUT')) {
      cleanMessage = i18n.t('errors.serverErrorDesc')
    } else if (cleanMessage.includes('Internal server error') || cleanMessage.includes('Internal Server Error')) {
      cleanMessage = i18n.t('errors.serverErrorDesc')
    } else if (cleanMessage.includes('<!DOCTYPE') || cleanMessage.includes('<html')) {
      cleanMessage = i18n.t('errors.serverErrorDesc')
    } else if (cleanMessage.includes('Request failed with status code 401')) {
      cleanMessage = i18n.t('auth.loginFailed')
    } else if (cleanMessage.includes('Request failed with status code 403')) {
      cleanMessage = i18n.t('errors.forbiddenDesc')
    } else if (cleanMessage.includes('Request failed with status code 404')) {
      cleanMessage = i18n.t('errors.notFoundDesc')
    }

    const fields: unknown = error.response?.data?.field_errors
    const fieldErrors: ApiFieldError[] = Array.isArray(fields) ? fields.filter((field: unknown): field is ApiFieldError => {
      if (!field || typeof field !== 'object') return false
      const item = field as ApiFieldError
      return Array.isArray(item.path) && item.path.length > 0 && item.path.every(part => typeof part === 'string' || (typeof part === 'number' && Number.isInteger(part) && part >= 0)) && Array.isArray(item.messages) && item.messages.every(message => typeof message === 'string')
    }) : []
    return Promise.reject(new ApiRequestError(cleanMessage, error.response?.status, fieldErrors))
  },
)

function parseWithSchema<T>(data: unknown, schema?: ZodType<T>, endpoint = ''): T {
  if (!schema) return data as T
  let parsed = schema.safeParse(data)
  if (!parsed.success && data === '') {
    parsed = schema.safeParse(null)
  }
  if (!parsed.success) {
    const errorDetails = parsed.error.issues
      .map((issue) => `${issue.path.join('.') || 'root'}: ${issue.message}`)
      .join('; ')
    console.error(`[ZodValidationError] Endpoint ${endpoint}: ${errorDetails}`, parsed.error.issues)
    throw new Error(tUi('Dữ liệu từ máy chủ không đúng định dạng ({{v0}}): {{v1}}', { v0: endpoint, v1: errorDetails }))
  }
  return parsed.data
}

export const api = {
  async get<T>(url: string, params?: Record<string, unknown>, schema?: ZodType<T>): Promise<T> {
    const res = await apiClient.get<unknown>(url, { params })

    const responseData = res.data
    let raw: unknown

    if (Array.isArray(responseData)) {
      raw = responseData
    } else if (responseData && typeof responseData === 'object') {
      if ('items' in responseData && Array.isArray(responseData.items)) {
        raw = responseData
      } else if ('data' in responseData) {
        if (Array.isArray(responseData.data)) {
          raw = responseData.data
        } else {
          raw = responseData.data
        }
      } else {
        raw = responseData
      }
    } else {
      raw = responseData
    }

    return parseWithSchema<T>(raw as T, schema, url)
  },

  async post<T>(url: string, data?: unknown, schema?: ZodType<T>, options?: { timeout?: number }): Promise<T> {
    const res = await apiClient.post<ApiResponse<T> | T>(url, data, options)
    const raw = (res.data as ApiResponse<T>)?.data !== undefined ? (res.data as ApiResponse<T>).data : (res.data as T)
    return parseWithSchema<T>(raw, schema, url)
  },

  async put<T>(url: string, data?: unknown, schema?: ZodType<T>): Promise<T> {
    const res = await apiClient.put<ApiResponse<T> | T>(url, data)
    const raw = (res.data as ApiResponse<T>)?.data !== undefined ? (res.data as ApiResponse<T>).data : (res.data as T)
    return parseWithSchema<T>(raw, schema, url)
  },

  async patch<T>(url: string, data?: unknown, schema?: ZodType<T>): Promise<T> {
    const res = await apiClient.patch<ApiResponse<T> | T>(url, data)
    const raw = (res.data as ApiResponse<T>)?.data !== undefined ? (res.data as ApiResponse<T>).data : (res.data as T)
    return parseWithSchema<T>(raw, schema, url)
  },

  async delete<T>(url: string, schema?: ZodType<T>): Promise<T> {
    const res = await apiClient.delete<ApiResponse<T> | T>(url)
    const raw = (res.data as ApiResponse<T>)?.data !== undefined ? (res.data as ApiResponse<T>).data : (res.data as T)
    return parseWithSchema<T>(raw, schema, url)
  },

  async upload<T>(
    url: string,
    file: File,
    additionalData?: Record<string, string>,
    onProgress?: (percent: number, loaded: number, total: number) => void,
    schema?: ZodType<T>
  ): Promise<T> {
    const formData = new FormData()
    formData.append('file', file)
    if (additionalData) {
      Object.entries(additionalData).forEach(([k, v]) => formData.append(k, v))
    }
    const res = await apiClient.post<ApiResponse<T> | T>(url, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (progressEvent) => {
        const loaded = progressEvent.loaded
        const total = progressEvent.total || file.size
        if (total > 0) {
          const percent = Math.min(99, Math.round((loaded * 100) / total))
          onProgress?.(percent, loaded, total)
        }
      },
    })
    onProgress?.(100, file.size, file.size)
    const raw = (res.data as ApiResponse<T>)?.data !== undefined ? (res.data as ApiResponse<T>).data : (res.data as T)
    return parseWithSchema<T>(raw, schema, url)
  },
}

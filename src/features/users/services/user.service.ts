// Service xử lý các logic nghiệp vụ chính cho dịch vụ user.
import type { ZodType } from 'zod'
import { api } from '@/services/api.client'
import { API_CONFIG } from '@/config/api.config'
import type { PaginatedResult } from '@/types/api.types'
import {
  type UserProfile,
  type SubscriptionPlan,
  type SystemAnalyticsOverview,
  UserProfileSchema,
  PaginatedUserProfilesSchema,
  SystemAnalyticsOverviewSchema,
  SubscriptionPlanListSchema,
  SubscriptionPlanSchema,
} from '@/features/users/schemas/user.schema'

export type { UserProfile, SubscriptionPlan, SystemAnalyticsOverview }

export interface UserQueryParams {
  page?: number
  limit?: number
  search?: string
  role?: string
  staffOnly?: boolean
  status?: string
  plan?: string
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
}

export const userService = {
  async getAllUsers(params?: UserQueryParams): Promise<PaginatedResult<UserProfile>> {
    return api.get<PaginatedResult<UserProfile>>(
      API_CONFIG.ENDPOINTS.USERS.ADMIN_USERS,
      params as Record<string, unknown>,
      PaginatedUserProfilesSchema as unknown as ZodType<PaginatedResult<UserProfile>>
    )
  },

  async createAdminUser(data: { email: string; password?: string; full_name: string; role: string; status?: string }): Promise<UserProfile> {
    return api.post<UserProfile>(API_CONFIG.ENDPOINTS.USERS.CREATE_ADMIN_USER, data, UserProfileSchema)
  },

  async updateAdminUser(userId: string, data: Partial<{ email: string; password?: string; full_name: string; role: string; status?: string }>): Promise<UserProfile> {
    return api.post<UserProfile>(API_CONFIG.ENDPOINTS.USERS.UPDATE_ADMIN_USER(userId), data, UserProfileSchema)
  },

  async updateUserStatus(userId: string, status: 'ACTIVE' | 'BLOCKED' | 'SUSPENDED', reason?: string): Promise<{ message: string; user_id: string; status: string }> {
    return api.patch<{ message: string; user_id: string; status: string }>(
      API_CONFIG.ENDPOINTS.USERS.UPDATE_STATUS(userId),
      { status, reason },
    )
  },

  async updateUserSubscription(
    userId: string,
    planSlug: 'free' | 'vip-1-month' | 'vip-3-month' | 'vip-1-year' | 'vip-lifetime',
  ): Promise<{ user_id: string; is_premium: boolean; plan_slug: string; expires_at?: string | null }> {
    return api.patch<{ user_id: string; is_premium: boolean; plan_slug: string; expires_at?: string | null }>(
      API_CONFIG.ENDPOINTS.USERS.UPDATE_SUBSCRIPTION(userId),
      { plan_slug: planSlug },
    )
  },

  async resetLearnerData(userId: string): Promise<{ success: boolean; message: string }> {
    return api.post<{ success: boolean; message: string }>(
      API_CONFIG.ENDPOINTS.USERS.RESET_DATA(userId),
      {},
    )
  },

  async getSystemAnalytics(): Promise<SystemAnalyticsOverview> {
    return api.get<SystemAnalyticsOverview>(
      API_CONFIG.ENDPOINTS.USERS.ADMIN_ANALYTICS,
      undefined,
      SystemAnalyticsOverviewSchema
    )
  },

  async getMyProfile(): Promise<UserProfile> {
    const res = await api.get<{ profile?: UserProfile } | UserProfile>(
      API_CONFIG.ENDPOINTS.USERS.PROFILE
    )
    const raw = (res as { profile?: UserProfile })?.profile || (res as UserProfile)
    return UserProfileSchema.parse(raw)
  },

  async getProfileById(userId: string): Promise<UserProfile> {
    const res = await api.get<{ profile?: UserProfile } | UserProfile>(
      API_CONFIG.ENDPOINTS.USERS.PROFILE_BY_ID(userId)
    )
    const raw = (res as { profile?: UserProfile })?.profile || (res as UserProfile)
    return UserProfileSchema.parse(raw)
  },

  async updateMyProfile(data: Partial<UserProfile>): Promise<UserProfile> {
    return api.put<UserProfile>(API_CONFIG.ENDPOINTS.USERS.PROFILE, data, UserProfileSchema)
  },

  async getSubscriptionPlans(): Promise<SubscriptionPlan[]> {
    return api.get<SubscriptionPlan[]>(
      API_CONFIG.ENDPOINTS.USERS.SUBSCRIPTION_PLANS,
      undefined,
      SubscriptionPlanListSchema
    )
  },

  async createSubscriptionPlan(plan: Partial<SubscriptionPlan>): Promise<SubscriptionPlan> {
    return api.post<SubscriptionPlan>(
      API_CONFIG.ENDPOINTS.USERS.SUBSCRIPTION_PLANS,
      plan,
      SubscriptionPlanSchema
    )
  },

  async updateSubscriptionPlan(id: string, plan: Partial<SubscriptionPlan>): Promise<SubscriptionPlan> {
    return api.put<SubscriptionPlan>(
      API_CONFIG.ENDPOINTS.USERS.SUBSCRIPTION_PLAN_BY_ID(id),
      plan,
      SubscriptionPlanSchema
    )
  },
}

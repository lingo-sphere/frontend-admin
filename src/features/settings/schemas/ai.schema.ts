// Schema Zod cho cấu hình mô hình AI và hạn mức AI học viên.
import { z } from 'zod'

export const AiModelItemSchema = z.object({
  model_name: z.string(),
  provider: z.string(),
  is_active: z.boolean(),
}).passthrough()

export const AiModelListSchema = z.array(AiModelItemSchema)

export const AiProviderConfigSchema = z.object({
  primary_provider: z.string(),
  fallback_provider: z.string(),
  gemini_model: z.string().optional(),
  groq_model: z.string().optional(),
  updated_at: z.string().optional().nullable(),
  updated_by: z.string().optional().nullable(),
}).passthrough()

const DailyQuotaBucketSchema = z.object({
  used: z.number(),
  limit: z.number().nullable().optional(),
  remaining: z.number().nullable().optional(),
  is_unlimited: z.boolean(),
})

export const FreeTierAiLimitsSchema = z.object({
  chat_quota_daily: z.number().default(5),
  translation_quota_daily: z.number().default(5),
  speaking_quota_daily: z.number().default(5),
  writing_quota_daily: z.number().default(5),
  listening_quota_daily: z.number().default(5),
  reading_quota_daily: z.number().default(5),
  grammar_quota_daily: z.number().default(5),
  ipa_quota_daily: z.number().default(5),
  diagnosis_quota_daily: z.number().default(3),
  chat_messages_limit: z.number().default(30),
  context_token_limit: z.number().default(1000),
  translation_quota_monthly: z.number().default(5),
  evaluation_quota_monthly: z.number().default(15),
  free_owned_decks_limit: z.number().default(2),
  free_saved_decks_limit: z.number().default(3),
}).passthrough()

export const UserAiQuotaStatusSchema = z.object({
  user_id: z.string(),
  is_premium: z.boolean(),
  plan_type: z.string(),
  period: z.string().optional(),
  chat: DailyQuotaBucketSchema,
  translation: DailyQuotaBucketSchema,
  evaluation: DailyQuotaBucketSchema.optional(),
  practice_speaking: DailyQuotaBucketSchema.optional(),
  practice_writing: DailyQuotaBucketSchema.optional(),
  reading_explanation: DailyQuotaBucketSchema.optional(),
  diagnosis: DailyQuotaBucketSchema.optional(),
  practice_limits: z.object({
    LISTENING: DailyQuotaBucketSchema.optional(),
    READING: DailyQuotaBucketSchema.optional(),
    GRAMMAR: DailyQuotaBucketSchema.optional(),
    IPA: DailyQuotaBucketSchema.optional(),
  }).optional(),
  vocab_decks: z.object({
    owned_limit: z.number().nullable().optional(),
    saved_limit: z.number().nullable().optional(),
    is_unlimited: z.boolean().optional(),
  }).optional(),
  context_token_limit: z.number(),
}).passthrough()

export type AiModelItem = z.infer<typeof AiModelItemSchema>
export type AiProviderConfig = z.infer<typeof AiProviderConfigSchema>
export type FreeTierAiLimits = z.infer<typeof FreeTierAiLimitsSchema>
export type UserAiQuotaStatus = z.infer<typeof UserAiQuotaStatusSchema>

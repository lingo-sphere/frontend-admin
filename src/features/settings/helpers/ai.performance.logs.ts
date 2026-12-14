import { uiLocale } from '@/i18n/ui.text'
export type PerformanceStage = { stage_id: string; parent_id?: string; name: string; kind: string; duration_ms: number | null; status: string; model?: string; http_status?: number; error_code?: string; input_tokens?: number; output_tokens?: number; cost_usd?: number; tokens_estimated?: boolean; cost_estimated?: boolean }
export type PerformanceRow = {
  execution_id: string; trace_id: string; created_at: string; completed_at: string; scope: string; source_service: string; skill: string; operation: string;
  user_id?: string; source_id?: string; exercise_id?: string; user_pseudonym?: string; source_pseudonym?: string; exercise_pseudonym?: string;
  duration_ms: number; status: string; error_code?: string; ai_called: boolean; stages: PerformanceStage[]; stages_dropped?: number;
  quality?: { prompt_version?: string; grading_version?: string; cache_hit?: boolean; score?: number; raw_score?: number; max_score?: number; task_outcome?: string; image_input?: string;
    audio_duration_seconds?: number; rubric_weights?: Record<string,number|null>; criteria_scores?: Record<string,number|null>;
    confidence?: { grading_probability: null; asr_mean?: number | null; asr_min?: number | null; asr_samples: number; task_verified?: boolean | null; transcription_warning_count?: number | null };
    teacher_pair?: { ai_score: number; teacher_score: number; independent: boolean } }
  input_metrics?: { task_definition_sha256?: string; text_word_count?: number | null; audio_bytes?: number | null; submitted_audio_count?: number | null; question_count?: number | null; exercise_type?: string; grading_standard?: string; level?: string }; metrics?: Record<string,unknown>;
}
export type PerformanceSummary = { n: number; measured_duration_n: number; success_rate: number | null; failed: number; cache_hits: number; ai_called: number;
  mean_ms: number | null; median_ms: number | null; p95_ms: number | null; mean_ci95_ms: [number,number] | null; provider_http_attempts: number; failed_http_attempts: number;
  input_tokens: number; output_tokens: number; cost_usd: number; teacher_agreement: { reviewed_pairs: number; independent_pairs: number; observational_mae: number | null; mae: number | null; rmse: number | null; ai_minus_teacher_bias: number | null } }
export type PerformanceResponse = { items: PerformanceRow[]; total: number; summary: PerformanceSummary; groups: Array<PerformanceSummary & { group: string }>;
  manifest: { schema_version: string; generated_at: string; statistics_n: number; population_n: number; truncated: boolean; max_rows: number; duration_scope: string; confidence_note: string; export_pseudonymized: boolean; filters: Record<string,string> } }
export const performanceTime = (value: string) => new Intl.DateTimeFormat(uiLocale(), {timeZone:'Asia/Bangkok', year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).format(new Date(value))
export function performanceCsv(data: PerformanceResponse) {
  const safe = (value: unknown) => { let s = value == null ? '' : typeof value === 'object' ? JSON.stringify(value) : String(value); if (/^\s*[=+@-]|^[\t\r]/.test(s)) s = `'${s}`; return `"${s.replaceAll('"','""')}"` }
  const rows: unknown[][] = [['execution_id','trace_id','created_at_utc','completed_at_utc','scope','source','skill','operation','status','duration_ms','ai_called','cache_hit','prompt_version','grading_version','score_0_100','raw_score','max_score','task_outcome','asr_confidence_mean','asr_confidence_min','asr_samples','grading_probability_not_calibrated','teacher_pair','stages','user_pseudonym','source_pseudonym','exercise_pseudonym','error_code','exported_at','schema_version','filters','population_n','exported_n','truncated','input_metrics','provider_metrics','audio_duration_seconds','rubric_weights','criteria_scores']]
  for (const r of data.items) rows.push([r.execution_id,r.trace_id,r.created_at,r.completed_at,r.scope,r.source_service,r.skill,r.operation,r.status,r.duration_ms,r.ai_called,r.quality?.cache_hit,r.quality?.prompt_version,r.quality?.grading_version,r.quality?.score,r.quality?.raw_score,r.quality?.max_score,r.quality?.task_outcome,r.quality?.confidence?.asr_mean,r.quality?.confidence?.asr_min,r.quality?.confidence?.asr_samples,null,r.quality?.teacher_pair,r.stages,r.user_pseudonym,r.source_pseudonym,r.exercise_pseudonym,r.error_code,data.manifest.generated_at,data.manifest.schema_version,data.manifest.filters,data.total,data.items.length,data.manifest.truncated,r.input_metrics,r.metrics,r.quality?.audio_duration_seconds,r.quality?.rubric_weights,r.quality?.criteria_scores])
  return '\uFEFF'+rows.map(r=>r.map(safe).join(',')).join('\r\n')
}

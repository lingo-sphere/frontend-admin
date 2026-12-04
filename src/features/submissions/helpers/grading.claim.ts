export interface GradingClaim {
  reviewer_id: string
  reviewer_name: string
  lease_until: string
  is_mine: boolean
  source_key?: string
  skill?: string
}

export interface PipelineConfig {
  baseline_outings: number
  buffer_size: number
  watch_threshold: number
  elevated_threshold: number
  weight_pos_x_jitter: number
  weight_pos_z_jitter: number
  weight_speed_jitter: number
  weight_ext_jitter: number
  weight_ext_drift: number
  weight_pos_z_drift: number
  weight_speed_drift: number
}

export interface RiskRow {
  game_date: string
  pitch_count: number
  raw_risk_score: number
  smoothed_risk: number
  status_flag: 'STABLE' | 'WATCH' | 'ELEVATED'
}

export interface RiskMessage {
  player_id?: number
  message: string
}

export type RiskResponse = RiskRow[] | RiskMessage

export interface AnalysisRequest {
  playerId: number
  startDate: string
  endDate: string
  config: PipelineConfig
}

export const DEFAULT_CONFIG: PipelineConfig = {
  baseline_outings: 5,
  buffer_size: 15,
  watch_threshold: 1.5,
  elevated_threshold: 2.75,
  weight_pos_x_jitter: 0.15,
  weight_pos_z_jitter: 0.15,
  weight_speed_jitter: 0.1,
  weight_ext_jitter: 0.1,
  weight_ext_drift: 0.25,
  weight_pos_z_drift: 0.15,
  weight_speed_drift: 0.1,
}

export const CONFIG_PRESETS: Record<string, Partial<PipelineConfig>> = {
  default: {},
  sensitive: { watch_threshold: 1.0, elevated_threshold: 2.0 },
  'long-buffer': { buffer_size: 25, baseline_outings: 8 },
  'drift-only': {
    weight_pos_x_jitter: 0,
    weight_pos_z_jitter: 0,
    weight_speed_jitter: 0,
    weight_ext_jitter: 0,
    weight_ext_drift: 0.6,
    weight_pos_z_drift: 0.4,
    weight_speed_drift: 0,
  },
}

import type { AnalysisRequest, PipelineConfig, RiskResponse } from '@/types/api'

const API_BASE = import.meta.env.VITE_API_URL ?? (import.meta.env.DEV ? '/api' : '')

function configToParams(config: PipelineConfig): URLSearchParams {
  const params = new URLSearchParams()
  Object.entries(config).forEach(([key, value]) => {
    params.set(key, String(value))
  })
  return params
}

export async function fetchHealth(): Promise<{ status: string; model: string }> {
  const res = await fetch(`${API_BASE}/health`)
  if (!res.ok) throw new Error('API unreachable')
  return res.json()
}

export async function fetchDefaultConfig(): Promise<PipelineConfig> {
  const res = await fetch(`${API_BASE}/config`)
  if (!res.ok) throw new Error('Failed to load config defaults')
  return res.json()
}

export async function analyzePitcherRisk({
  playerId,
  startDate,
  endDate,
  config,
}: AnalysisRequest): Promise<RiskResponse> {
  const params = configToParams(config)
  params.set('start_date', startDate)
  params.set('end_date', endDate)

  const res = await fetch(`${API_BASE}/pitcher/${playerId}/risk?${params}`)
  const data = await res.json()

  if (!res.ok) {
    throw new Error(data.detail ?? 'Analysis request failed')
  }

  return data
}

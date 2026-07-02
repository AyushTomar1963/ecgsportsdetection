import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { RiskRow } from '@/types/api'

interface RiskChartProps {
  rows: RiskRow[]
  watchThreshold: number
  elevatedThreshold: number
}

export function RiskChart({ rows, watchThreshold, elevatedThreshold }: RiskChartProps) {
  if (rows.length === 0) return null

  const data = rows.map((r) => ({
    date: r.game_date.slice(5),
    smoothed: Number(r.smoothed_risk.toFixed(3)),
    raw: Number(r.raw_risk_score.toFixed(3)),
  }))

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.32 0.02 260)" />
          <XAxis
            dataKey="date"
            tick={{ fill: 'oklch(0.68 0.02 260)', fontSize: 12 }}
            axisLine={{ stroke: 'oklch(0.32 0.02 260)' }}
          />
          <YAxis
            tick={{ fill: 'oklch(0.68 0.02 260)', fontSize: 12 }}
            axisLine={{ stroke: 'oklch(0.32 0.02 260)' }}
          />
          <Tooltip
            contentStyle={{
              background: 'oklch(0.19 0.02 260)',
              border: '1px solid oklch(0.32 0.02 260)',
              borderRadius: 8,
              color: 'oklch(0.97 0.01 260)',
            }}
          />
          <ReferenceLine
            y={watchThreshold}
            stroke="oklch(0.75 0.15 85)"
            strokeDasharray="4 4"
            label={{ value: 'WATCH', fill: 'oklch(0.75 0.15 85)', fontSize: 11 }}
          />
          <ReferenceLine
            y={elevatedThreshold}
            stroke="oklch(0.65 0.2 25)"
            strokeDasharray="4 4"
            label={{ value: 'ELEVATED', fill: 'oklch(0.65 0.2 25)', fontSize: 11 }}
          />
          <Line
            type="monotone"
            dataKey="smoothed"
            stroke="oklch(0.62 0.19 255)"
            strokeWidth={2.5}
            dot={{ r: 3, fill: 'oklch(0.62 0.19 255)' }}
            name="Smoothed risk"
          />
          <Line
            type="monotone"
            dataKey="raw"
            stroke="oklch(0.55 0.05 260)"
            strokeWidth={1}
            strokeDasharray="3 3"
            dot={false}
            name="Raw risk"
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

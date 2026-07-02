import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import type { RiskRow } from '@/types/api'
import { cn } from '@/lib/utils'

const statusStyles = {
  STABLE: 'bg-emerald-950 text-emerald-300 border-emerald-800',
  WATCH: 'bg-amber-950 text-amber-300 border-amber-800',
  ELEVATED: 'bg-red-950 text-red-300 border-red-800',
}

interface ResultsTableProps {
  rows: RiskRow[]
}

export function ResultsTable({ rows }: ResultsTableProps) {
  if (rows.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">
        No scored outings yet. Run an analysis to see results.
      </p>
    )
  }

  return (
    <div className="rounded-lg border overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead>Date</TableHead>
            <TableHead className="text-right">Pitches</TableHead>
            <TableHead className="text-right">Raw</TableHead>
            <TableHead className="text-right">Smoothed</TableHead>
            <TableHead>Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.game_date}>
              <TableCell className="font-medium">{row.game_date}</TableCell>
              <TableCell className="text-right tabular-nums">{row.pitch_count}</TableCell>
              <TableCell className="text-right tabular-nums">
                {row.raw_risk_score.toFixed(3)}
              </TableCell>
              <TableCell className="text-right tabular-nums">
                {row.smoothed_risk.toFixed(3)}
              </TableCell>
              <TableCell>
                <Badge
                  variant="outline"
                  className={cn('font-semibold', statusStyles[row.status_flag])}
                >
                  {row.status_flag}
                </Badge>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

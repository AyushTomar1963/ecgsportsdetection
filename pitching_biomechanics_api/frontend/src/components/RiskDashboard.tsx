import { useCallback, useEffect, useState } from 'react'
import { Activity, Loader2, Play, Settings2 } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ConfigPanel } from '@/components/ConfigPanel'
import { ResultsTable } from '@/components/ResultsTable'
import { RiskChart } from '@/components/RiskChart'
import { analyzePitcherRisk, fetchDefaultConfig, fetchHealth } from '@/lib/api'
import {
  DEFAULT_CONFIG,
  type PipelineConfig,
  type RiskMessage,
  type RiskRow,
} from '@/types/api'

function isRiskMessage(data: unknown): data is RiskMessage {
  return typeof data === 'object' && data !== null && 'message' in data
}

export function RiskDashboard() {
  const [playerId, setPlayerId] = useState('660271')
  const [startDate, setStartDate] = useState('2023-04-01')
  const [endDate, setEndDate] = useState('2023-08-25')
  const [config, setConfig] = useState<PipelineConfig>(DEFAULT_CONFIG)
  const [rows, setRows] = useState<RiskRow[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const [apiStatus, setApiStatus] = useState<'checking' | 'online' | 'offline'>('checking')

  useEffect(() => {
    fetchHealth()
      .then(() => setApiStatus('online'))
      .catch(() => setApiStatus('offline'))

    fetchDefaultConfig()
      .then(setConfig)
      .catch(() => setConfig(DEFAULT_CONFIG))
  }, [])

  const runAnalysis = useCallback(async () => {
    setError(null)
    setInfo(null)
    setRows([])

    if (!playerId || !startDate || !endDate) {
      setError('Player ID and date range are required.')
      return
    }

    setLoading(true)
    try {
      const data = await analyzePitcherRisk({
        playerId: Number(playerId),
        startDate,
        endDate,
        config,
      })

      if (isRiskMessage(data)) {
        setInfo(data.message)
        return
      }

      setRows(data)
      setInfo(`${data.length} outings scored`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Analysis failed')
    } finally {
      setLoading(false)
    }
  }, [playerId, startDate, endDate, config])

  const elevatedCount = rows.filter((r) => r.status_flag === 'ELEVATED').length
  const watchCount = rows.filter((r) => r.status_flag === 'WATCH').length

  return (
    <div className="min-h-screen">
      <header className="border-b bg-card/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-lg bg-primary/15 text-primary">
              <Activity className="size-5" />
            </div>
            <div>
              <h1 className="text-lg font-semibold tracking-tight">Pitching Biomechanics Risk</h1>
              <p className="text-xs text-muted-foreground">DWT-MAD · Statcast pipeline</p>
            </div>
          </div>
          <Badge
            variant="outline"
            className={
              apiStatus === 'online'
                ? 'border-emerald-800 text-emerald-300'
                : apiStatus === 'offline'
                  ? 'border-red-800 text-red-300'
                  : 'text-muted-foreground'
            }
          >
            API {apiStatus}
          </Badge>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6">
        {apiStatus === 'offline' && (
          <Alert variant="destructive">
            <AlertTitle>API offline</AlertTitle>
            <AlertDescription>
              Start the backend:{' '}
              <code className="rounded bg-black/20 px-1.5 py-0.5 text-xs">
                uvicorn app.main:app --reload --port 8000
              </code>{' '}
              from <code className="text-xs">pitching_biomechanics_api/</code>
            </AlertDescription>
          </Alert>
        )}

        <Tabs defaultValue="analysis" className="space-y-4">
          <TabsList>
            <TabsTrigger value="analysis">Analysis</TabsTrigger>
            <TabsTrigger value="settings">
              <Settings2 className="size-4" />
              Pipeline settings
            </TabsTrigger>
          </TabsList>

          <TabsContent value="analysis" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Run analysis</CardTitle>
                <CardDescription>
                  Pull Statcast data, extract wavelet features, and score injury risk
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="space-y-2">
                    <Label htmlFor="playerId">Player ID</Label>
                    <Input
                      id="playerId"
                      type="number"
                      value={playerId}
                      onChange={(e) => setPlayerId(e.target.value)}
                      placeholder="660271"
                    />
                    <p className="text-xs text-muted-foreground">e.g. 660271 = Shohei Ohtani</p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="startDate">Start date</Label>
                    <Input
                      id="startDate"
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="endDate">End date</Label>
                    <Input
                      id="endDate"
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                    />
                  </div>
                </div>

                <Button onClick={runAnalysis} disabled={loading || apiStatus === 'offline'}>
                  {loading ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      Pulling Statcast data…
                    </>
                  ) : (
                    <>
                      <Play className="size-4" />
                      Analyze risk
                    </>
                  )}
                </Button>

                {error && (
                  <Alert variant="destructive">
                    <AlertTitle>Error</AlertTitle>
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                )}
                {info && !error && (
                  <p className="text-sm text-muted-foreground">{info}</p>
                )}
              </CardContent>
            </Card>

            {rows.length > 0 && (
              <>
                <div className="grid gap-4 sm:grid-cols-3">
                  <Card>
                    <CardHeader className="pb-2">
                      <CardDescription>Outings scored</CardDescription>
                      <CardTitle className="text-2xl tabular-nums">{rows.length}</CardTitle>
                    </CardHeader>
                  </Card>
                  <Card>
                    <CardHeader className="pb-2">
                      <CardDescription>Watch flags</CardDescription>
                      <CardTitle className="text-2xl tabular-nums text-amber-300">
                        {watchCount}
                      </CardTitle>
                    </CardHeader>
                  </Card>
                  <Card>
                    <CardHeader className="pb-2">
                      <CardDescription>Elevated flags</CardDescription>
                      <CardTitle className="text-2xl tabular-nums text-red-300">
                        {elevatedCount}
                      </CardTitle>
                    </CardHeader>
                  </Card>
                </div>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Risk trend</CardTitle>
                    <CardDescription>Smoothed score vs watch / elevated thresholds</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <RiskChart
                      rows={rows}
                      watchThreshold={config.watch_threshold}
                      elevatedThreshold={config.elevated_threshold}
                    />
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Outing results</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ResultsTable rows={rows} />
                  </CardContent>
                </Card>
              </>
            )}
          </TabsContent>

          <TabsContent value="settings">
            <ConfigPanel config={config} onChange={setConfig} />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  )
}

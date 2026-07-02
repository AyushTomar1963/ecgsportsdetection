import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Slider } from '@/components/ui/slider'
import { CONFIG_PRESETS, type PipelineConfig } from '@/types/api'

interface ConfigPanelProps {
  config: PipelineConfig
  onChange: (config: PipelineConfig) => void
}

function NumberField({
  label,
  value,
  onChange,
  step = 1,
  min,
  max,
}: {
  label: string
  value: number
  onChange: (v: number) => void
  step?: number
  min?: number
  max?: number
}) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <Input
        type="number"
        step={step}
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  )
}

function WeightSlider({
  label,
  hint,
  value,
  onChange,
}: {
  label: string
  hint: string
  value: number
  onChange: (v: number) => void
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div>
          <Label>{label}</Label>
          <p className="text-xs text-muted-foreground">{hint}</p>
        </div>
        <span className="text-sm font-mono tabular-nums">{value.toFixed(2)}</span>
      </div>
      <Slider
        min={0}
        max={1}
        step={0.05}
        value={[value]}
        onValueChange={([v]) => onChange(v)}
      />
    </div>
  )
}

export function ConfigPanel({ config, onChange }: ConfigPanelProps) {
  const patch = (partial: Partial<PipelineConfig>) => onChange({ ...config, ...partial })

  const applyPreset = (name: keyof typeof CONFIG_PRESETS) => {
    onChange({ ...config, ...CONFIG_PRESETS[name] })
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Quick presets</CardTitle>
          <CardDescription>One-click configs for backtesting scenarios</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => applyPreset('default')}>
            Default
          </Button>
          <Button variant="outline" size="sm" onClick={() => applyPreset('sensitive')}>
            Sensitive thresholds
          </Button>
          <Button variant="outline" size="sm" onClick={() => applyPreset('long-buffer')}>
            Long buffer
          </Button>
          <Button variant="outline" size="sm" onClick={() => applyPreset('drift-only')}>
            Drift-only
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Pipeline parameters</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <NumberField
            label="Baseline outings"
            value={config.baseline_outings}
            min={3}
            max={15}
            onChange={(v) => patch({ baseline_outings: v })}
          />
          <NumberField
            label="Buffer size (pitches)"
            value={config.buffer_size}
            min={8}
            max={40}
            onChange={(v) => patch({ buffer_size: v })}
          />
          <NumberField
            label="Watch threshold"
            value={config.watch_threshold}
            step={0.05}
            min={0.5}
            max={5}
            onChange={(v) => patch({ watch_threshold: v })}
          />
          <NumberField
            label="Elevated threshold"
            value={config.elevated_threshold}
            step={0.05}
            min={1}
            max={8}
            onChange={(v) => patch({ elevated_threshold: v })}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Feature weights</CardTitle>
          <CardDescription>Jitter = micro-compensation · Drift = systemic fatigue</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <WeightSlider
            label="Release X jitter"
            hint="Lateral grip compensation"
            value={config.weight_pos_x_jitter}
            onChange={(v) => patch({ weight_pos_x_jitter: v })}
          />
          <WeightSlider
            label="Release Z jitter"
            hint="Slot instability"
            value={config.weight_pos_z_jitter}
            onChange={(v) => patch({ weight_pos_z_jitter: v })}
          />
          <WeightSlider
            label="Velocity jitter"
            hint="Power inconsistency"
            value={config.weight_speed_jitter}
            onChange={(v) => patch({ weight_speed_jitter: v })}
          />
          <WeightSlider
            label="Extension jitter"
            hint="Stride micro-variance"
            value={config.weight_ext_jitter}
            onChange={(v) => patch({ weight_ext_jitter: v })}
          />
          <Separator />
          <WeightSlider
            label="Extension drift"
            hint="Stride shortening — UCL red flag"
            value={config.weight_ext_drift}
            onChange={(v) => patch({ weight_ext_drift: v })}
          />
          <WeightSlider
            label="Release Z drift"
            hint="Dropping arm slot"
            value={config.weight_pos_z_drift}
            onChange={(v) => patch({ weight_pos_z_drift: v })}
          />
          <WeightSlider
            label="Velocity drift"
            hint="Dead arm / velo decay"
            value={config.weight_speed_drift}
            onChange={(v) => patch({ weight_speed_drift: v })}
          />
        </CardContent>
      </Card>
    </div>
  )
}

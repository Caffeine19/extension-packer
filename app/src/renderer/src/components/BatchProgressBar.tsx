import type { Component } from 'solid-js'
import { Show } from 'solid-js'

interface BatchProgressBarProps {
  label: string
  current: number
  total: number
  currentName: string
  variant: 'build' | 'install'
}

const BatchProgressBar: Component<BatchProgressBarProps> = (props) => {
  const percentage = () => Math.round((props.current / props.total) * 100)

  const iconClass = () =>
    props.variant === 'build' ? 'ph ph-hammer' : 'ph ph-download-simple'

  const barColor = () =>
    props.variant === 'build'
      ? 'bg-blue-500'
      : 'bg-emerald-500'

  const barBgColor = () =>
    props.variant === 'build'
      ? 'bg-blue-500/15'
      : 'bg-emerald-500/15'

  return (
    <div class="mx-6 shrink-0">
      <div class={`rounded-lg ${barBgColor()} px-4 py-3`}>
        <div class="mb-2 flex items-center justify-between">
          <div class="flex items-center gap-2">
            <i class={`${iconClass()} text-sm`} />
            <span class="text-sm font-medium">
              {props.label} {props.current}/{props.total}
            </span>
            <Show when={props.currentName}>
              <span class="text-muted-foreground text-sm">
                — {props.currentName}
              </span>
            </Show>
          </div>
          <span class="text-muted-foreground text-sm font-medium tabular-nums">
            {percentage()}%
          </span>
        </div>
        <div class="bg-muted h-1.5 w-full overflow-hidden rounded-full">
          <div
            class={`h-full rounded-full ${barColor()} transition-all duration-300 ease-out`}
            style={{ width: `${percentage()}%` }}
          />
        </div>
      </div>
    </div>
  )
}

export default BatchProgressBar

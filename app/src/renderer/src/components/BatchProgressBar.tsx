import type { Component } from 'solid-js'
import { Show, createEffect, createSignal, onCleanup, onMount } from 'solid-js'
import type NumberFlow from 'number-flow'
import 'number-flow'

interface BatchProgressBarProps {
  label: string
  current: number
  total: number
  currentName: string
  variant: 'build' | 'install'
}

const RADIUS = 8
const STROKE = 2

const BatchProgressBar: Component<BatchProgressBarProps> = (props) => {
  let el!: HTMLDivElement
  let flowEl: NumberFlow | undefined
  const [size, setSize] = createSignal({ w: 0, h: 0 })

  const updateSize = () => {
    if (!el) return
    setSize({ w: el.offsetWidth, h: el.offsetHeight })
  }

  onMount(() => {
    updateSize()
    const ro = new ResizeObserver(updateSize)
    ro.observe(el)
    onCleanup(() => ro.disconnect())
  })

  createEffect(() => {
    flowEl?.update(props.current)
  })

  const percentage = () => {
    if (props.total <= 0) return 0
    return Math.min(100, Math.round((props.current / props.total) * 100))
  }

  // Rounded-rect path starting at top-center, going clockwise
  const path = () => {
    const { w, h } = size()
    if (w <= 0 || h <= 0) return ''
    const inset = STROKE / 2
    const iw = w - STROKE
    const ih = h - STROKE
    const r = Math.min(RADIUS, iw / 2, ih / 2)
    const x0 = inset
    const y0 = inset
    return [
      `M ${x0 + iw / 2} ${y0}`,
      `H ${x0 + iw - r}`,
      `A ${r} ${r} 0 0 1 ${x0 + iw} ${y0 + r}`,
      `V ${y0 + ih - r}`,
      `A ${r} ${r} 0 0 1 ${x0 + iw - r} ${y0 + ih}`,
      `H ${x0 + r}`,
      `A ${r} ${r} 0 0 1 ${x0} ${y0 + ih - r}`,
      `V ${y0 + r}`,
      `A ${r} ${r} 0 0 1 ${x0 + r} ${y0}`,
      `H ${x0 + iw / 2}`
    ].join(' ')
  }

  const iconClass = () =>
    props.variant === 'build' ? 'codicon codicon-build' : 'codicon codicon-cloud-download'

  const accentText = () => (props.variant === 'build' ? 'text-build' : 'text-install')

  const panelBg = () => (props.variant === 'build' ? 'bg-build/10' : 'bg-install/10')

  const trackStroke = () =>
    props.variant === 'build'
      ? 'hsl(var(--build-track) / 0.55)'
      : 'hsl(var(--install-track) / 0.55)'

  const progressStroke = () =>
    props.variant === 'build' ? 'hsl(var(--build))' : 'hsl(var(--install))'

  return (
    <div
      ref={el}
      class={`animate-batch-progress-enter pointer-events-auto relative w-[26rem] max-w-[calc(100vw-2rem)] rounded-lg px-4 py-3 shadow-lg backdrop-blur-sm ${panelBg()}`}
    >
      <svg class="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
        <Show when={path()}>
          <path
            d={path()}
            fill="none"
            stroke={trackStroke()}
            stroke-width={STROKE}
            pathLength={100}
          />
          <path
            d={path()}
            fill="none"
            stroke={progressStroke()}
            stroke-width={STROKE}
            stroke-linecap="round"
            pathLength={100}
            style={{
              // CSS property (not SVG attr) so the browser can transition it.
              // Keep dash length fixed at pathLength; animate the offset instead.
              'stroke-dasharray': '100',
              'stroke-dashoffset': `${100 - percentage()}`,
              transition: 'stroke-dashoffset 300ms ease-out',
              'will-change': 'stroke-dashoffset'
            }}
          />
        </Show>
      </svg>

      <div class="relative flex items-center justify-between gap-3">
        <div class="flex min-w-0 items-center gap-2">
          <i class={`${iconClass()} ${accentText()} shrink-0 text-sm`} />
          <span class="text-sm font-medium whitespace-nowrap">{props.label}</span>
          <Show when={props.currentName}>
            <span class="text-muted-foreground truncate text-sm">— {props.currentName}</span>
          </Show>
        </div>
        <div class="text-foreground flex shrink-0 items-baseline gap-0.5 text-sm font-medium tabular-nums">
          <number-flow
            ref={(el: NumberFlow) => {
              flowEl = el
              el.update(props.current)
            }}
            data-will-change
            style={{ 'line-height': '0.85', 'font-variant-numeric': 'tabular-nums' }}
          />
          <span class="text-muted-foreground">/{props.total}</span>
        </div>
      </div>
    </div>
  )
}

export default BatchProgressBar

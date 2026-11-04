import type { Component } from 'solid-js'
import { Show, onMount } from 'solid-js'
import { useDiffStore } from '../stores/diff'
import DiffView from '../components/DiffView'

const Diff: Component = () => {
  const { diff, diffLoading, diffError, handleGetExtensionDiff } = useDiffStore()

  onMount(() => {
    handleGetExtensionDiff()
  })

  return (
    <div class="bg-background flex flex-1 flex-col overflow-hidden p-6 pt-4">
      <Show
        when={diff()}
        fallback={
          <Show
            when={diffError()}
            fallback={
              <div class="text-muted-foreground flex flex-1 items-center justify-center">
                <div class="text-center">
                  <i class="codicon codicon-loading animate-spin text-4xl" />
                  <p class="mt-4 text-sm">Loading extension diff...</p>
                </div>
              </div>
            }
          >
            <div class="bg-destructive/10 border-destructive/50 rounded-lg border p-4">
              <div class="flex items-center">
                <div class="text-destructive mr-3">
                  <i class="codicon codicon-error text-xl" />
                </div>
                <div>
                  <h3 class="text-destructive font-medium">Error loading extension diff</h3>
                  <p class="text-destructive/80 mt-1 text-sm">{diffError()}</p>
                </div>
              </div>
            </div>
          </Show>
        }
      >
        <DiffView diff={diff()!} loading={diffLoading()} onReload={handleGetExtensionDiff} />
      </Show>
    </div>
  )
}

export default Diff

import type { Component } from 'solid-js'
import { createSignal, Show, For, createMemo } from 'solid-js'
import type { ExtensionDiff, DiffEntry } from '@shared/extension'
import { Button } from './ui/Button'
import { Badge } from './ui/Badge'
import { Card } from './ui/Card'
import { Tabs, TabsList, TabsTrigger, TabsIndicator } from './ui/Tabs'
import { Checkbox } from './ui/Checkbox'
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogTitle,
  AlertDialogDescription
} from './ui/AlertDialog'
import SearchField from './SearchField'
import { searchMultipleFields, createDebouncedSetter } from '../lib/searchUtils'

type DiffTab = 'only-insiders' | 'only-stable' | 'common'

interface DiffViewProps {
  diff: ExtensionDiff
  loading?: boolean
  onReload?: () => void
}

const DiffEntryRow: Component<{
  entry: DiffEntry
  side: 'stable' | 'insiders'
  selected: boolean
  onToggleSelect: () => void
}> = (props) => (
  <div class="hover:bg-muted/50 flex items-center gap-3 px-4 py-3">
    <Checkbox checked={props.selected} onChange={props.onToggleSelect} />
    <Show
      when={props.entry.icon}
      fallback={
        <div class="bg-muted text-muted-foreground flex h-8 w-8 flex-shrink-0 items-center justify-center rounded text-xs font-bold">
          {props.entry.name.charAt(0).toUpperCase()}
        </div>
      }
    >
      <img src={props.entry.icon} alt="" class="h-8 w-8 flex-shrink-0 rounded object-cover" />
    </Show>
    <div class="min-w-0 flex-1">
      <div class="flex items-center gap-2">
        <p class="truncate text-sm font-medium">{props.entry.name}</p>
        <Show when={props.entry.preRelease}>
          <Badge variant="default" round class="text-[10px]">
            Pre-release
          </Badge>
        </Show>
      </div>
      <p class="text-muted-foreground truncate font-mono text-xs">{props.entry.id}</p>
    </div>
    <div class="flex flex-shrink-0 flex-col items-end gap-0.5">
      <span class="text-muted-foreground font-mono text-xs">v{props.entry.version}</span>
      <span
        class={
          props.side === 'insiders'
            ? 'text-chart-1 text-xs font-medium'
            : 'text-chart-2 text-xs font-medium'
        }
      >
        {props.side === 'insiders' ? 'Insiders' : 'Stable'}
      </span>
    </div>
  </div>
)

const DiffView: Component<DiffViewProps> = (props) => {
  const [activeTab, setActiveTab] = createSignal<DiffTab>('only-insiders')
  const [searchQuery, setSearchQuery] = createSignal('')
  const [selectedIds, setSelectedIds] = createSignal<Set<string>>(new Set())
  const [showUninstallConfirm, setShowUninstallConfirm] = createSignal(false)
  const [actionLoading, setActionLoading] = createSignal(false)

  const debouncedSetSearchQuery = createDebouncedSetter(setSearchQuery, 300)

  const summary = createMemo(() => ({
    onlyInsiders: props.diff.onlyInInsiders.length,
    onlyStable: props.diff.onlyInStable.length,
    common: props.diff.common.length
  }))

  const filtered = createMemo<DiffEntry[]>(() => {
    const query = searchQuery().trim()
    const d = props.diff
    const base =
      activeTab() === 'only-insiders'
        ? d.onlyInInsiders
        : activeTab() === 'only-stable'
          ? d.onlyInStable
          : d.common
    return query ? base.filter((e) => searchMultipleFields(query, [e.id, e.name])) : base
  })

  const rowSide = createMemo<'stable' | 'insiders'>(() =>
    activeTab() === 'only-stable' ? 'stable' : 'insiders'
  )

  const visibleIds = createMemo(() => filtered().map((e) => e.id))

  // Extension variants map for action handlers
  const extensionVariants = createMemo(() => {
    const map = new Map<string, { inInsiders: boolean; inStable: boolean }>()
    for (const e of props.diff.onlyInInsiders) map.set(e.id, { inInsiders: true, inStable: false })
    for (const e of props.diff.onlyInStable) map.set(e.id, { inInsiders: false, inStable: true })
    for (const e of props.diff.versionDiffs) map.set(e.id, { inInsiders: true, inStable: true })
    for (const e of props.diff.common) map.set(e.id, { inInsiders: true, inStable: true })
    return map
  })

  const selectedCount = createMemo(() => selectedIds().size)

  // Selection helpers
  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const toggleSelectAll = (ids: string[]) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      const allSelected = ids.every((id) => next.has(id))
      if (allSelected) {
        ids.forEach((id) => next.delete(id))
      } else {
        ids.forEach((id) => next.add(id))
      }
      return next
    })
  }

  const isAllSelected = (ids: string[]) =>
    ids.length > 0 && ids.every((id) => selectedIds().has(id))
  const isSomeSelected = (ids: string[]) => ids.some((id) => selectedIds().has(id))

  // Action handlers
  const handleUninstall = async () => {
    setActionLoading(true)
    try {
      const ids = Array.from(selectedIds())
      const variants = extensionVariants()
      const insidersIds = ids.filter((id) => variants.get(id)?.inInsiders)
      const stableIds = ids.filter((id) => variants.get(id)?.inStable)
      if (insidersIds.length > 0) {
        await window.api.uninstallExtensions('vscode-insiders', insidersIds)
      }
      if (stableIds.length > 0) {
        await window.api.uninstallExtensions('vscode', stableIds)
      }
      setSelectedIds(new Set<string>())
      props.onReload?.()
    } catch (error) {
      console.error('Failed to uninstall:', error)
    } finally {
      setActionLoading(false)
      setShowUninstallConfirm(false)
    }
  }

  const handleSyncToInsiders = async () => {
    setActionLoading(true)
    try {
      const ids = Array.from(selectedIds())
      const variants = extensionVariants()
      const toSync = ids.filter((id) => {
        const v = variants.get(id)
        if (!v) return false
        if (!v.inInsiders) return true
        if (v.inInsiders && v.inStable && props.diff.versionDiffs.some((e) => e.id === id))
          return true
        return false
      })
      if (toSync.length > 0) {
        await window.api.syncExtensions('vscode', 'vscode-insiders', toSync)
      }
      setSelectedIds(new Set<string>())
      props.onReload?.()
    } catch (error) {
      console.error('Failed to sync:', error)
    } finally {
      setActionLoading(false)
    }
  }

  const handleSyncToStable = async () => {
    setActionLoading(true)
    try {
      const ids = Array.from(selectedIds())
      const variants = extensionVariants()
      const toSync = ids.filter((id) => {
        const v = variants.get(id)
        if (!v) return false
        if (!v.inStable) return true
        if (v.inInsiders && v.inStable && props.diff.versionDiffs.some((e) => e.id === id))
          return true
        return false
      })
      if (toSync.length > 0) {
        await window.api.syncExtensions('vscode-insiders', 'vscode', toSync)
      }
      setSelectedIds(new Set<string>())
      props.onReload?.()
    } catch (error) {
      console.error('Failed to sync:', error)
    } finally {
      setActionLoading(false)
    }
  }

  const handleReload = () => {
    setSelectedIds(new Set<string>())
    props.onReload?.()
  }

  const clearSearch = () => {
    setSearchQuery('')
  }

  const handleSearchInput = (value: string) => {
    debouncedSetSearchQuery(value)
  }

  return (
    <div class="flex h-full flex-col">
      {/* Header */}
      <div class="flex shrink-0 flex-col gap-4">
        <div class="flex min-h-[40px] items-center justify-between">
          <div>
            <h2 class="text-2xl font-bold tracking-tight">Extension Diff</h2>
            <p class="text-muted-foreground mt-1 text-sm">
              Compare installed extensions between VS Code Stable and Insiders
            </p>
          </div>
          <Show when={props.onReload}>
            <Button
              onClick={handleReload}
              disabled={props.loading}
              size="sm"
              variant="secondary"
              class="whitespace-nowrap"
            >
              <i class="codicon codicon-refresh" />
              Reload
            </Button>
          </Show>
        </div>

        {/* Summary Cards */}
        <div class="grid grid-cols-3 gap-3">
          <Card class="px-3 py-2">
            <div class="flex items-center gap-2">
              <i class="codicon codicon-diff-removed text-chart-1 text-2xl" />
              <div>
                <p class="text-xl font-bold">{summary().onlyInsiders}</p>
                <p class="text-muted-foreground text-xs">Only in Insiders</p>
              </div>
            </div>
          </Card>
          <Card class="px-3 py-2">
            <div class="flex items-center gap-2">
              <i class="codicon codicon-diff-added text-chart-2 text-2xl" />
              <div>
                <p class="text-xl font-bold">{summary().onlyStable}</p>
                <p class="text-muted-foreground text-xs">Only in Stable</p>
              </div>
            </div>
          </Card>
          <Card class="px-3 py-2">
            <div class="flex items-center gap-2">
              <i class="codicon codicon-diff-ignored text-chart-4 text-2xl" />
              <div>
                <p class="text-xl font-bold">{summary().common}</p>
                <p class="text-muted-foreground text-xs">In Both</p>
              </div>
            </div>
          </Card>
        </div>

        {/* Tabs + Search */}
        <div class="flex items-center gap-3">
          <Tabs
            value={activeTab()}
            onChange={(val) => {
              setActiveTab(val as DiffTab)
              setSelectedIds(new Set<string>())
            }}
            class="w-max"
          >
            <TabsList class="w-max">
              <TabsTrigger value="only-insiders">Insiders ({summary().onlyInsiders})</TabsTrigger>
              <TabsTrigger value="only-stable">Stable ({summary().onlyStable})</TabsTrigger>
              <TabsTrigger value="common">Common ({summary().common})</TabsTrigger>
              <TabsIndicator />
            </TabsList>
          </Tabs>
        </div>

        <div class="flex items-center gap-3 pb-2">
          <SearchField
            placeholder="Search extensions by name or ID..."
            value={searchQuery()}
            onInput={handleSearchInput}
            onClear={clearSearch}
          />
        </div>
      </div>

      {/* Diff Content */}
      <div class="bg-card border-border mt-2 flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border">
        <div class="min-h-0 flex-1 overflow-y-auto">
          <Show
            when={filtered().length > 0}
            fallback={
              <div class="text-muted-foreground py-12 text-center">
                <div class="mb-4 text-4xl">
                  <i class="codicon codicon-diff-multiple" />
                </div>
                <Show
                  when={searchQuery()}
                  fallback={
                    <div>
                      <p class="text-foreground text-lg font-medium">No differences found</p>
                      <p class="text-sm">Both installations have identical extensions.</p>
                    </div>
                  }
                >
                  <div>
                    <p class="text-foreground text-lg font-medium">
                      No extensions match your search
                    </p>
                    <p class="mt-1 text-sm">Try adjusting your search terms.</p>
                    <Button onClick={clearSearch} size="sm" class="mt-2">
                      <i class="codicon codicon-close" style={{ 'font-size': '16px' }} />
                      Clear Search
                    </Button>
                  </div>
                </Show>
              </div>
            }
          >
            <div>
              <div class="bg-card sticky top-0 z-10 flex items-center gap-3 border-b px-4 py-3">
                <Checkbox
                  checked={isAllSelected(visibleIds())}
                  indeterminate={!isAllSelected(visibleIds()) && isSomeSelected(visibleIds())}
                  onChange={() => toggleSelectAll(visibleIds())}
                />
                <h3 class="text-sm font-semibold">Select All</h3>
              </div>
              <div class="divide-border divide-y">
                <For each={filtered()}>
                  {(entry) => (
                    <DiffEntryRow
                      entry={entry}
                      side={rowSide()}
                      selected={selectedIds().has(entry.id)}
                      onToggleSelect={() => toggleSelect(entry.id)}
                    />
                  )}
                </For>
              </div>
            </div>
          </Show>
        </div>

        {/* Sticky Footer Action Bar */}
        <Show when={selectedCount() > 0}>
          <div class="border-border shrink-0 border-t px-4 py-2.5">
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-3">
                <Checkbox
                  checked={isAllSelected(visibleIds())}
                  indeterminate={!isAllSelected(visibleIds()) && isSomeSelected(visibleIds())}
                  onChange={() => toggleSelectAll(visibleIds())}
                />
                <span class="text-sm font-medium">{selectedCount()} selected</span>
              </div>
              <div class="flex items-center gap-2">
                <Show when={activeTab() === 'only-stable'}>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={actionLoading()}
                    onClick={handleSyncToInsiders}
                  >
                    <i class="codicon codicon-cloud-upload" style={{ 'font-size': '16px' }} />
                    Sync to Insiders
                  </Button>
                </Show>
                <Show when={activeTab() === 'only-insiders'}>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={actionLoading()}
                    onClick={handleSyncToStable}
                  >
                    <i class="codicon codicon-cloud-download" style={{ 'font-size': '16px' }} />
                    Sync to Stable
                  </Button>
                </Show>
                <Button
                  variant="destructive"
                  size="sm"
                  disabled={actionLoading()}
                  onClick={() => setShowUninstallConfirm(true)}
                >
                  <i class="codicon codicon-trash" style={{ 'font-size': '16px' }} />
                  Uninstall
                </Button>
              </div>
            </div>
          </div>
        </Show>
      </div>

      {/* Uninstall Confirmation Dialog */}
      <AlertDialog open={showUninstallConfirm()} onOpenChange={setShowUninstallConfirm}>
        <AlertDialogContent>
          <AlertDialogTitle>Uninstall {selectedCount()} extensions?</AlertDialogTitle>
          <AlertDialogDescription>
            This will remove the selected extensions from VS Code. This action cannot be undone.
          </AlertDialogDescription>
          <div class="mt-4 flex justify-end gap-3">
            <Button variant="outline" onClick={() => setShowUninstallConfirm(false)}>
              Cancel
            </Button>
            <Button variant="destructive" disabled={actionLoading()} onClick={handleUninstall}>
              Uninstall
            </Button>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

export default DiffView

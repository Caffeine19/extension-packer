import { Component, Show, For, createMemo } from 'solid-js'
import { A, useLocation } from '@solidjs/router'
import { cn } from '@renderer/lib/utils'
import { Badge } from './ui/Badge'
import appIcon from '@renderer/assets/icon.png'

interface SidebarProps {
  ignoredExtensionsCount: () => number
  extensionsCount: () => number
  packsCount: () => number
}

interface SidebarTab {
  path: string
  label: string
  icon: string
  count?: () => number
}

const SidebarTabItem: Component<{ tab: SidebarTab }> = (props) => {
  const location = useLocation()
  const active = () =>
    location.pathname === props.tab.path ||
    (props.tab.path === '/extensions' && location.pathname === '/')

  return (
    <A
      href={props.tab.path}
      class={cn(
        'flex w-full items-center rounded-md px-3 py-2.5 text-left transition-colors duration-200',
        active()
          ? 'bg-sidebar-primary text-sidebar-primary-foreground'
          : 'text-sidebar-foreground hover:bg-sidebar-primary/20 hover:text-sidebar-accent-foreground'
      )}
    >
      <i class={`${props.tab.icon} mr-3 text-lg`} />
      <div class="min-w-0 flex-1">
        <div class="flex items-center justify-between">
          <span class="text-sm font-medium">{props.tab.label}</span>
          <Show when={props.tab.count?.()}>
            <Badge
              round
              class={cn(
                'ml-2 text-[10px]',
                active() &&
                  'bg-sidebar-primary-foreground/20 text-sidebar-primary-foreground border-transparent'
              )}
            >
              {props.tab.count?.()}
            </Badge>
          </Show>
        </div>
      </div>
    </A>
  )
}

const Sidebar: Component<SidebarProps> = (props) => {
  const tabs = createMemo<SidebarTab[]>(() => [
    {
      path: '/extensions',
      label: 'Extensions',
      icon: 'codicon codicon-extensions',
      count: props.extensionsCount
    },
    {
      path: '/packs',
      label: 'Packs',
      icon: 'codicon codicon-package',
      count: props.packsCount
    },
    {
      path: '/ignored',
      label: 'Ignored',
      icon: 'codicon codicon-circle-slash',
      count: props.ignoredExtensionsCount
    },
    {
      path: '/diff',
      label: 'Diff',
      icon: 'codicon codicon-diff-multiple'
    },
    { path: '/settings', label: 'Settings', icon: 'codicon codicon-settings-gear' }
  ])

  return (
    <div
      class="text-sidebar-foreground flex h-full w-64 flex-col"
      style={{ '-webkit-app-region': 'drag' }}
    >
      {/* Sidebar Header */}
      <div class="pt-12 pb-6 pl-4">
        <div class="flex items-center gap-2">
          <img src={appIcon} alt="Extension Packer" class="h-10 w-10" />
          <div>
            <h1 class="text-lg font-bold">Extension Packer</h1>
            <p class="text-muted-foreground text-xs">Manage VS Code extensions</p>
          </div>
        </div>
      </div>

      <div class="bg-divider/60 mx-8 h-px" />

      {/* Navigation Items */}
      <nav class="flex-1 space-y-4 p-4" style={{ '-webkit-app-region': 'no-drag' }}>
        <For each={tabs()}>{(tab) => <SidebarTabItem tab={tab} />}</For>
      </nav>

      <div class="bg-divider/60 mx-8 h-px" />

      {/* Footer */}
      <div class="p-4">
        <div class="text-muted-foreground text-center font-mono text-xs">
          Extension Packer v1.0.0
        </div>
      </div>
    </div>
  )
}

export default Sidebar

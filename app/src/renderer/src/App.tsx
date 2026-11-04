import type { Component } from 'solid-js'
import { Router, Route, type RouteSectionProps, useNavigate } from '@solidjs/router'
import { onMount, onCleanup } from 'solid-js'
import Sidebar from './components/Sidebar'
import Extensions from './pages/Extensions'
import Packs from './pages/Packs'
import Ignored from './pages/Ignored'
import Settings from './pages/Settings'
import Diff from './pages/Diff'
import { useExtensionStore } from './stores/extension'
import { usePackStore } from './stores/pack'
import { Toaster } from './components/ui/Sonner'
import { focusSearchInput } from './lib/searchFocus'
import { MenuEvent } from '@shared/keybindings'

const Layout: Component<RouteSectionProps> = (props) => {
  const { extensions, ignoredExtensions, handleGetExtensions, handleGetIgnoredExtensions } =
    useExtensionStore()

  const { extensionPacks, handleGetExtensionPacks } = usePackStore()
  const navigate = useNavigate()

  // Initialize data on app mount
  onMount(() => {
    handleGetExtensions()
    handleGetExtensionPacks()
    handleGetIgnoredExtensions()
  })

  // Listen for menu-triggered navigation (e.g. Cmd+1~4, Cmd+,)
  onMount(() => {
    const handler = (_event: unknown, path: string) => navigate(path)
    window.electron.ipcRenderer.on(MenuEvent.navigate, handler)
    onCleanup(() => window.electron.ipcRenderer.removeListener(MenuEvent.navigate, handler))
  })

  // Listen for menu-triggered search focus (Cmd+F)
  onMount(() => {
    const handler = () => focusSearchInput()
    window.electron.ipcRenderer.on(MenuEvent.focusSearch, handler)
    onCleanup(() => window.electron.ipcRenderer.removeListener(MenuEvent.focusSearch, handler))
  })

  // Memos for counts
  const extensionsCount = () => extensions().length
  const packsCount = () => extensionPacks().length
  const ignoredExtensionsCount = () => ignoredExtensions().length

  return (
    <div class="dark:bg-scrim/20 flex h-screen w-screen overflow-hidden">
      {/* Sidebar */}
      <Sidebar
        extensionsCount={extensionsCount}
        packsCount={packsCount}
        ignoredExtensionsCount={ignoredExtensionsCount}
      />

      <div class="flex flex-1 overflow-hidden py-2 pr-2">
        <div class="bg-background border-divider/50 flex flex-1 flex-col overflow-hidden rounded-lg border">
          {props.children}
        </div>
      </div>
      {/* Main Content - inset panel */}
    </div>
  )
}

const App: Component = () => {
  return (
    <>
      <Router root={Layout}>
        <Route path="/" component={() => <Extensions />} />
        <Route path="/extensions" component={() => <Extensions />} />
        <Route path="/packs" component={() => <Packs />} />
        <Route path="/ignored" component={() => <Ignored />} />
        <Route path="/diff" component={() => <Diff />} />
        <Route path="/settings" component={() => <Settings />} />
      </Router>
      <Toaster />
    </>
  )
}

export default App

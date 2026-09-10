import type { Component } from 'solid-js'
import { Router, Route, type RouteSectionProps, useLocation, useNavigate } from '@solidjs/router'
import { Show, onMount, onCleanup } from 'solid-js'
import { Transition } from 'solid-transition-group'
import Sidebar from './components/Sidebar'
import Extensions from './pages/Extensions'
import Packs from './pages/Packs'
import Ignored from './pages/Ignored'
import Settings from './pages/Settings'
import { useExtensionStore } from './stores/extension'
import { usePackStore } from './stores/pack'
import { Toaster } from './components/ui/Sonner'

const Layout: Component<RouteSectionProps> = (props) => {
  const { extensions, ignoredExtensions, handleGetExtensions, handleGetIgnoredExtensions } =
    useExtensionStore()

  const { extensionPacks, handleGetExtensionPacks } = usePackStore()
  const navigate = useNavigate()
  const location = useLocation()

  // Initialize data on app mount
  onMount(() => {
    handleGetExtensions()
    handleGetExtensionPacks()
    handleGetIgnoredExtensions()
  })

  // Listen for menu-triggered navigation (e.g. Cmd+,)
  onMount(() => {
    const handler = (_event: unknown, path: string) => navigate(path)
    window.electron.ipcRenderer.on('navigate', handler)
    onCleanup(() => window.electron.ipcRenderer.removeListener('navigate', handler))
  })

  // Memos for counts
  const extensionsCount = () => extensions().length
  const packsCount = () => extensionPacks().length
  const ignoredExtensionsCount = () => ignoredExtensions().length

  return (
    <div class="flex h-screen w-screen overflow-hidden bg-black/20">
      {/* Sidebar */}
      <Sidebar
        extensionsCount={extensionsCount}
        packsCount={packsCount}
        ignoredExtensionsCount={ignoredExtensionsCount}
      />

      <div class="flex flex-1 overflow-hidden py-2 pr-2">
        <div class="bg-background relative flex flex-1 flex-col overflow-hidden rounded-lg border border-zinc-600/50">
          <Transition name="page-slide-fade" mode="outin">
            <Show when={location.pathname} keyed>
              <div class="absolute inset-0 flex flex-col overflow-hidden">{props.children}</div>
            </Show>
          </Transition>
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
        <Route path="/settings" component={() => <Settings />} />
      </Router>
      <Toaster />
    </>
  )
}

export default App

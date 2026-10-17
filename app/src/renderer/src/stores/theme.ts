import { createEffect, createRoot, createSignal } from 'solid-js'
import type { ThemeMode } from '@shared/settings'

const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')

const [themeMode, setThemeMode] = createSignal<ThemeMode>('system')
const [systemDark, setSystemDark] = createSignal(mediaQuery.matches)

export const resolvedTheme = (): Exclude<ThemeMode, 'system'> => {
  const mode = themeMode()
  return mode === 'system' ? (systemDark() ? 'dark' : 'light') : mode
}

// Keep <html> class in sync so CSS tokens follow the resolved theme
createRoot(() => {
  createEffect(() => {
    document.documentElement.classList.toggle('dark', resolvedTheme() === 'dark')
  })
})

mediaQuery.addEventListener('change', (event) => setSystemDark(event.matches))

export const applyTheme = (mode: ThemeMode): void => {
  setThemeMode(mode)
}

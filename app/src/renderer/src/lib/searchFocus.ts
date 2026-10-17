import { MenuEvent } from '@shared/keybindings'

export const SEARCH_INPUT_ID = 'search-input'

let activeSearchCount = 0

/** Report search box mount/unmount so the Find menu item can be enabled/disabled */
export function setSearchActive(active: boolean): void {
  activeSearchCount = Math.max(0, activeSearchCount + (active ? 1 : -1))
  window.electron.ipcRenderer.send(MenuEvent.searchAvailable, activeSearchCount > 0)
}

/** Focus the current page's search box and select its text */
export function focusSearchInput(): void {
  const input = document.getElementById(SEARCH_INPUT_ID) as HTMLInputElement | null
  if (!input) return
  input.focus()
  input.select()
}

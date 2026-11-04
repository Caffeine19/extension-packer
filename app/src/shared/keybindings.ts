export type KeybindingAction = { type: 'navigate'; path: string } | { type: 'focus-search' }

export interface Keybinding {
  id: string
  label: string
  description: string
  accelerator: string
  action: KeybindingAction
}

export const keybindings: Keybinding[] = [
  {
    id: 'navigate-extensions',
    label: 'Extensions',
    description: 'Go to the Extensions page',
    accelerator: 'CmdOrCtrl+1',
    action: { type: 'navigate', path: '/extensions' }
  },
  {
    id: 'navigate-packs',
    label: 'Packs',
    description: 'Go to the Packs page',
    accelerator: 'CmdOrCtrl+2',
    action: { type: 'navigate', path: '/packs' }
  },
  {
    id: 'navigate-ignored',
    label: 'Ignored',
    description: 'Go to the Ignored page',
    accelerator: 'CmdOrCtrl+3',
    action: { type: 'navigate', path: '/ignored' }
  },
  {
    id: 'navigate-diff',
    label: 'Diff',
    description: 'Go to the Diff page',
    accelerator: 'CmdOrCtrl+4',
    action: { type: 'navigate', path: '/diff' }
  },
  {
    id: 'navigate-settings',
    label: 'Settings',
    description: 'Go to the Settings page',
    accelerator: 'CmdOrCtrl+5',
    action: { type: 'navigate', path: '/settings' }
  },
  {
    id: 'open-settings',
    label: 'Settings…',
    description: 'Open Settings',
    accelerator: 'CmdOrCtrl+,',
    action: { type: 'navigate', path: '/settings' }
  },
  {
    id: 'focus-search',
    label: 'Find Search Box',
    description: 'Focus the search box on the current page',
    accelerator: 'CmdOrCtrl+F',
    action: { type: 'focus-search' }
  }
]

export function keybindingById(id: string): Keybinding {
  const keybinding = keybindings.find((item) => item.id === id)
  if (!keybinding) throw new Error(`Unknown keybinding: ${id}`)
  return keybinding
}

/** 'CmdOrCtrl+1' -> '⌘1' on macOS, 'Ctrl+1' elsewhere */
export function formatAccelerator(accelerator: string, isMac: boolean): string {
  const keys = accelerator.split('+')
  const key = keys.pop() ?? ''
  const modifiers: Record<string, string> = isMac
    ? { CmdOrCtrl: '⌘', Cmd: '⌘', Ctrl: '⌃', Alt: '⌥', Shift: '⇧' }
    : { CmdOrCtrl: 'Ctrl', Cmd: 'Ctrl', Ctrl: 'Ctrl', Alt: 'Alt', Shift: 'Shift' }
  const mods = keys.map((mod) => modifiers[mod] ?? mod)
  return isMac ? [...mods, key].join('') : [...mods, key].join('+')
}

/** IPC channel names for menu-driven renderer events */
export const MenuEvent = {
  navigate: 'navigate',
  focusSearch: 'focus-search',
  searchAvailable: 'search-available'
} as const

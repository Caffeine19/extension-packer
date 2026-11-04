import { app, shell, BrowserWindow, ipcMain, protocol, net, Menu, nativeTheme } from 'electron'
import { join } from 'path'
import { pathToFileURL } from 'url'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'
import {
  getPrimaryInstalledExtensions,
  getInstalledExtensions,
  getExtensionsDiff,
  uninstallExtensionsFromVariant,
  syncExtensionsBetweenVariants
} from './vscodeExtensions'
import {
  getExtensionPacks,
  createExtensionPack,
  updateExtensionPack,
  addExtensionToPack,
  removeExtensionFromPack,
  buildExtensionPack,
  uploadPackIcon,
  removePackIcon,
  deleteExtensionPack,
  installExtensionPack,
  uninstallExtensionPack,
  initPacksDirectory
} from './extensionPacks'
import { getIgnoredExtensions, toggleIgnoredExtension } from './ignoredExtensions'
import { getSettings, updateSettings } from './settings'
import {
  AddExtensionToPack,
  BuildExtensionPack,
  CreateExtensionPack,
  GetExtensionPacks,
  RemoveExtensionFromPack,
  UpdateExtensionPack,
  UploadPackIcon,
  RemovePackIcon,
  DeleteExtensionPack,
  InstallExtensionPack,
  UninstallExtensionPack
} from '@shared/pack'
import type {
  GetPrimaryExtensions,
  GetInstalledExtensions,
  GetIgnoredExtensions,
  ToggleIgnoredExtension,
  GetExtensionDiff,
  UninstallExtensions,
  SyncExtensions
} from '@shared/extension'
import type { GetSettings, UpdateSettings, ThemeMode } from '@shared/settings'
import { keybindingById, MenuEvent, type KeybindingAction } from '@shared/keybindings'
import { defineIPC, IPCChannel } from './utils/defineIPC'

// Register custom protocol for pack icons
protocol.registerSchemesAsPrivileged([
  { scheme: 'pack-icon', privileges: { bypassCSP: true, supportFetchAPI: true } }
])

function titleBarOverlayOptions(): Electron.TitleBarOverlayOptions {
  return {
    color: '#00000000',
    symbolColor: nativeTheme.shouldUseDarkColors ? '#ffffff' : '#000000',
    height: 40
  }
}

function applyTitleBarOverlayToAll(): void {
  if (process.platform === 'darwin') return
  for (const win of BrowserWindow.getAllWindows()) {
    win.setTitleBarOverlay(titleBarOverlayOptions())
  }
}

// Native chrome (title bar symbols, vibrancy tint) follows the configured theme
function syncNativeTheme(theme: ThemeMode): void {
  nativeTheme.themeSource = theme
  applyTitleBarOverlayToAll()
}

function createWindow(): BrowserWindow {
  const vibrancyOptions: Electron.BrowserWindowConstructorOptions = {
    vibrancy: 'under-window',
    backgroundColor: '#00000000', // transparent hexadecimal or anything with transparency,
    visualEffectState: 'active'
  }

  const customTitleBarOptions: Electron.BrowserWindowConstructorOptions = {
    titleBarOverlay: titleBarOverlayOptions(),
    titleBarStyle: 'hidden'
  }

  // Create the browser window.
  const mainWindow = new BrowserWindow({
    width: 900,
    height: 670,
    minWidth: 760,
    minHeight: 500,
    show: false,
    autoHideMenuBar: true,
    ...(process.platform === 'linux' ? { icon } : {}),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    },
    trafficLightPosition: { x: 20, y: 10 },

    ...customTitleBarOptions,
    ...vibrancyOptions
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  // HMR for renderer base on electron-vite cli.
  // Load the remote URL for development or the local html file for production.
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }

  return mainWindow
}

function buildMenu(mainWindow: BrowserWindow): void {
  const isMac = process.platform === 'darwin'

  const runAction = (action: KeybindingAction): void => {
    if (action.type === 'navigate') {
      mainWindow.webContents.send(MenuEvent.navigate, action.path)
    } else {
      mainWindow.webContents.send(MenuEvent.focusSearch)
    }
  }

  const keybindingMenuItem = (id: string): Electron.MenuItemConstructorOptions => {
    const keybinding = keybindingById(id)
    return {
      id: keybinding.id,
      label: keybinding.label,
      accelerator: keybinding.accelerator,
      click: () => runAction(keybinding.action)
    }
  }

  const template: Electron.MenuItemConstructorOptions[] = [
    ...(isMac
      ? [
          {
            label: app.name,
            submenu: [
              { role: 'about' as const },
              { type: 'separator' as const },
              keybindingMenuItem('open-settings'),
              { type: 'separator' as const },
              { role: 'services' as const },
              { type: 'separator' as const },
              { role: 'hide' as const },
              { role: 'hideOthers' as const },
              { role: 'unhide' as const },
              { type: 'separator' as const },
              { role: 'quit' as const }
            ]
          }
        ]
      : []),
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { role: 'selectAll' },
        { type: 'separator' },
        { ...keybindingMenuItem('focus-search'), enabled: false },
        ...(!isMac ? [{ type: 'separator' as const }, keybindingMenuItem('open-settings')] : [])
      ]
    },
    {
      label: 'View',
      submenu: [
        { role: 'reload' },
        { role: 'forceReload' },
        { role: 'toggleDevTools' },
        { type: 'separator' },
        { role: 'togglefullscreen' }
      ]
    },
    {
      label: 'Go',
      submenu: [
        keybindingMenuItem('navigate-extensions'),
        keybindingMenuItem('navigate-packs'),
        keybindingMenuItem('navigate-ignored'),
        keybindingMenuItem('navigate-diff'),
        keybindingMenuItem('navigate-settings')
      ]
    },
    {
      label: 'Window',
      submenu: [
        { role: 'minimize' },
        { role: 'zoom' },
        ...(isMac ? [{ type: 'separator' as const }, { role: 'front' as const }] : [])
      ]
    }
  ]

  const menu = Menu.buildFromTemplate(template)
  Menu.setApplicationMenu(menu)
}

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.whenReady().then(async () => {
  // Copy bundled packs to writable userData on first launch (production only)
  await initPacksDirectory()
  // Register protocol handler for pack icons
  protocol.handle('pack-icon', (request) => {
    const filePath = decodeURIComponent(request.url.replace('pack-icon://', ''))
    return net.fetch(pathToFileURL(filePath).href)
  })

  // Set app user model id for windows
  electronApp.setAppUserModelId('com.caffeinecat.extension-packer')

  // Default open or close DevTools by F12 in development
  // and ignore CommandOrControl + R in production.
  // see https://github.com/alex8088/electron-toolkit/tree/master/packages/utils
  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  defineIPC.on<(message: string) => string>(ipcMain, IPCChannel.PING, (_, message) => {
    console.log('Received ping:', message)
    return 'PONG'
  })

  defineIPC.handle<GetPrimaryExtensions>(ipcMain, IPCChannel.GET_PRIMARY_EXTENSIONS, async () => {
    try {
      const extensions = await getPrimaryInstalledExtensions()
      return { success: true, data: extensions }
    } catch (error) {
      console.error('Failed to get primary extensions:', error)
      return { success: false, msg: error instanceof Error ? error.message : 'Unknown error' }
    }
  })

  defineIPC.handle<GetInstalledExtensions>(
    ipcMain,
    IPCChannel.GET_INSTALLED_EXTENSIONS,
    async () => {
      try {
        const extensions = await getInstalledExtensions()
        return { success: true, data: extensions }
      } catch (error) {
        console.error('Failed to get installed extensions:', error)
        return { success: false, msg: error instanceof Error ? error.message : 'Unknown error' }
      }
    }
  )

  defineIPC.handle<GetExtensionPacks>(ipcMain, IPCChannel.GET_EXTENSION_PACKS, async () => {
    try {
      const packs = await getExtensionPacks()
      return { success: true, data: packs }
    } catch (error) {
      console.error('Failed to get extension packs:', error)
      return { success: false, msg: error instanceof Error ? error.message : 'Unknown error' }
    }
  })

  defineIPC.handle<CreateExtensionPack>(
    ipcMain,
    IPCChannel.CREATE_EXTENSION_PACK,
    async (_, packName, displayName, description, extensions) => {
      try {
        await createExtensionPack(packName, displayName, description, extensions)
        return { success: true, data: true }
      } catch (error) {
        console.error('Failed to create extension pack:', error)
        return { success: false, msg: error instanceof Error ? error.message : 'Unknown error' }
      }
    }
  )

  defineIPC.handle<UpdateExtensionPack>(
    ipcMain,
    IPCChannel.UPDATE_EXTENSION_PACK,
    async (_, packName, updates) => {
      try {
        await updateExtensionPack(packName, updates)
        return { success: true, data: true }
      } catch (error) {
        console.error('Failed to update extension pack:', error)
        return { success: false, msg: error instanceof Error ? error.message : 'Unknown error' }
      }
    }
  )

  defineIPC.handle<AddExtensionToPack>(
    ipcMain,
    IPCChannel.ADD_EXTENSION_TO_PACK,
    async (_, packName, extensionId) => {
      console.log('🚀 ~ index.ts ~ add-extension-to-pack:', packName, extensionId)
      try {
        await addExtensionToPack(packName, extensionId)
        return { success: true, data: true }
      } catch (error) {
        console.error('Failed to add extension to pack:', error)
        return { success: false, msg: error instanceof Error ? error.message : 'Unknown error' }
      }
    }
  )

  defineIPC.handle<RemoveExtensionFromPack>(
    ipcMain,
    IPCChannel.REMOVE_EXTENSION_FROM_PACK,
    async (_, packName, extensionId) => {
      try {
        await removeExtensionFromPack(packName, extensionId)
        return { success: true, data: true }
      } catch (error) {
        console.error('Failed to remove extension from pack:', error)
        return { success: false, msg: error instanceof Error ? error.message : 'Unknown error' }
      }
    }
  )

  defineIPC.handle<BuildExtensionPack>(
    ipcMain,
    IPCChannel.BUILD_EXTENSION_PACK,
    async (_, packName) => {
      try {
        const result = await buildExtensionPack(packName)
        return { success: true, data: { outputPath: result.outputPath } }
      } catch (error) {
        console.error('Failed to build extension pack:', error)
        return {
          success: false,
          msg: error instanceof Error ? error.message : 'Unknown error'
        }
      }
    }
  )

  defineIPC.handle<UploadPackIcon>(ipcMain, IPCChannel.UPLOAD_PACK_ICON, async (_, packName) => {
    try {
      const result = await uploadPackIcon(packName)
      return { success: true, data: { iconPath: result.iconPath } }
    } catch (error) {
      // User cancelled is not a real error
      if (error instanceof Error && error.message === 'No file selected') {
        return { success: false, msg: 'No file selected' }
      }
      console.error('Failed to upload pack icon:', error)
      return {
        success: false,
        msg: error instanceof Error ? error.message : 'Unknown error'
      }
    }
  })

  defineIPC.handle<RemovePackIcon>(ipcMain, IPCChannel.REMOVE_PACK_ICON, async (_, packName) => {
    try {
      await removePackIcon(packName)
      return { success: true, data: true }
    } catch (error) {
      console.error('Failed to remove pack icon:', error)
      return {
        success: false,
        msg: error instanceof Error ? error.message : 'Unknown error'
      }
    }
  })

  defineIPC.handle<DeleteExtensionPack>(
    ipcMain,
    IPCChannel.DELETE_EXTENSION_PACK,
    async (_, packName) => {
      try {
        await deleteExtensionPack(packName)
        return { success: true, data: true }
      } catch (error) {
        console.error('Failed to delete extension pack:', error)
        return {
          success: false,
          msg: error instanceof Error ? error.message : 'Unknown error'
        }
      }
    }
  )

  defineIPC.handle<InstallExtensionPack>(
    ipcMain,
    IPCChannel.INSTALL_EXTENSION_PACK,
    async (_, packName) => {
      try {
        await installExtensionPack(packName)
        return { success: true, data: true }
      } catch (error) {
        console.error('Failed to install extension pack:', error)
        return {
          success: false,
          msg: error instanceof Error ? error.message : 'Unknown error'
        }
      }
    }
  )

  defineIPC.handle<UninstallExtensionPack>(
    ipcMain,
    IPCChannel.UNINSTALL_EXTENSION_PACK,
    async (_, packName) => {
      try {
        await uninstallExtensionPack(packName)
        return { success: true, data: true }
      } catch (error) {
        console.error('Failed to uninstall extension pack:', error)
        return {
          success: false,
          msg: error instanceof Error ? error.message : 'Unknown error'
        }
      }
    }
  )

  // Handle ignored extensions
  defineIPC.handle<GetIgnoredExtensions>(ipcMain, IPCChannel.GET_IGNORED_EXTENSIONS, async () => {
    try {
      const data = await getIgnoredExtensions()
      return { success: true, data }
    } catch (error) {
      console.error('Failed to get ignored extensions:', error)
      return {
        success: false,
        msg: error instanceof Error ? error.message : 'Unknown error'
      }
    }
  })

  defineIPC.handle<ToggleIgnoredExtension>(
    ipcMain,
    IPCChannel.TOGGLE_IGNORED_EXTENSION,
    async (_, extensionId: string) => {
      try {
        const isNowIgnored = await toggleIgnoredExtension(extensionId)
        return { success: true, data: isNowIgnored }
      } catch (error) {
        console.error('Failed to toggle ignored extension:', error)
        return {
          success: false,
          msg: error instanceof Error ? error.message : 'Unknown error'
        }
      }
    }
  )

  // Handle extension diff between stable and insiders
  defineIPC.handle<GetExtensionDiff>(ipcMain, IPCChannel.GET_EXTENSION_DIFF, async () => {
    try {
      const diff = await getExtensionsDiff()
      return { success: true, data: diff }
    } catch (error) {
      console.error('Failed to get extension diff:', error)
      return { success: false, msg: error instanceof Error ? error.message : 'Unknown error' }
    }
  })

  defineIPC.handle<UninstallExtensions>(
    ipcMain,
    IPCChannel.UNINSTALL_EXTENSIONS,
    async (_, variant: string, extensionIds: string[]) => {
      try {
        await uninstallExtensionsFromVariant(variant, extensionIds)
        return { success: true, data: true }
      } catch (error) {
        console.error('Failed to uninstall extensions:', error)
        return { success: false, msg: error instanceof Error ? error.message : 'Unknown error' }
      }
    }
  )

  defineIPC.handle<SyncExtensions>(
    ipcMain,
    IPCChannel.SYNC_EXTENSIONS,
    async (_, sourceVariant: string, targetVariant: string, extensionIds: string[]) => {
      try {
        await syncExtensionsBetweenVariants(sourceVariant, targetVariant, extensionIds)
        return { success: true, data: true }
      } catch (error) {
        console.error('Failed to sync extensions:', error)
        return { success: false, msg: error instanceof Error ? error.message : 'Unknown error' }
      }
    }
  )

  // Handle settings
  defineIPC.handle<GetSettings>(ipcMain, IPCChannel.GET_SETTINGS, async () => {
    try {
      const settings = await getSettings()
      return { success: true, data: settings }
    } catch (error) {
      console.error('Failed to get settings:', error)
      return { success: false, msg: error instanceof Error ? error.message : 'Unknown error' }
    }
  })

  defineIPC.handle<UpdateSettings>(ipcMain, IPCChannel.UPDATE_SETTINGS, async (_, settings) => {
    try {
      const updated = await updateSettings(settings)
      if (settings.theme !== undefined) {
        syncNativeTheme(updated.theme)
      }
      return { success: true, data: updated }
    } catch (error) {
      console.error('Failed to update settings:', error)
      return { success: false, msg: error instanceof Error ? error.message : 'Unknown error' }
    }
  })

  // Native chrome (title bar symbols, vibrancy tint) follows the configured theme
  syncNativeTheme((await getSettings()).theme)
  nativeTheme.on('updated', applyTitleBarOverlayToAll)

  // Toggle Find menu item based on renderer-reported search box availability
  ipcMain.on(MenuEvent.searchAvailable, (_, available: boolean) => {
    const findItem = Menu.getApplicationMenu()?.getMenuItemById(keybindingById('focus-search').id)
    if (findItem) findItem.enabled = available
  })

  const mainWindow = createWindow()
  buildMenu(mainWindow)

  app.on('activate', function () {
    // On macOS it's common to re-create a window in the app when the
    // dock icon is clicked and there are no other windows open.
    if (BrowserWindow.getAllWindows().length === 0) {
      const win = createWindow()
      buildMenu(win)
    }
  })
})

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

// In this file you can include the rest of your app's specific main process
// code. You can also put them in separate files and require them here.

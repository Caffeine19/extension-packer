import * as fs from 'fs/promises'
import * as path from 'path'
import * as os from 'os'
import type {
  InstalledExtension,
  DiffEntry,
  VersionDiffEntry,
  ExtensionDiff
} from '@shared/extension'
import { loadSettings } from './settings'

// Helper function to convert icon file to base64 data URL
async function getIconDataUrl(iconPath: string): Promise<string | undefined> {
  try {
    const iconData = await fs.readFile(iconPath)
    const ext = path.extname(iconPath).toLowerCase()
    let mimeType = 'image/png' // default

    switch (ext) {
      case '.png':
        mimeType = 'image/png'
        break
      case '.jpg':
      case '.jpeg':
        mimeType = 'image/jpeg'
        break
      case '.svg':
        mimeType = 'image/svg+xml'
        break
      case '.gif':
        mimeType = 'image/gif'
        break
      case '.webp':
        mimeType = 'image/webp'
        break
    }

    return `data:${mimeType};base64,${iconData.toString('base64')}`
  } catch (error) {
    console.warn(`Failed to read icon file: ${iconPath}`, error)
    return undefined
  }
}

// copy from raycast/vscode extension, no need to modify this file
// @link https://github.com/raycast/extensions/blob/48e820c8fe382b16cf90f3ddea95e7e7e7819c3e/extensions/visual-studio-code-recent-projects/src/lib/vscode.ts

// VS Code extension metadata interfaces
interface ExtensionMetaRoot {
  identifier: ExtensionIdentifier
  version: string
  location: ExtensionLocation | string
  metadata?: ExtensionMetadata
}

interface ExtensionIdentifier {
  id: string
  uuid: string
}

interface ExtensionLocation {
  $mid: number
  fsPath: string
  path: string
  scheme: string
}

interface ExtensionMetadata {
  id: string
  publisherId?: string
  publisherDisplayName?: string
  targetPlatform?: string
  isApplicationScoped?: boolean
  updated?: boolean
  isPreReleaseVersion: boolean
  installedTimestamp?: number
  preRelease?: boolean
}

interface PackageJSONInfo {
  displayName?: string
  icon?: string
  preview?: boolean
  categories?: string[]
}

// VS Code variants and their folder schemes
const buildSchemes: Record<string, string> = {
  'Visual Studio Code': 'vscode',
  'Visual Studio Code - Insiders': 'vscode-insiders',
  Cursor: 'cursor',
  VSCodium: 'vscode-oss',
  Positron: 'positron',
  Windsurf: 'windsurf'
}

/**
 * Check if a file exists
 */
async function fileExists(filePath: string): Promise<boolean> {
  try {
    await fs.access(filePath)
    return true
  } catch {
    return false
  }
}

/**
 * Extract NLS (National Language Support) variable from text like "%displayName%"
 */
function getNLSVariable(text: string | undefined): string | undefined {
  if (!text) return text
  const match = text.match(/%(.+)%/)
  return match ? match[1] : undefined
}

/**
 * Read and parse package.json for an extension to get display info
 */
async function getPackageJSONInfo(packagePath: string): Promise<PackageJSONInfo | undefined> {
  try {
    if (!(await fileExists(packagePath))) return undefined

    const packageData = await fs.readFile(packagePath, { encoding: 'utf-8' })
    const packageJSON = JSON.parse(packageData)

    let displayName = packageJSON.displayName as string | undefined
    const iconFilename = packageJSON.icon as string | undefined
    const folder = path.dirname(packagePath)

    // Handle NLS (localization) for display name
    const nlsVariable = getNLSVariable(displayName)
    if (nlsVariable && nlsVariable.length > 0) {
      const nlsFilename = path.join(folder, 'package.nls.json')
      try {
        if (await fileExists(nlsFilename)) {
          const nlsContent = await fs.readFile(nlsFilename, { encoding: 'utf-8' })
          const nlsJSON = JSON.parse(nlsContent)
          const displayNameNLS = nlsJSON[nlsVariable] as string | undefined
          if (displayNameNLS && displayNameNLS.length > 0) {
            displayName = displayNameNLS
          }
        }
      } catch {
        // Ignore NLS errors
      }
    }

    const preview = packageJSON.preview as boolean | undefined
    const categories = packageJSON.categories as string[] | undefined
    const iconPath = iconFilename ? path.join(folder, iconFilename) : undefined
    const icon = iconPath ? await getIconDataUrl(iconPath) : undefined

    return {
      displayName,
      icon,
      preview,
      categories
    }
  } catch {
    return undefined
  }
}

/**
 * Get extensions for a specific VS Code build scheme
 */
async function getExtensionsForScheme(scheme: string): Promise<InstalledExtension[]> {
  const extensionsRootFolder = path.join(os.homedir(), `.${scheme}/extensions`)
  const extensionsManifestFilename = path.join(extensionsRootFolder, 'extensions.json')

  if (!(await fileExists(extensionsManifestFilename))) {
    return []
  }

  try {
    const data = await fs.readFile(extensionsManifestFilename, { encoding: 'utf-8' })
    const extensions = JSON.parse(data) as ExtensionMetaRoot[] | undefined

    if (!extensions || extensions.length === 0) {
      return []
    }

    const result: InstalledExtension[] = []

    for (const ext of extensions) {
      const extFsPath =
        typeof ext.location === 'string'
          ? path.join(extensionsRootFolder, ext.location)
          : (ext.location.fsPath ?? ext.location.path)

      const packageFilename = path.join(extFsPath, 'package.json')
      const pkgInfo = await getPackageJSONInfo(packageFilename)

      result.push({
        id: ext.identifier.id,
        name: pkgInfo?.displayName || ext.identifier.id,
        version: ext.version,
        preRelease: ext.metadata?.preRelease,
        icon: pkgInfo?.icon,
        updated: ext.metadata?.updated,
        fsPath: extFsPath,
        publisherId: ext.metadata?.publisherId,
        publisherDisplayName: ext.metadata?.publisherDisplayName,
        preview: pkgInfo?.preview,
        installedTimestamp: ext.metadata?.installedTimestamp,
        categories: pkgInfo?.categories
      })
    }

    return result
  } catch (error) {
    console.error(`Failed to read extensions for scheme ${scheme}:`, error)
    return []
  }
}

/**
 * Get all installed VS Code extensions from all detected editors
 */
export async function getInstalledExtensions(): Promise<{
  [buildName: string]: InstalledExtension[]
}> {
  const result: { [buildName: string]: InstalledExtension[] } = {}

  // Check each VS Code variant
  for (const [buildName, scheme] of Object.entries(buildSchemes)) {
    const extensions = await getExtensionsForScheme(scheme)
    if (extensions.length > 0) {
      result[buildName] = extensions
    }
  }

  return result
}

/**
 * Get installed extensions for the primary VS Code installation only
 */
export async function getPrimaryInstalledExtensions(): Promise<InstalledExtension[]> {
  const settings = await loadSettings()
  const scheme = settings.useInsiders ? 'vscode-insiders' : 'vscode'
  return getExtensionsForScheme(scheme)
}

function toDiffEntry(ext: InstalledExtension): DiffEntry {
  return {
    id: ext.id,
    name: ext.name,
    version: ext.version,
    preRelease: ext.preRelease,
    icon: ext.icon,
    publisherDisplayName: ext.publisherDisplayName
  }
}

/**
 * Compare installed extensions between VS Code Stable and Insiders
 */
export async function getExtensionsDiff(): Promise<ExtensionDiff> {
  const [stable, insiders] = await Promise.all([
    getExtensionsForScheme('vscode'),
    getExtensionsForScheme('vscode-insiders')
  ])

  const stableMap = new Map(stable.map((e) => [e.id, e]))
  const insidersMap = new Map(insiders.map((e) => [e.id, e]))

  const onlyInInsiders: DiffEntry[] = []
  const onlyInStable: DiffEntry[] = []
  const versionDiffs: VersionDiffEntry[] = []
  const common: DiffEntry[] = []

  for (const ext of insiders) {
    const stableExt = stableMap.get(ext.id)
    if (!stableExt) {
      onlyInInsiders.push(toDiffEntry(ext))
    } else if (stableExt.version !== ext.version) {
      versionDiffs.push({
        id: ext.id,
        name: ext.name,
        icon: ext.icon,
        publisherDisplayName: ext.publisherDisplayName,
        stableVersion: stableExt.version,
        insidersVersion: ext.version,
        preRelease: ext.preRelease
      })
    } else {
      common.push(toDiffEntry(ext))
    }
  }

  for (const ext of stable) {
    if (!insidersMap.has(ext.id)) {
      onlyInStable.push(toDiffEntry(ext))
    }
  }

  // Sort alphabetically by name
  const byName = (a: DiffEntry, b: DiffEntry) => a.name.localeCompare(b.name)
  const byNameVD = (a: VersionDiffEntry, b: VersionDiffEntry) => a.name.localeCompare(b.name)
  onlyInInsiders.sort(byName)
  onlyInStable.sort(byName)
  versionDiffs.sort(byNameVD)
  common.sort(byName)

  return { onlyInInsiders, onlyInStable, versionDiffs, common }
}

// ─── Uninstall & Sync ────────────────────────────────────────────────────────

function getExtensionsDir(scheme: string): string {
  return path.join(os.homedir(), `.${scheme}`, 'extensions')
}

async function readExtensionsJson(scheme: string): Promise<ExtensionMetaRoot[]> {
  const jsonPath = path.join(getExtensionsDir(scheme), 'extensions.json')
  try {
    const data = await fs.readFile(jsonPath, 'utf-8')
    return JSON.parse(data) || []
  } catch {
    return []
  }
}

async function writeExtensionsJson(scheme: string, extensions: ExtensionMetaRoot[]): Promise<void> {
  const dir = getExtensionsDir(scheme)
  await fs.mkdir(dir, { recursive: true })
  const jsonPath = path.join(dir, 'extensions.json')
  await fs.writeFile(jsonPath, JSON.stringify(extensions, null, 2))
}

function resolveFolderPath(scheme: string, entry: ExtensionMetaRoot): string | undefined {
  if (typeof entry.location === 'string') {
    return path.join(getExtensionsDir(scheme), entry.location)
  }
  return entry.location?.fsPath ?? entry.location?.path
}

/**
 * Uninstall extensions from a specific VS Code variant by deleting their folders
 * and removing entries from extensions.json.
 */
export async function uninstallExtensionsFromVariant(
  scheme: string,
  extensionIds: string[]
): Promise<void> {
  const extensions = await readExtensionsJson(scheme)
  const idSet = new Set(extensionIds)

  for (const ext of extensions) {
    if (!idSet.has(ext.identifier.id)) continue
    const folderPath = resolveFolderPath(scheme, ext)
    if (folderPath) {
      try {
        await fs.rm(folderPath, { recursive: true, force: true })
        console.log(`Deleted extension folder: ${folderPath}`)
      } catch (error) {
        console.warn(`Could not delete extension folder: ${folderPath}`, error)
      }
    }
  }

  const remaining = extensions.filter((e) => !idSet.has(e.identifier.id))
  await writeExtensionsJson(scheme, remaining)
}

/**
 * Copy extensions from one VS Code variant to another.
 * Copies the extension folder and updates the target's extensions.json.
 */
export async function syncExtensionsBetweenVariants(
  sourceScheme: string,
  targetScheme: string,
  extensionIds: string[]
): Promise<void> {
  const sourceExtensions = await readExtensionsJson(sourceScheme)
  const targetExtensions = await readExtensionsJson(targetScheme)
  const targetDir = getExtensionsDir(targetScheme)
  const idSet = new Set(extensionIds)

  await fs.mkdir(targetDir, { recursive: true })

  for (const ext of sourceExtensions) {
    if (!idSet.has(ext.identifier.id)) continue

    const sourceFolderPath = resolveFolderPath(sourceScheme, ext)
    if (!sourceFolderPath) continue

    const folderName = path.basename(sourceFolderPath)
    const targetFolderPath = path.join(targetDir, folderName)

    // Remove existing target folder if present (different version)
    const existingIdx = targetExtensions.findIndex((e) => e.identifier.id === ext.identifier.id)
    if (existingIdx > -1) {
      const oldPath = resolveFolderPath(targetScheme, targetExtensions[existingIdx])
      if (oldPath && oldPath !== targetFolderPath) {
        try {
          await fs.rm(oldPath, { recursive: true, force: true })
        } catch {
          // ignore
        }
      }
      targetExtensions.splice(existingIdx, 1)
    }

    // Copy folder
    try {
      await fs.cp(sourceFolderPath, targetFolderPath, { recursive: true, force: true })
      console.log(`Synced extension: ${ext.identifier.id} → ${targetScheme}`)
    } catch (error) {
      console.warn(`Failed to copy extension folder: ${sourceFolderPath}`, error)
      continue
    }

    // Add entry to target extensions.json
    targetExtensions.push({
      ...ext,
      location: {
        $mid: 1,
        fsPath: targetFolderPath,
        path: targetFolderPath,
        scheme: 'file'
      },
      metadata: {
        ...ext.metadata,
        id: ext.metadata?.id ?? ext.identifier.id,
        isPreReleaseVersion: ext.metadata?.isPreReleaseVersion ?? false,
        installedTimestamp: Date.now()
      }
    })
  }

  await writeExtensionsJson(targetScheme, targetExtensions)
}

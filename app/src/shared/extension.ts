import type { Result } from './result'

export interface InstalledExtension {
  id: string
  name: string
  version: string
  preRelease?: boolean
  icon?: string
  updated?: boolean
  fsPath: string
  publisherId?: string
  publisherDisplayName?: string
  preview?: boolean
  installedTimestamp?: number
  categories?: string[]
}

export type GetPrimaryExtensions = () => Promise<Result<InstalledExtension[]>>

export type GetInstalledExtensions = () => Promise<
  Result<{ [buildName: string]: InstalledExtension[] }>
>

export type GetIgnoredExtensions = () => Promise<Result<string[]>>

export type ToggleIgnoredExtension = (extensionId: string) => Promise<Result<boolean>>

export type ClearIgnoredExtensions = () => Promise<Result<void>>

// Diff types
export interface DiffEntry {
  id: string
  name: string
  version: string
  preRelease?: boolean
  icon?: string
  publisherDisplayName?: string
}

export interface VersionDiffEntry {
  id: string
  name: string
  icon?: string
  publisherDisplayName?: string
  stableVersion: string
  insidersVersion: string
  preRelease?: boolean
}

export interface ExtensionDiff {
  onlyInInsiders: DiffEntry[]
  onlyInStable: DiffEntry[]
  versionDiffs: VersionDiffEntry[]
  common: DiffEntry[]
}

export type GetExtensionDiff = () => Promise<Result<ExtensionDiff>>

export type UninstallExtensions = (
  variant: string,
  extensionIds: string[]
) => Promise<Result<boolean>>

export type SyncExtensions = (
  sourceVariant: string,
  targetVariant: string,
  extensionIds: string[]
) => Promise<Result<boolean>>

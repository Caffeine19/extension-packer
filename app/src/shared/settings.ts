import type { Result } from './result'

export type ThemeMode = 'system' | 'light' | 'dark'

export interface AppSettings {
  useInsiders: boolean
  theme: ThemeMode
}

export const defaultSettings: AppSettings = {
  useInsiders: false,
  theme: 'system'
}

export type GetSettings = () => Promise<Result<AppSettings>>

export type UpdateSettings = (settings: Partial<AppSettings>) => Promise<Result<AppSettings>>

import { createSignal } from 'solid-js'
import type { ExtensionDiff } from '@shared/extension'

const [diff, setDiff] = createSignal<ExtensionDiff | null>(null)
const [diffLoading, setDiffLoading] = createSignal(false)
const [diffError, setDiffError] = createSignal<string>('')

const handleGetExtensionDiff = async (): Promise<void> => {
  setDiffLoading(true)
  setDiffError('')
  try {
    const result = await window.api.getExtensionDiff()
    if (result.success && result.data) {
      setDiff(result.data)
    } else {
      setDiffError(result.msg || 'Failed to get extension diff')
    }
  } catch (error) {
    console.error('Failed to get extension diff:', error)
    setDiffError('Failed to get extension diff')
  } finally {
    setDiffLoading(false)
  }
}

export const useDiffStore = () => ({
  diff,
  setDiff,
  diffLoading,
  setDiffLoading,
  diffError,
  setDiffError,
  handleGetExtensionDiff
})

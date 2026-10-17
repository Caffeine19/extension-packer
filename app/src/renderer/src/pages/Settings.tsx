import type { Component } from 'solid-js'
import { onMount } from 'solid-js'
import { useSettingsStore } from '../stores/settings'
import type { ThemeMode } from '@shared/settings'
import { Checkbox, CheckboxLabel } from '../components/ui/Checkbox'
import { RadioGroup, RadioGroupItem, RadioGroupItemLabel } from '../components/ui/RadioGroup'

const Settings: Component = () => {
  const { settings, handleGetSettings, handleUpdateSettings } = useSettingsStore()

  onMount(() => {
    handleGetSettings()
  })

  return (
    <div class="bg-background flex flex-1 flex-col overflow-hidden">
      <main class="flex flex-1 flex-col overflow-hidden p-6 pt-4">
        <h2 class="text-2xl font-bold tracking-tight">Settings</h2>

        <div class="mt-6 space-y-6">
          <div class="flex flex-col gap-2">
            <p class="text-foreground text-sm">Appearance</p>

            <RadioGroup
              value={settings().theme}
              onChange={(theme: string) => handleUpdateSettings({ theme: theme as ThemeMode })}
              class="flex items-center gap-6"
            >
              <RadioGroupItem value="system">
                <RadioGroupItemLabel>System</RadioGroupItemLabel>
              </RadioGroupItem>
              <RadioGroupItem value="light">
                <RadioGroupItemLabel>Light</RadioGroupItemLabel>
              </RadioGroupItem>
              <RadioGroupItem value="dark">
                <RadioGroupItemLabel>Dark</RadioGroupItemLabel>
              </RadioGroupItem>
            </RadioGroup>

            <p class="text-muted-foreground text-xs">
              System follows the appearance of your operating system.
            </p>
          </div>

          <div class="flex flex-col gap-2">
            <p class="text-foreground text-sm">Use Insiders Version</p>

            <Checkbox
              class="items-center"
              checked={settings().useInsiders}
              onChange={(checked: boolean) => handleUpdateSettings({ useInsiders: checked })}
            >
              <CheckboxLabel class="text-muted-foreground">
                When enabled, extensions will be read from and installed to VS Code Insiders instead
                of the stable version.
              </CheckboxLabel>
            </Checkbox>
          </div>
        </div>
      </main>
    </div>
  )
}

export default Settings

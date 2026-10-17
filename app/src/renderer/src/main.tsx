import './assets/main.css'

import { render } from 'solid-js/web'
import App from './App'
import { useSettingsStore } from './stores/settings'

// Resolve the saved theme before first paint to avoid a wrong-theme flash
const { handleGetSettings } = useSettingsStore()
handleGetSettings()
  .catch(() => undefined)
  .finally(() => {
    render(() => <App />, document.getElementById('root') as HTMLElement)
  })

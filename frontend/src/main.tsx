import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { I18nProvider } from './i18n/I18nProvider'
import { installApiLanguage } from './i18n/installApiLanguage'
import { registerServiceWorker } from './services/serviceWorker'
import { ThemeProvider } from './theme/ThemeProvider'

installApiLanguage()
registerServiceWorker()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider>
      <I18nProvider>
        <App />
      </I18nProvider>
    </ThemeProvider>
  </StrictMode>,
)

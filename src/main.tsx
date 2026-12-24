import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import './index.css'
import { App } from './App'
import { AppProvider } from './ui/hooks'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* Sans transitions : l'animation continue du terrain pourrait retarder la navigation. */}
    <HashRouter useTransitions={false}>
      <AppProvider>
        <App />
      </AppProvider>
    </HashRouter>
  </StrictMode>,
)

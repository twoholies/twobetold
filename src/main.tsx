import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router'
import App from './App'
import './index.css'
import { loadUserFonts } from './lib/fonts'
import { startCloudBackup } from './lib/cloud'
import { startViewportFit } from './lib/viewport'

// before anything opens the database: it adds a hook that notices changes
startCloudBackup()
startViewportFit()
loadUserFonts().catch(console.error)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HashRouter>
      <App />
    </HashRouter>
  </StrictMode>,
)

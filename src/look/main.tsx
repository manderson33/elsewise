import { createRoot } from 'react-dom/client'
import '@fontsource-variable/newsreader'
import '@fontsource-variable/inter'
import '@fontsource/ibm-plex-mono/latin-400.css'
import './look.css'
import { App } from './App'

createRoot(document.getElementById('root')!).render(<App />)

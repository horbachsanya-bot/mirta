import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/onest'
import './styles.css'
import App from './App'
import { restore } from './keep'

void restore().then(() => createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>))

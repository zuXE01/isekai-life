import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { loadContent } from './content'
import { createSlots } from './platform/slots'
import Library from './ui/Library'

const root = createRoot(document.getElementById('root')!)
const content = loadContent()
try {
  const slots = createSlots(localStorage)
  root.render(<StrictMode><Library content={content} slots={slots} /></StrictMode>)
} catch {
  root.render(<main role="alert">Could not open saved lives. Check browser storage and reload. Your original save has been preserved.</main>)
}

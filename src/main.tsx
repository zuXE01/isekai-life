import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { loadContent } from './content'
import { localSaveStore } from './platform/save'
import { createGameStore } from './store/game'
import App from './ui/App.tsx'

const content = loadContent()
const store = createGameStore(localSaveStore, content)
void store.getState().init()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App store={store} content={content} />
  </StrictMode>,
)

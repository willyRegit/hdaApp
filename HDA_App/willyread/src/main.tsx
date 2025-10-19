import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'

const rootEl = document.getElementById('root')!
const root = createRoot(rootEl)

function ErrorView({ message }: { message: string }) {
  return (
    <div style={{padding:16, fontFamily:'system-ui, sans-serif'}}>
      <h1 style={{fontSize:20, marginBottom:8}}>Une erreur est survenue</h1>
      <pre style={{whiteSpace:'pre-wrap'}}>{message}</pre>
      <button onClick={()=>location.reload()} style={{marginTop:12, padding:'8px 12px', borderRadius:8, border:'1px solid #ccc'}}>Recharger</button>
    </div>
  )
}

function showError(e: unknown) {
  const msg = e instanceof Error ? (e.stack || e.message) : String(e)
  root.render(<ErrorView message={msg} />)
}

async function bootstrap() {
  try {
    const mod = await import('./App.tsx')
    const App = mod.default
    root.render(
      <StrictMode>
        <App />
      </StrictMode>
    )
  } catch (e) {
    showError(e)
  }
}

window.addEventListener('error', (e) => showError(e.error || e.message))
window.addEventListener('unhandledrejection', (e) => showError(e.reason || 'Unhandled rejection'))

bootstrap()

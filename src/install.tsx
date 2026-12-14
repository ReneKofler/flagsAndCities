import { useState, useEffect } from 'react'
import { Download } from 'lucide-react'

interface InstallEvent extends Event {
  prompt(): Promise<{ outcome: 'accepted' | 'dismissed' }>
}

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js', { updateViaCache:'none' })
    .catch(error => console.warn('Offline-Modus nicht verfügbar', error))
}

// Keep the prompt available even if Chrome offers it during a round.
let pending: InstallEvent | undefined
const changes = new EventTarget()
function setPrompt(event?: InstallEvent) {
  pending = event
  changes.dispatchEvent(new Event('change'))
}

window.addEventListener('beforeinstallprompt', event => {
  if (matchMedia('(display-mode: standalone)').matches) return
  event.preventDefault()
  setPrompt(event as InstallEvent)
})
window.addEventListener('appinstalled', () => setPrompt())

export function InstallButton() {
  const [available, setAvailable] = useState(!!pending)
  useEffect(() => {
    const sync = () => setAvailable(!!pending)
    sync()
    changes.addEventListener('change', sync)
    return () => changes.removeEventListener('change', sync)
  }, [])

  async function install() {
    if (!pending) return
    const event = pending
    setPrompt()
    try { await event.prompt() }
    catch (error) { console.warn('Installation über das Chrome-Menü möglich', error) }
  }
  return available ? <button className="soft install" onClick={install}>
    <Download size={20} strokeWidth={2.5}/> Installieren
  </button> : null
}

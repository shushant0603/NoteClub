import { useEffect, useState } from 'react'
import { Download, Share } from 'lucide-react'

function isMacSafari() {
  const userAgent = navigator.userAgent
  const platform = navigator.userAgentData?.platform || navigator.platform || ''
  return /Mac/i.test(platform)
    && /Safari/i.test(userAgent)
    && !/(Chrome|Chromium|CriOS|Edg|OPR|Firefox|FxiOS)/i.test(userAgent)
}

function isEmbeddedBrowser() {
  return /\bCode\/|\bElectron\//i.test(navigator.userAgent)
}

function isStandalone() {
  return window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true
}

export default function InstallAppButton() {
  const [installPrompt, setInstallPrompt] = useState(null)
  const [showInstallHelp, setShowInstallHelp] = useState(false)
  const [installed, setInstalled] = useState(isStandalone)
  const safari = isMacSafari()

  useEffect(() => {
    const handleInstallPrompt = (event) => {
      event.preventDefault()
      setInstallPrompt(event)
    }
    const handleInstalled = () => {
      setInstalled(true)
      setInstallPrompt(null)
    }
    const displayMode = window.matchMedia('(display-mode: standalone)')
    const handleDisplayModeChange = () => setInstalled(isStandalone())

    window.addEventListener('beforeinstallprompt', handleInstallPrompt)
    window.addEventListener('appinstalled', handleInstalled)
    displayMode.addEventListener?.('change', handleDisplayModeChange)
    return () => {
      window.removeEventListener('beforeinstallprompt', handleInstallPrompt)
      window.removeEventListener('appinstalled', handleInstalled)
      displayMode.removeEventListener?.('change', handleDisplayModeChange)
    }
  }, [])

  if (installed) return null

  const handleClick = async () => {
    if (installPrompt) {
      await installPrompt.prompt()
      await installPrompt.userChoice
      setInstallPrompt(null)
      return
    }
    setShowInstallHelp((visible) => !visible)
  }

  return (
    <div className="install-app">
      <button className="install-app-button" type="button" onClick={handleClick} aria-expanded={showInstallHelp}>
        {safari ? <Share size={15} /> : <Download size={15} />}
        <span>Install app</span>
      </button>
      {showInstallHelp && (
        <div className="install-app-popover" role="status">
          {safari
            ? <>To install on Mac: click <strong>Share → Add to Dock</strong>.</>
            : isEmbeddedBrowser()
              ? <>Open this site in <strong>Chrome, Edge, or Safari</strong> to install it. In Safari, use <strong>Share → Add to Dock</strong>.</>
              : <>Open your browser menu and choose <strong>Install Note Club</strong> or <strong>Add to Home Screen</strong>. If that option is missing, this browser may not support app installation.</>}
        </div>
      )}
    </div>
  )
}

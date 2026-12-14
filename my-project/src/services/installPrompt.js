let deferredPrompt = null
let listening = false
const subscribers = new Set()

function notifySubscribers() {
  subscribers.forEach((subscriber) => subscriber(deferredPrompt))
}

export function captureInstallPrompt(event) {
  event.preventDefault()
  deferredPrompt = event
  notifySubscribers()
}

export function listenForInstallPrompt() {
  if (listening) return
  listening = true
  window.addEventListener('beforeinstallprompt', captureInstallPrompt)
}

export function getDeferredInstallPrompt() {
  return deferredPrompt
}

export function subscribeToInstallPrompt(subscriber) {
  subscribers.add(subscriber)
  return () => subscribers.delete(subscriber)
}

export function clearDeferredInstallPrompt(prompt) {
  if (deferredPrompt !== prompt) return
  deferredPrompt = null
  notifySubscribers()
}

/** Feature 077: service worker que deixa o app abrir sem sinal (só em produção). */
export function registerServiceWorker() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Sem worker o app segue como antes: só não abre sem sinal.
    })
  })
}

/** Sair da conta: o worker apaga a cópia guardada do aplicativo (higiene, C7). */
export function clearShellCache() {
  if (!('serviceWorker' in navigator)) return
  navigator.serviceWorker.controller?.postMessage({ type: 'clear-cache' })
}

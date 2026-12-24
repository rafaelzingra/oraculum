import { useSyncExternalStore } from 'react'

const QUERY = '(any-pointer: fine)'

function subscribe(onChange: () => void) {
  const media = window.matchMedia(QUERY)
  media.addEventListener('change', onChange)
  return () => media.removeEventListener('change', onChange)
}

/** Há mouse ou trackpad entre os dispositivos de entrada: as ações do compromisso ficam à vista (Feature 061). */
export function usePointerFine(): boolean {
  return useSyncExternalStore(subscribe, () => window.matchMedia(QUERY).matches, () => false)
}

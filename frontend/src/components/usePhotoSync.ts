import { useEffect, useRef } from 'react'
import { runPhotoSync } from '../services/productPhoto'

/**
 * Chama o lote de fotos quando alguma resposta traz {@code photoPending}, repetindo enquanto houver progresso
 * (Solutions, Fluxo). {@code refresh} recarrega a lista da tela; o laço para ao sair da tela.
 */
export function usePhotoSync(hasPending: boolean, refresh: () => Promise<void>) {
  const refreshRef = useRef(refresh)
  useEffect(() => { refreshRef.current = refresh })
  useEffect(() => {
    if (!hasPending) return
    let cancelled = false
    void runPhotoSync(() => refreshRef.current(), () => cancelled)
    return () => { cancelled = true }
  }, [hasPending])
}

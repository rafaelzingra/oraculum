import { useEffect, useId, useRef, type ReactNode } from 'react'
import { IconButton } from './IconButton'
import { useI18n } from '../i18n/I18nContext'

type Props = {
  /** Nome do dia, usado como título e rótulo da janela. */
  title: string
  onClose: () => void
  /** Com um formulário dentro, a janela cresce (tela cheia no celular). */
  expanded?: boolean
  /** Janela pequena e centralizada, para poucas ações (Feature 072). */
  compact?: boolean
  /** Para onde o foco volta ao fechar, quando o elemento ativo na abertura não é o certo (a lista mudou de mês). Nulo: usa esse elemento. */
  returnFocus?: () => HTMLElement | null
  children: ReactNode
}

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

// O `history.back()` que a janela dispara ao fechar por outro meio gera um `popstate` que não deve fechar de novo.
// Quem o marca é um ouvinte próprio, que vive mesmo sem janela aberta e roda antes do ouvinte dela (captura).
const ownPops = new WeakSet<Event>()
// A volta no histórico espera um instante: uma janela que substitui outra reaproveita a entrada (Feature 060).
let pendingBack: ReturnType<typeof setTimeout> | undefined

/**
 * Janela do dia: foco preso e devolvido, Esc, toque no fundo, X e "voltar" do celular (uma entrada de histórico, sem
 * mudar a URL). Em celular é uma folha ancorada embaixo; em tela larga, centralizada.
 */
export function CalendarDayDialog({ title, onClose, expanded = false, compact = false, returnFocus, children }: Props) {
  const { t } = useI18n()
  const titleId = useId()
  const dialog = useRef<HTMLDivElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const latestClose = useRef(onClose)
  latestClose.current = onClose
  const latestReturn = useRef(returnFocus)
  latestReturn.current = returnFocus

  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
    heading.current?.focus()
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    if (pendingBack === undefined) window.history.pushState({ oraculumDay: true }, '')
    else {
      clearTimeout(pendingBack)
      pendingBack = undefined
    }
    let poppedByUser = false
    function onPop(event: PopStateEvent) {
      if (ownPops.has(event)) return
      poppedByUser = true
      latestClose.current()
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.stopPropagation()
        latestClose.current()
        return
      }
      if (event.key !== 'Tab' || !dialog.current) return
      const items = Array.from(dialog.current.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((item) => item.offsetParent !== null)
      if (items.length === 0) return
      const first = items[0]
      const last = items[items.length - 1]
      const active = document.activeElement
      if (event.shiftKey && (active === first || active === heading.current || !dialog.current.contains(active))) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && (active === last || !dialog.current.contains(active))) {
        event.preventDefault()
        first.focus()
      }
    }
    window.addEventListener('popstate', onPop)
    // No documento, não na janela: quando o formulário fecha, o botão focado some e o foco cai no `body`.
    document.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('popstate', onPop)
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = overflow
      if (!poppedByUser) {
        pendingBack = setTimeout(() => {
          pendingBack = undefined
          if (!(window.history.state as { oraculumDay?: boolean } | null)?.oraculumDay) return
          window.addEventListener('popstate', (event) => ownPops.add(event), { capture: true, once: true })
          window.history.back()
        }, 0)
      }
      const target = latestReturn.current?.() ?? (opener?.isConnected ? opener : null)
      target?.focus()
    }
  }, [])

  return (
    <div className={`day-dialog-backdrop${compact ? ' day-dialog-backdrop--compact' : ''}`} onMouseDown={(event) => { if (event.target === event.currentTarget) { event.preventDefault(); onClose() } }}>
      <div ref={dialog} className={`day-dialog${expanded ? ' day-dialog--expanded' : ''}${compact ? ' day-dialog--compact' : ''}`} role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <div className="day-dialog-header">
          <h2 id={titleId} ref={heading} tabIndex={-1}>{title}</h2>
          <IconButton icon="close" label={t('calendar.close')} onClick={onClose} />
        </div>
        <div className="day-dialog-body">{children}</div>
      </div>
    </div>
  )
}

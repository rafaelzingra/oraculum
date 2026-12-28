import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { useI18n } from '../i18n/I18nContext'
import { Button } from './Visual'
import type { AppNotification } from '../services/notifications'
import { useNotifications } from './useNotifications'

export const BADGE_MAX = 9

type NotificationBellProps = {
  icon: ReactNode
  hasFamily: boolean
  /** Abre o destino do aviso (hash) pela navegação do app. */
  onOpenTarget: (hash: string) => void
}

/** Sino da barra superior: selo com não lidos e painel com os avisos (Feature 047). */
export function NotificationBell({ icon, hasFamily, onOpenTarget }: NotificationBellProps) {
  const { t } = useI18n()
  const { status, items, unread, markFailed, refresh, retry, markRead, markTapped } = useNotifications(hasFamily)
  const [open, setOpen] = useState(false)
  const container = useRef<HTMLDivElement>(null)
  // Só o último toque navega, e fechar o painel durante a gravação desiste do toque.
  const tap = useRef(0)
  // Depois de uma falha de atualização o número antigo não vale: o selo some (Spec).
  const count = status === 'ready' ? unread.length : 0

  useEffect(() => {
    if (!open) {
      tap.current += 1
      return undefined
    }
    function onPointerDown(event: globalThis.MouseEvent) {
      if (container.current && !container.current.contains(event.target as Node)) setOpen(false)
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      setOpen(false)
      container.current?.querySelector<HTMLButtonElement>('.notification-bell__button')?.focus()
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  function toggle() {
    if (!open) void refresh()
    setOpen(!open)
  }

  /** Grava antes de fechar e navegar: na falha o painel fica aberto com a mensagem (Feature 060). */
  async function closeAfterSaving(notice: AppNotification, navigate: boolean) {
    const current = ++tap.current
    if (!await markTapped(notice.keys ?? [notice.key], notice.read) || current !== tap.current) return
    setOpen(false)
    if (navigate) onOpenTarget(notice.target)
  }

  function openNotice(event: MouseEvent<HTMLAnchorElement>, notice: AppNotification) {
    // Com Ctrl, Shift ou Meta o navegador abre a nova aba ou janela sozinho.
    const inPlace = !(event.metaKey || event.ctrlKey || event.shiftKey) && event.button === 0
    if (inPlace) event.preventDefault()
    void closeAfterSaving(notice, inPlace)
  }

  return (
    <div className="notification-bell" ref={container}>
      <Button
        type="button"
        variant="secondary"
        className="notification-bell__button"
        aria-label={count > 0 ? t('notifications.bell_label', { count }) : t('notifications.bell_none')}
        aria-expanded={open}
        aria-controls="notification-panel"
        onClick={toggle}
      >
        {icon}
        {count > 0 && <span className="notification-bell__badge" data-testid="notification-badge" aria-hidden="true">{count > BADGE_MAX ? `${BADGE_MAX}+` : count}</span>}
      </Button>
      {open && (
        <section className="notification-panel" id="notification-panel" aria-label={t('notifications.title')}>
          <header className="notification-panel__header">
            <h2>{t('notifications.title')}</h2>
            <Button type="button" variant="secondary" className="notification-panel__action" disabled={count === 0}
              onClick={() => void markRead(unread.flatMap((notice) => notice.keys ?? [notice.key]))}>{t('notifications.mark_all')}</Button>
          </header>
          {markFailed && <p className="notification-panel__message" role="alert">{t('notifications.mark_failed')}</p>}
          {status === 'loading' && <p className="notification-panel__message" role="status">{t('notifications.loading')}</p>}
          {status === 'error' && (
            <div className="notification-panel__message" role="alert">
              <p>{t('notifications.error')}</p>
              <Button type="button" variant="secondary" className="notification-panel__action" onClick={retry}>{t('notifications.retry')}</Button>
            </div>
          )}
          {status === 'ready' && items.length === 0 && <p className="notification-panel__message">{t('notifications.empty')}</p>}
          {status === 'ready' && items.length > 0 && (
            <ul className="notification-list">
              {items.map((notice) => (
                <li key={notice.key}>
                  <a href={notice.target} className={`notification-item${notice.read ? '' : ' notification-item--unread'}`}
                    data-read={notice.read} onClick={(event) => openNotice(event, notice)}
                    onAuxClick={(event) => { if (event.button === 1) void closeAfterSaving(notice, false) }}>
                    {!notice.read && <span className="visually-hidden">{t('notifications.unread_marker')}: </span>}
                    {notice.title}
                    {notice.when && <span className="notification-item__ago"> · {notice.when}</span>}
                    {notice.dateLabel && <span className="notification-item__date">{notice.dateLabel}</span>}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  )
}

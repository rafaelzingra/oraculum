import { useEffect, useRef, useState } from 'react'
import {
  createInvitation, formatExpiry, getActiveInvitation, invitationLink, listFamilyUsers, revokeInvitation,
} from '../services/invitation'
import type { FamilyUser, GeneratedInvitation, Loaded } from '../types/invitation'
import { Button, Field, List, ListItem, Message, Panel, type MessageTone } from './Visual'
import { useI18n } from '../i18n/I18nContext'
import type { TranslationKey, TranslationParams } from '../i18n/translate'
import { useLanguageChange } from '../i18n/useLanguageChange'

/** Grill Q4: no máximo 2 usuários por família. */
const MAX_USERS = 2

type Notice = { tone: MessageTone } & ({ key: TranslationKey; params?: TranslationParams } | { text: string })

/** Quem tem acesso à família e o convite por link (Spec US1, FR-014; Solutions, Interface). */
export function FamilyAccess() {
  const { t } = useI18n()
  const [users, setUsers] = useState<Loaded<FamilyUser[]> | null>(null)
  const [active, setActive] = useState<Loaded<{ expiresAt: string } | null> | null>(null)
  const [generated, setGenerated] = useState<GeneratedInvitation | null>(null)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<Notice | null>(null)
  const pending = useRef(false)

  async function refresh() {
    const [nextUsers, nextActive] = await Promise.all([listFamilyUsers(), getActiveInvitation()])
    setUsers(nextUsers)
    setActive(nextActive)
  }

  useEffect(() => {
    let cancelled = false
    void Promise.all([listFamilyUsers(), getActiveInvitation()]).then(([nextUsers, nextActive]) => {
      if (cancelled) return
      setUsers(nextUsers)
      setActive(nextActive)
    })
    return () => { cancelled = true }
  }, [])

  // Troca de idioma (044): o aviso do app acompanha (guarda a chave); a mensagem do backend sai e o que falhou ao
  // carregar é relido.
  useLanguageChange(() => {
    setNotice((current) => current && 'text' in current ? null : current)
    if (users?.ok === false || active?.ok === false) void refresh()
  })

  async function exclusive(action: () => Promise<void>) {
    if (pending.current) return
    pending.current = true
    setBusy(true)
    setNotice(null)
    try {
      await action()
    } finally {
      pending.current = false
      setBusy(false)
    }
  }

  /** US3: o convite deixa de valer na hora e some da tela. */
  const revoke = () => exclusive(async () => {
    const result = await revokeInvitation()
    if (result.ok) {
      setGenerated(null)
      setActive({ ok: true, value: null })
      setNotice({ key: 'access.revoked', tone: 'success' })
    } else {
      setNotice({ text: result.message, tone: 'error' })
      setGenerated(null)
      await refresh()
    }
  })

  /** Gerar um novo convite invalida o anterior no backend (US3-2). */
  const generate = () => exclusive(async () => {
    const result = await createInvitation()
    if (result.outcome === 'success') {
      setGenerated(result.value)
      setActive({ ok: true, value: { expiresAt: result.value.expiresAt } })
    } else {
      setGenerated(null)
      setNotice(result.outcome === 'full'
        ? { key: 'access.family_full', params: { max: MAX_USERS }, tone: 'error' }
        : { text: result.message, tone: 'error' })
      await refresh()
    }
  })

  async function copy(link: string) {
    try {
      await navigator.clipboard.writeText(link)
      setNotice({ key: 'access.copied', tone: 'success' })
    } catch {
      setNotice({ key: 'access.copy_failed', tone: 'error' })
    }
  }

  async function share(link: string) {
    try {
      await navigator.share({ title: 'Oraculum', text: t('access.share_text'), url: link })
    } catch {
      // Compartilhamento cancelado ou indisponível: o link continua na tela para copiar.
    }
  }

  const full = users?.ok === true && users.value.length >= MAX_USERS
  const manage = (
    <div className="form-actions">
      <Button type="button" variant="secondary" disabled={busy} onClick={() => void generate()}>{t('access.generate')}</Button>
      <Button type="button" variant="secondary" disabled={busy} onClick={() => void revoke()}>{t('access.invalidate')}</Button>
    </div>
  )

  return (
    <Panel id="access" className="family-access">
      <div className="panel-heading">
        <h2>{t('access.title')}</h2>
        <p className="subtitle">{t('access.subtitle')}</p>
      </div>
      {users === null ? <Message>{t('access.loading')}</Message> : users.ok ? (
        <List className="access-list">
          {users.value.map((user) => <ListItem key={user.email}>{user.email}</ListItem>)}
        </List>
      ) : <Message tone="error">{users.message}</Message>}

      <div className="invitation">
        <h3>{t('access.invite_title')}</h3>
        {full ? (
          <Message>{t('access.full', { max: MAX_USERS })}</Message>
        ) : generated ? (
          <div className="form">
            <Field label={t('access.link_label')} value={invitationLink(generated.token)} readOnly onFocus={(event) => event.target.select()} />
            <p className="subtitle">{t('access.valid_until', { date: formatExpiry(generated.expiresAt) })}</p>
            <div className="form-actions">
              <Button type="button" onClick={() => void copy(invitationLink(generated.token))}>{t('access.copy')}</Button>
              {typeof navigator.share === 'function' && (
                <Button type="button" variant="secondary" onClick={() => void share(invitationLink(generated.token))}>{t('access.share')}</Button>
              )}
            </div>
            {manage}
          </div>
        ) : active === null ? <Message>{t('access.loading_invitation')}</Message> : !active.ok ? (
          <Message tone="error">{active.message}</Message>
        ) : active.value ? (
          <div className="form">
            <Message>{t('access.active', { date: formatExpiry(active.value.expiresAt) })}</Message>
            {manage}
          </div>
        ) : (
          <div className="form-actions">
            <Button type="button" disabled={busy || users === null || !users.ok} onClick={() => void generate()}>{t('access.invite')}</Button>
          </div>
        )}
        {notice && <Message tone={notice.tone}>{'key' in notice ? t(notice.key, notice.params) : notice.text}</Message>}
      </div>
    </Panel>
  )
}

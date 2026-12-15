import { useEffect, useRef, useState } from 'react'
import { getCurrentFamily } from '../services/family'
import { startFederatedLogin } from '../services/federatedAuth'
import { acceptInvitation, formatExpiry, lookupInvitation, type LookupResult } from '../services/invitation'
import type { Family } from '../types/family'
import { Button, Message, Panel } from './Visual'
import { useI18n } from '../i18n/I18nContext'
import type { TranslationKey } from '../i18n/translate'
import { useLanguageChange } from '../i18n/useLanguageChange'

type Props = {
  token: string
  /** Email da sessão; `null` sem sessão. */
  email: string | null
  /** `undefined` enquanto a família da sessão ainda não carregou. */
  hasFamily: boolean | undefined
  loginError: string | null
  onJoined: (family: Family) => void
  onAuthExpired: () => void
  onDismiss: () => void
}

export function InvitationScreen({ token, email, hasFamily, loginError, onJoined, onAuthExpired, onDismiss }: Props) {
  const { t } = useI18n()
  const [lookup, setLookup] = useState<LookupResult | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [joining, setJoining] = useState(false)
  const [notice, setNotice] = useState<{ final: true; text: string } | { final: false; key: TranslationKey } | null>(null)
  const pending = useRef(false)

  useEffect(() => {
    let cancelled = false
    void lookupInvitation(token).then((result) => {
      if (!cancelled) setLookup(result)
    })
    return () => { cancelled = true }
  }, [token, attempt])

  async function join() {
    if (pending.current) return
    pending.current = true
    setJoining(true)
    setNotice(null)
    try {
      const result = await acceptInvitation(token)
      if (result.outcome === 'success') return onJoined(result.value)
      if (result.outcome === 'rejected') return setNotice({ text: result.message, final: true })
      if (result.authExpired) return onAuthExpired()
      // A resposta se perdeu: se a pessoa agora tem família, o aceite foi gravado (Solutions, Interface).
      const current = await getCurrentFamily()
      if (current.ok && current.family) return onJoined(current.family)
      setNotice({ key: 'invite.unconfirmed', final: false })
    } finally {
      pending.current = false
      setJoining(false)
    }
  }

  const retry = () => {
    setLookup(null)
    setAttempt((value) => value + 1)
  }

  useLanguageChange(() => {
    if (!notice?.final) return
    setNotice(null)
    retry()
  })

  return (
    <Panel className="invitation-screen">
      <div className="panel-heading">
        <p className="eyebrow">{t('invite.eyebrow')}</p>
        <h1>{lookup?.outcome === 'valid' ? t('invite.join_title', { name: lookup.familyName }) : t('invite.title')}</h1>
        {email && <p className="subtitle">{t('invite.signed_in_as', { email })}</p>}
      </div>
      {lookup === null ? <Message>{t('invite.checking')}</Message>
        : lookup.outcome === 'failed' ? (
          <>
            <Message tone="error">{t('invite.check_failed')}</Message>
            <div className="form-actions">
              <Button type="button" onClick={retry}>{t('invite.try_again')}</Button>
              <Button type="button" variant="secondary" onClick={onDismiss}>{t('invite.not_now')}</Button>
            </div>
          </>
        ) : lookup.outcome === 'invalid' ? (
          <>
            <Message tone="error">{t('invite.invalid')}</Message>
            <Button type="button" variant="secondary" onClick={onDismiss}>{t('invite.continue')}</Button>
          </>
        ) : (
          <>
            <p>{t('invite.invited_before')}<strong>{lookup.familyName}</strong>{t('invite.invited_after', { date: formatExpiry(lookup.expiresAt) })}</p>
            {!email ? (
              <>
                {loginError && <Message tone="error">{loginError}</Message>}
                <div className="invitation-actions">
                  <Button type="button" onClick={() => startFederatedLogin('google')}>{t('invite.google')}</Button>
                  <Button type="button" variant="secondary" onClick={onDismiss}>{t('invite.not_now')}</Button>
                </div>
                <p className="hint">{t('invite.browser_hint')}</p>
              </>
            ) : hasFamily === undefined ? <Message>{t('invite.checking_family')}</Message>
              : hasFamily ? (
                <>
                  <Message tone="warning">{t('invite.already_in_family')}</Message>
                  <Button type="button" variant="secondary" onClick={onDismiss}>{t('invite.continue')}</Button>
                </>
              ) : notice?.final ? (
                <>
                  <Message tone="error">{notice.text}</Message>
                  <Button type="button" variant="secondary" onClick={onDismiss}>{t('invite.continue')}</Button>
                </>
              ) : (
                <>
                  {notice && !notice.final && <Message tone="error">{t(notice.key)}</Message>}
                  <div className="invitation-actions">
                    <Button type="button" disabled={joining} onClick={() => void join()}>{joining ? t('invite.joining') : t('invite.join')}</Button>
                    <Button type="button" variant="secondary" disabled={joining} onClick={onDismiss}>{t('invite.not_now')}</Button>
                  </div>
                </>
              )}
          </>
        )}
    </Panel>
  )
}

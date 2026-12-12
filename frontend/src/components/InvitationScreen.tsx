import { useEffect, useRef, useState } from 'react'
import { getCurrentFamily } from '../services/family'
import { startFederatedLogin } from '../services/federatedAuth'
import { acceptInvitation, formatExpiry, lookupInvitation, type LookupResult } from '../services/invitation'
import type { Family } from '../types/family'
import { Button, Message, Panel } from './Visual'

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

const BROWSER_HINT = 'If Google sign-in does not work here, open the invitation link in your phone’s browser, such as Chrome or Safari, instead of inside the messaging app.'

export function InvitationScreen({ token, email, hasFamily, loginError, onJoined, onAuthExpired, onDismiss }: Props) {
  const [lookup, setLookup] = useState<LookupResult | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [joining, setJoining] = useState(false)
  const [notice, setNotice] = useState<{ text: string; final: boolean } | null>(null)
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
      setNotice({ text: 'Could not confirm whether you joined. Check your connection and try again.', final: false })
    } finally {
      pending.current = false
      setJoining(false)
    }
  }

  const retry = () => {
    setLookup(null)
    setAttempt((value) => value + 1)
  }

  return (
    <Panel className="invitation-screen">
      <div className="panel-heading">
        <p className="eyebrow">Family invitation</p>
        <h1>{lookup?.outcome === 'valid' ? `Join ${lookup.familyName}` : 'Invitation'}</h1>
        {email && <p className="subtitle">Signed in as {email}</p>}
      </div>
      {lookup === null ? <Message>Checking the invitation...</Message>
        : lookup.outcome === 'failed' ? (
          <>
            <Message tone="error">Could not check the invitation.</Message>
            <div className="form-actions">
              <Button type="button" onClick={retry}>Try again</Button>
              <Button type="button" variant="secondary" onClick={onDismiss}>Not now</Button>
            </div>
          </>
        ) : lookup.outcome === 'invalid' ? (
          <>
            <Message tone="error">This invitation is no longer valid. Ask for a new link.</Message>
            <Button type="button" variant="secondary" onClick={onDismiss}>Continue</Button>
          </>
        ) : (
          <>
            <p>You were invited to share the family <strong>{lookup.familyName}</strong> in Oraculum. Valid until {formatExpiry(lookup.expiresAt)}.</p>
            {!email ? (
              <>
                {loginError && <Message tone="error">{loginError}</Message>}
                <div className="invitation-actions">
                  <Button type="button" onClick={() => startFederatedLogin('google')}>Sign in with Google</Button>
                  <Button type="button" variant="secondary" onClick={onDismiss}>Not now</Button>
                </div>
                <p className="hint">{BROWSER_HINT}</p>
              </>
            ) : hasFamily === undefined ? <Message>Checking your family...</Message>
              : hasFamily ? (
                <>
                  <Message tone="warning">You already belong to a family, so you cannot join another one.</Message>
                  <Button type="button" variant="secondary" onClick={onDismiss}>Continue</Button>
                </>
              ) : notice?.final ? (
                <>
                  <Message tone="error">{notice.text}</Message>
                  <Button type="button" variant="secondary" onClick={onDismiss}>Continue</Button>
                </>
              ) : (
                <>
                  {notice && <Message tone="error">{notice.text}</Message>}
                  <div className="invitation-actions">
                    <Button type="button" disabled={joining} onClick={() => void join()}>{joining ? 'Joining...' : 'Join family'}</Button>
                    <Button type="button" variant="secondary" disabled={joining} onClick={onDismiss}>Not now</Button>
                  </div>
                </>
              )}
          </>
        )}
    </Panel>
  )
}

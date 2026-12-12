import { useEffect, useRef, useState } from 'react'
import {
  createInvitation, formatExpiry, getActiveInvitation, invitationLink, listFamilyUsers, revokeInvitation,
} from '../services/invitation'
import type { FamilyUser, GeneratedInvitation, Loaded } from '../types/invitation'
import { Button, Field, List, ListItem, Message, Panel, type MessageTone } from './Visual'

/** Grill Q4: no máximo 2 usuários por família. */
const MAX_USERS = 2

type Notice = { text: string; tone: MessageTone }

/** Quem tem acesso à família e o convite por link (Spec US1, FR-014; Solutions, Interface). */
export function FamilyAccess() {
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
      setNotice({ text: 'Invitation invalidated. The link no longer works.', tone: 'success' })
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
        ? { text: `Your family already has ${MAX_USERS} people with access.`, tone: 'error' }
        : { text: result.message, tone: 'error' })
      await refresh()
    }
  })

  async function copy(link: string) {
    try {
      await navigator.clipboard.writeText(link)
      setNotice({ text: 'Link copied.', tone: 'success' })
    } catch {
      setNotice({ text: 'Could not copy the link. Select it and copy it manually.', tone: 'error' })
    }
  }

  async function share(link: string) {
    try {
      await navigator.share({ title: 'Oraculum', text: 'Join my family on Oraculum', url: link })
    } catch {
      // Compartilhamento cancelado ou indisponível: o link continua na tela para copiar.
    }
  }

  const full = users?.ok === true && users.value.length >= MAX_USERS
  const manage = (
    <div className="form-actions">
      <Button type="button" variant="secondary" disabled={busy} onClick={() => void generate()}>Generate new link</Button>
      <Button type="button" variant="secondary" disabled={busy} onClick={() => void revoke()}>Invalidate</Button>
    </div>
  )

  return (
    <Panel id="access" className="family-access">
      <div className="panel-heading">
        <h2>People with access</h2>
        <p className="subtitle">Accounts that see and change your family's data.</p>
      </div>
      {users === null ? <Message>Loading people with access...</Message> : users.ok ? (
        <List className="access-list">
          {users.value.map((user) => <ListItem key={user.email}>{user.email}</ListItem>)}
        </List>
      ) : <Message tone="error">{users.message}</Message>}

      <div className="invitation">
        <h3>Invite a person</h3>
        {full ? (
          <Message>Your family already has {MAX_USERS} people with access, the maximum. Invitations are not available.</Message>
        ) : generated ? (
          <div className="form">
            <Field label="Invitation link" value={invitationLink(generated.token)} readOnly onFocus={(event) => event.target.select()} />
            <p className="subtitle">Valid until {formatExpiry(generated.expiresAt)}, for one person. The link is shown only now.</p>
            <div className="form-actions">
              <Button type="button" onClick={() => void copy(invitationLink(generated.token))}>Copy link</Button>
              {typeof navigator.share === 'function' && (
                <Button type="button" variant="secondary" onClick={() => void share(invitationLink(generated.token))}>Share link</Button>
              )}
            </div>
            {manage}
          </div>
        ) : active === null ? <Message>Loading invitation...</Message> : !active.ok ? (
          <Message tone="error">{active.message}</Message>
        ) : active.value ? (
          <div className="form">
            <Message>An invitation link is active until {formatExpiry(active.value.expiresAt)}. The link is shown only when it is created.</Message>
            {manage}
          </div>
        ) : (
          <div className="form-actions">
            <Button type="button" disabled={busy || users === null || !users.ok} onClick={() => void generate()}>Invite person</Button>
          </div>
        )}
        {notice && <Message tone={notice.tone}>{notice.text}</Message>}
      </div>
    </Panel>
  )
}

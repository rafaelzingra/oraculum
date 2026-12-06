import { useEffect, useState } from 'react'
import { BinaryControl, Button, EmptyState, Field, List, ListItem, Message, Panel, type MessageTone } from './components/Visual'
import { ApplicationLayout, PublicLayout } from './layout/Layouts'
import { expireCookie, getCurrentUser, login, register } from './services/auth'
import { getHealthStatus, type HealthStatus } from './services/health'
import { createFamily, getCurrentFamily } from './services/family'
import { createFamilyMember, listFamilyMembers, removeFamilyMember, updateMemberResponsible } from './services/member'
import { startFederatedLogin } from './services/federatedAuth'
import type { AuthUser } from './types/auth'
import type { Family } from './types/family'
import type { FamilyMember } from './types/member'
import './App.css'

type Notice = { text: string; tone: MessageTone }

function App() {
  const [health, setHealth] = useState<HealthStatus>('checking')
  const [checkingSession, setCheckingSession] = useState(true)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState<Notice | null>(null)
  const [user, setUser] = useState<AuthUser | null>(null)
  const [family, setFamily] = useState<Family | null>(null)
  const [familyName, setFamilyName] = useState('')
  const [familyMessage, setFamilyMessage] = useState<Notice | null>(null)
  const [familyLoading, setFamilyLoading] = useState(false)
  const [members, setMembers] = useState<FamilyMember[]>([])
  const [memberName, setMemberName] = useState('')
  const [memberMessage, setMemberMessage] = useState<Notice | null>(null)
  const [membersLoading, setMembersLoading] = useState(false)
  const [membersLoadError, setMembersLoadError] = useState<string | null>(null)

  async function loadFamily(isCancelled: () => boolean = () => false) {
    setFamilyLoading(true)
    const familyStatus = await getCurrentFamily()
    if (isCancelled()) return
    setFamily(familyStatus.family ?? null)
    setFamilyMessage(familyStatus.family ? null : {
      text: familyStatus.message,
      tone: familyStatus.ok ? 'info' : 'error',
    })
    setFamilyLoading(false)
    if (familyStatus.family) {
      setMembersLoading(true)
      const membersStatus = await listFamilyMembers()
      if (isCancelled()) return
      setMembers(membersStatus.members)
      setMembersLoadError(membersStatus.ok ? null : membersStatus.message)
      setMembersLoading(false)
    }
  }

  useEffect(() => {
    let cancelled = false

    async function checkStatus() {
      const federatedError = new URLSearchParams(window.location.search).get('federatedError')
      if (federatedError) setMessage({ text: federatedError, tone: 'error' })

      const [nextHealth, authStatus] = await Promise.all([getHealthStatus(), getCurrentUser()])
      if (cancelled) return
      setHealth(nextHealth)
      setUser(authStatus.user ?? null)
      setCheckingSession(false)
      if (authStatus.user) await loadFamily(() => cancelled)
    }

    void checkStatus()
    return () => { cancelled = true }
  }, [])

  async function handleRegister() {
    const result = await register(email, password)
    setMessage({ text: result.message, tone: result.ok ? 'success' : 'error' })
  }

  async function handleLogin() {
    const result = await login(email, password)
    setMessage({ text: result.message, tone: result.ok ? 'success' : 'error' })
    if (result.ok) {
      const currentUser = await getCurrentUser()
      if (!currentUser.user) {
        setMessage({ text: currentUser.message, tone: 'error' })
        return
      }
      setUser(currentUser.user)
      await loadFamily()
    }
  }

  async function handleExpire() {
    const result = await expireCookie()
    setMessage({ text: result.message, tone: result.ok ? 'success' : 'error' })
    if (result.ok) {
      setUser(null)
      setFamily(null)
      setFamilyName('')
      setFamilyMessage(null)
      setMembers([])
      setMemberName('')
      setMemberMessage(null)
      setMembersLoadError(null)
    }
  }

  async function handleCreateFamily() {
    const result = await createFamily(familyName)
    setFamilyMessage({ text: result.message, tone: result.ok ? 'success' : 'error' })
    if (result.family) {
      setFamily(result.family)
      setFamilyName('')
      setMembers([])
      setMembersLoadError(null)
      setMemberMessage(null)
    }
  }

  async function handleCreateMember() {
    const result = await createFamilyMember(memberName)
    setMemberMessage({ text: result.message, tone: result.ok ? 'success' : 'error' })
    if (result.member) {
      const member = result.member
      setMembers((current) => [...current, member])
      setMemberName('')
    }
  }

  async function handleResponsible(member: FamilyMember, responsible: boolean) {
    const result = await updateMemberResponsible(member.id, responsible)
    setMemberMessage({ text: result.message, tone: result.ok ? 'success' : 'error' })
    if (result.member) {
      const updatedMember = result.member
      setMembers((current) => current.map((item) => item.id === updatedMember.id ? updatedMember : item))
    }
  }

  async function handleRemoveMember(member: FamilyMember) {
    const result = await removeFamilyMember(member.id)
    setMemberMessage({ text: result.message, tone: result.ok ? 'success' : 'error' })
    if (result.ok) setMembers((current) => current.filter((item) => item.id !== member.id))
  }

  const healthLabels: Record<HealthStatus, string> = {
    checking: 'Checking local services',
    healthy: 'Local environment healthy',
    unhealthy: 'Backend or database unavailable',
    unreachable: 'API unreachable',
  }
  const healthTone: MessageTone = health === 'healthy' ? 'success' : health === 'checking' ? 'info' : 'warning'
  const healthStatus = <Message tone={healthTone}>{healthLabels[health]}</Message>

  if (!user) {
    return (
      <PublicLayout>
        <Panel className="auth-panel">
          <div className="panel-heading">
            <p className="eyebrow">Welcome to Oraculum</p>
            <h1>{checkingSession ? 'Checking session' : 'Create or sign in'}</h1>
            <p className="subtitle">Your family, organized in one place.</p>
          </div>
          {checkingSession ? <Message>Checking your session...</Message> : (
            <form className="form" onSubmit={(event) => event.preventDefault()}>
              <Field label="Email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
              <Field label="Password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
              <div className="form-actions">
                <Button type="button" onClick={() => void handleLogin()}>Sign in</Button>
                <Button type="button" variant="secondary" onClick={() => void handleRegister()}>Register</Button>
              </div>
              <Button type="button" variant="secondary" onClick={() => startFederatedLogin('google')}>Sign in with Google</Button>
            </form>
          )}
          {message && <Message tone={message.tone}>{message.text}</Message>}
        </Panel>
        {healthStatus}
      </PublicLayout>
    )
  }

  return (
    <ApplicationLayout email={user.email} hasFamily={Boolean(family)} onExpire={() => void handleExpire()}>
      <div className="page-heading">
        <div>
          <p className="eyebrow">Your space</p>
          <h1>Family</h1>
          <p className="subtitle">Manage your family and its members.</p>
        </div>
        <span className="session-state">Authenticated</span>
      </div>
      {message && <Message tone={message.tone}>{message.text}</Message>}
      <Panel id="family">
        <div className="panel-heading">
          <h2>Family</h2>
          <p className="subtitle">Your family's shared space.</p>
        </div>
        {familyLoading ? <Message>Loading family...</Message> : family ? (
          <div className="family-details">
            <strong>{family.name}</strong>
            <span className="family-id">{family.id}</span>
          </div>
        ) : (
          <form className="form inline-form" onSubmit={(event) => event.preventDefault()}>
            <Field label="Family name" type="text" value={familyName} onChange={(event) => setFamilyName(event.target.value)} minLength={2} maxLength={50} required />
            <Button type="button" onClick={() => void handleCreateFamily()}>Create family</Button>
          </form>
        )}
        {familyMessage && <Message tone={familyMessage.tone}>{familyMessage.text}</Message>}
      </Panel>
      {family && (
        <Panel id="members">
          <div className="panel-heading">
            <h2>Family members</h2>
            <p className="subtitle">People in your family.</p>
          </div>
          <form className="form inline-form" onSubmit={(event) => event.preventDefault()}>
            <Field label="Member name" type="text" value={memberName} onChange={(event) => setMemberName(event.target.value)} minLength={2} maxLength={50} required />
            <Button type="button" disabled={membersLoading} onClick={() => void handleCreateMember()}>Add member</Button>
          </form>
          {membersLoading ? <Message>Loading family members...</Message> : (
            <>
              {members.length > 0 ? (
                <List>
                  {members.map((member) => (
                    <ListItem key={member.id}>
                      <strong className="member-name">{member.name}</strong>
                      <BinaryControl label="Responsible" aria-label={`${member.name} responsible`} checked={member.responsible} onChange={(event) => void handleResponsible(member, event.target.checked)} />
                      <Button type="button" variant="danger" aria-label={`Remove ${member.name}`} onClick={() => void handleRemoveMember(member)}>Remove</Button>
                    </ListItem>
                  ))}
                </List>
              ) : !membersLoadError && <EmptyState>No family members yet.</EmptyState>}
            </>
          )}
          {membersLoadError && <Message tone="error">{membersLoadError}</Message>}
          {memberMessage && <Message tone={memberMessage.tone}>{memberMessage.text}</Message>}
        </Panel>
      )}
      <div className="health-status">{healthStatus}</div>
    </ApplicationLayout>
  )
}

export default App

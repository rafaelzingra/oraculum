import { useCallback, useEffect, useRef, useState } from 'react'
import { BinaryControl, Button, EmptyState, Field, List, ListItem, Message, Panel, type MessageTone } from './components/Visual'
import { ProductCatalog } from './components/ProductCatalog'
import { ShoppingList } from './components/ShoppingList'
import { ApplicationLayout, PublicLayout } from './layout/Layouts'
import { expireCookie, getCurrentUser, login, register } from './services/auth'
import { getHealthStatus, type HealthStatus } from './services/health'
import { createFamily, getCurrentFamily, updateFamilyName } from './services/family'
import { clearPrimary, createFamilyMember, listFamilyMembers, removeFamilyMember, selectPrimary, updateMemberName, updateMemberResponsible } from './services/member'
import { startFederatedLogin } from './services/federatedAuth'
import type { AuthUser } from './types/auth'
import type { Family } from './types/family'
import type { FamilyMember } from './types/member'
import type { Product } from './types/product'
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
  const [productCatalog, setProductCatalog] = useState<{ familyId: string; products: Product[] } | null>(null)
  const [familyName, setFamilyName] = useState('')
  const [editingFamily, setEditingFamily] = useState(false)
  const [editedFamilyName, setEditedFamilyName] = useState('')
  const [familyMessage, setFamilyMessage] = useState<Notice | null>(null)
  const [familyLoading, setFamilyLoading] = useState(false)
  const [familyLoadError, setFamilyLoadError] = useState<string | null>(null)
  const [members, setMembers] = useState<FamilyMember[]>([])
  const [memberName, setMemberName] = useState('')
  const [editingMember, setEditingMember] = useState<string | null>(null)
  const [editedMemberName, setEditedMemberName] = useState('')
  const [memberMessage, setMemberMessage] = useState<Notice | null>(null)
  const [membersLoading, setMembersLoading] = useState(false)
  const [membersLoadError, setMembersLoadError] = useState<string | null>(null)
  const [membersMutating, setMembersMutating] = useState(false)
  const memberMutationPending = useRef(false)

  async function loadFamily(isCancelled: () => boolean = () => false) {
    setFamilyLoading(true)
    const familyStatus = await getCurrentFamily()
    if (isCancelled()) return
    if (!familyStatus.ok) {
      setFamilyLoadError(familyStatus.message)
      setFamilyLoading(false)
      return
    }
    setFamilyLoadError(null)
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
      if (membersStatus.ok) {
        setMembers(membersStatus.members)
        setMembersLoadError(null)
      } else {
        setMembersLoadError(membersStatus.message)
      }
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
      setFamilyLoadError(null)
      setMembers([])
      setMemberName('')
      setMemberMessage(null)
      setMembersLoadError(null)
    }
  }

  async function handleCreateFamily() {
    const result = await createFamily(familyName)
    setFamilyMessage({ text: result.message, tone: result.outcome === 'success' ? 'success' : 'error' })
    if (result.outcome === 'success') {
      setFamily(result.value)
      setFamilyName('')
      setMembers([])
      setMembersLoadError(null)
      setMemberMessage(null)
    } else if (result.outcome === 'unknown') {
      const current = await getCurrentFamily()
      if (current.ok) {
        setFamily(current.family ?? null)
        setFamilyLoadError(null)
        if (current.family) await refreshMembers()
      } else {
        setFamilyLoadError(current.authExpired ? 'Current state is unknown. Please sign in again.' : 'Current state is unknown.')
      }
    }
  }

  async function refreshMembers() {
    const current = await listFamilyMembers()
    if (current.ok) {
      setMembers(current.members)
      setMembersLoadError(null)
    } else {
      setMembersLoadError(current.authExpired ? 'Current state is unknown. Please sign in again.' : 'Current state is unknown.')
    }
  }

  async function runMemberMutation(action: () => Promise<void>) {
    if (memberMutationPending.current) return
    memberMutationPending.current = true
    setMembersMutating(true)
    try {
      await action()
    } finally {
      memberMutationPending.current = false
      setMembersMutating(false)
    }
  }

  async function handleUpdateFamily() {
    const name = editedFamilyName.trim()
    if (name.length < 2 || name.length > 50) {
      setFamilyMessage({ text: 'Family name must contain 2 to 50 characters.', tone: 'error' })
      return
    }
    const result = await updateFamilyName(name)
    setFamilyMessage({ text: result.message, tone: result.outcome === 'success' ? 'success' : 'error' })
    if (result.outcome === 'success') {
      setFamily(result.value)
      setEditingFamily(false)
    } else if (result.outcome === 'unknown') {
      setEditingFamily(false)
      const current = await getCurrentFamily()
      if (current.ok) {
        setFamily(current.family ?? null)
        setFamilyLoadError(null)
      } else {
        setFamilyLoadError(current.authExpired ? 'Current state is unknown. Please sign in again.' : 'Current state is unknown.')
      }
    }
  }

  async function handleCreateMember() {
    const result = await createFamilyMember(memberName)
    setMemberMessage({ text: result.message, tone: result.outcome === 'success' ? 'success' : 'error' })
    if (result.outcome === 'success') {
      const member = result.value
      setMembers((current) => [...current, member])
      setMemberName('')
    } else if (result.outcome === 'unknown') {
      await refreshMembers()
    }
  }

  async function handleResponsible(member: FamilyMember, responsible: boolean) {
    const result = await updateMemberResponsible(member.id, responsible)
    setMemberMessage({ text: result.message, tone: result.outcome === 'success' ? 'success' : 'error' })
    if (result.outcome === 'success') {
      const updatedMember = result.value
      setMembers((current) => current.map((item) => item.id === updatedMember.id ? updatedMember : item))
    } else if (result.outcome === 'unknown') {
      await refreshMembers()
    }
  }

  async function handleUpdateMember(member: FamilyMember) {
    const name = editedMemberName.trim()
    if (name.length < 2 || name.length > 50) {
      setMemberMessage({ text: 'Member name must contain 2 to 50 characters.', tone: 'error' })
      return
    }
    const result = await updateMemberName(member.id, name)
    setMemberMessage({ text: result.message, tone: result.outcome === 'success' ? 'success' : 'error' })
    if (result.outcome === 'success') {
      setMembers((current) => current.map((item) => item.id === member.id ? result.value : item))
      setEditingMember(null)
    } else if (result.outcome === 'unknown') {
      setEditingMember(null)
      await refreshMembers()
    }
  }

  async function handleRemoveMember(member: FamilyMember) {
    const result = await removeFamilyMember(member.id)
    setMemberMessage({ text: result.message, tone: result.outcome === 'success' ? 'success' : 'error' })
    if (result.outcome === 'success') setMembers((current) => current.filter((item) => item.id !== member.id))
    else if (result.outcome === 'unknown') await refreshMembers()
  }

  async function handlePrimary(memberId?: string) {
    const result = memberId ? await selectPrimary(memberId) : await clearPrimary()
    setMemberMessage({ text: result.message, tone: result.outcome === 'success' ? 'success' : 'error' })
    if (result.outcome === 'success') setMembers(result.value)
    else if (result.outcome === 'unknown') await refreshMembers()
  }

  const healthLabels: Record<HealthStatus, string> = {
    checking: 'Checking local services',
    healthy: 'Local environment healthy',
    unhealthy: 'Backend or database unavailable',
    unreachable: 'API unreachable',
  }
  const healthTone: MessageTone = health === 'healthy' ? 'success' : health === 'checking' ? 'info' : 'warning'
  const healthStatus = <Message tone={healthTone}>{healthLabels[health]}</Message>
  const primary = members.find((member) => member.primary)
  const familyId = family?.id
  const updateProducts = useCallback((products: Product[]) => {
    if (familyId) setProductCatalog({ familyId, products })
  }, [familyId])
  const products = familyId && productCatalog?.familyId === familyId ? productCatalog.products : []
  const primaryLabel = primary && (members.filter((member) => member.name === primary.name).length > 1
    ? `${primary.name} ${primary.id}` : primary.name)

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
          editingFamily ? (
            <form className="form inline-form" onSubmit={(event) => event.preventDefault()}>
              <Field label="Edit family name" value={editedFamilyName} onChange={(event) => setEditedFamilyName(event.target.value)} />
              <Button type="button" onClick={() => void handleUpdateFamily()}>Save family</Button>
              <Button type="button" variant="secondary" onClick={() => setEditingFamily(false)}>Cancel family edit</Button>
            </form>
          ) : (
            <div className="family-details">
              <strong>{family.name}</strong>
              <span className="family-id">{family.id}</span>
              <Button type="button" variant="secondary" onClick={() => {
                setEditedFamilyName(family.name)
                setEditingFamily(true)
              }}>Edit family</Button>
            </div>
          )
        ) : !familyLoadError ? (
          <form className="form inline-form" onSubmit={(event) => event.preventDefault()}>
            <Field label="Family name" type="text" value={familyName} onChange={(event) => setFamilyName(event.target.value)} minLength={2} maxLength={50} required />
            <Button type="button" onClick={() => void handleCreateFamily()}>Create family</Button>
          </form>
        ) : null}
        {familyLoadError && <Message tone="error">{familyLoadError}</Message>}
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
            <Button type="button" disabled={membersLoading || membersMutating} onClick={() => void runMemberMutation(handleCreateMember)}>Add member</Button>
          </form>
          {!membersLoading && !membersLoadError && (
            <div>
              {primary ? (
                <>
                  <p>Primary responsible: {primaryLabel}</p>
                  <Button type="button" variant="secondary" disabled={membersMutating} onClick={() => void runMemberMutation(() => handlePrimary())}>Remove primary designation</Button>
                </>
              ) : <p>No primary responsible selected.</p>}
            </div>
          )}
          {membersLoading ? <Message>Loading family members...</Message> : (
            <>
              {members.length > 0 ? (
                <List>
                  {members.map((member) => {
                    const duplicate = members.filter((item) => item.name === member.name).length > 1
                    const label = duplicate ? `${member.name} ${member.id}` : member.name
                    return (
                    <ListItem key={member.id}>
                      <strong className="member-name">{member.name}</strong>
                      {duplicate && <span>{member.id}</span>}
                      {editingMember === member.id ? (
                        <>
                          <Field label={`Edit member name ${member.id}`} value={editedMemberName} onChange={(event) => setEditedMemberName(event.target.value)} />
                          <Button type="button" disabled={membersMutating} aria-label={`Save member ${member.id}`} onClick={() => void runMemberMutation(() => handleUpdateMember(member))}>Save</Button>
                          <Button type="button" variant="secondary" disabled={membersMutating} aria-label={`Cancel edit ${member.id}`} onClick={() => setEditingMember(null)}>Cancel</Button>
                        </>
                      ) : (
                        <Button type="button" variant="secondary" disabled={membersMutating} aria-label={`Edit ${label}`} onClick={() => {
                          setEditedMemberName(member.name)
                          setEditingMember(member.id)
                        }}>Edit</Button>
                      )}
                      <BinaryControl label="Responsible" aria-label={`${label} responsible`} disabled={membersMutating} checked={member.responsible} onChange={(event) => {
                        const responsible = event.target.checked
                        void runMemberMutation(() => handleResponsible(member, responsible))
                      }} />
                      {member.responsible && !member.primary && <Button type="button" variant="secondary" disabled={membersMutating} aria-label={`Make ${label} primary`} onClick={() => void runMemberMutation(() => handlePrimary(member.id))}>Make primary</Button>}
                      <Button type="button" variant="danger" disabled={membersMutating} aria-label={`Remove ${label}`} onClick={() => void runMemberMutation(() => handleRemoveMember(member))}>Remove</Button>
                    </ListItem>
                    )
                  })}
                </List>
              ) : !membersLoadError && <EmptyState>No family members yet.</EmptyState>}
            </>
          )}
          {membersLoadError && <Message tone="error">{membersLoadError}</Message>}
          {memberMessage && <Message tone={memberMessage.tone}>{memberMessage.text}</Message>}
        </Panel>
      )}
      {family && <ProductCatalog key={family.id} onProductsChange={updateProducts} />}
      {family && <ShoppingList key={`shopping-list-${family.id}`} products={products} />}
      <div className="health-status">{healthStatus}</div>
    </ApplicationLayout>
  )
}

export default App

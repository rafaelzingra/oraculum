import { useCallback, useEffect, useRef, useState } from 'react'
import { InvitationScreen } from './components/InvitationScreen'
import { Button, Field, Message, Panel } from './components/Visual'
import { ApplicationLayout, PublicLayout, viewFromHash, type ViewName } from './layout/Layouts'
import { FamilyPage, type Notice } from './pages/FamilyPage'
import { DashboardPage } from './pages/DashboardPage'
import { CalendarPage } from './pages/CalendarPage'
import { PantryPage } from './pages/PantryPage'
import { RecipesPage } from './pages/RecipesPage'
import { ShoppingPage } from './pages/ShoppingPage'
import { InsightsPage } from './pages/InsightsPage'
import { StorePage } from './pages/StorePage'
import { expireCookie, getCurrentUser, login, register } from './services/auth'
import { createFamily, getCurrentFamily, updateFamilyName } from './services/family'
import { clearPrimary, createFamilyMember, listFamilyMembers, removeFamilyMember, selectPrimary, updateMemberBirthDate, updateMemberName, updateMemberResponsible } from './services/member'
import { startFederatedLogin } from './services/federatedAuth'
import { capturePendingInvite, clearPendingInvite } from './services/invitation'
import type { AuthUser } from './types/auth'
import type { Family } from './types/family'
import type { FamilyMember } from './types/member'
import type { Product } from './types/product'
import './App.css'

function App() {
  const [checkingSession, setCheckingSession] = useState(true)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState<Notice | null>(null)
  const [user, setUser] = useState<AuthUser | null>(null)
  const [pendingInvite, setPendingInvite] = useState<string | null>(() => capturePendingInvite())
  const [loginError] = useState(() => new URLSearchParams(window.location.search).get('federatedError'))
  const [family, setFamily] = useState<Family | null>(null)
  const [activeView, setActiveView] = useState<ViewName>(() => viewFromHash(window.location.hash))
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
  const [editedBirthDate, setEditedBirthDate] = useState('')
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

      const authStatus = await getCurrentUser()
      if (cancelled) return
      setUser(authStatus.user ?? null)
      setCheckingSession(false)
      if (authStatus.user) await loadFamily(() => cancelled)
    }

    void checkStatus()
    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    function updateView() {
      if (window.location.hash.startsWith('#invite=')) setPendingInvite(capturePendingInvite())
      setActiveView(viewFromHash(window.location.hash))
    }

    window.addEventListener('hashchange', updateView)
    return () => window.removeEventListener('hashchange', updateView)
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
      setActiveView('dashboard')
      await loadFamily()
    }
  }

  function dismissInvite() {
    clearPendingInvite()
    setPendingInvite(null)
    setActiveView('family')
  }

  function handleJoined(joined: Family) {
    clearPendingInvite()
    setPendingInvite(null)
    setFamily(joined)
    setActiveView('family')
    setMessage({ text: `You joined ${joined.name}.`, tone: 'success' })
    void loadFamily()
  }

  async function handleExpire() {
    const result = await expireCookie()
    setMessage({ text: result.message, tone: result.ok ? 'success' : 'error' })
    if (result.ok) {
      setUser(null)
      setFamily(null)
      setActiveView('family')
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
      setActiveView('family')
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
    const birthDate = editedBirthDate === '' ? null : editedBirthDate
    const birthChanged = birthDate !== (member.birthDate ?? null)
    const result = await updateMemberName(member.id, name)
    setMemberMessage({ text: result.message, tone: result.outcome === 'success' ? 'success' : 'error' })
    if (result.outcome === 'success') {
      setMembers((current) => current.map((item) => item.id === member.id ? result.value : item))
      if (birthChanged) {
        const birth = await updateMemberBirthDate(member.id, birthDate)
        setMemberMessage({ text: birth.message, tone: birth.outcome === 'success' ? 'success' : 'error' })
        if (birth.outcome === 'success') {
          setMembers((current) => current.map((item) => item.id === member.id ? birth.value : item))
        } else if (birth.outcome === 'rejected') {
          return
        } else {
          await refreshMembers()
        }
      }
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

  const primary = members.find((member) => member.primary)
  const familyId = family?.id
  const updateProducts = useCallback((products: Product[]) => {
    if (familyId) setProductCatalog({ familyId, products })
  }, [familyId])
  const products = familyId && productCatalog?.familyId === familyId ? productCatalog.products : []
  const primaryLabel = primary && (members.filter((member) => member.name === primary.name).length > 1
    ? `${primary.name} ${primary.id}` : primary.name)

  if (pendingInvite && !checkingSession) {
    return (
      <PublicLayout>
        <InvitationScreen
          token={pendingInvite}
          email={user?.email ?? null}
          hasFamily={familyLoading ? undefined : Boolean(family)}
          loginError={loginError}
          onJoined={handleJoined}
          onAuthExpired={() => {
            setUser(null)
            setFamily(null)
          }}
          onDismiss={dismissInvite}
        />
      </PublicLayout>
    )
  }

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
      </PublicLayout>
    )
  }

  return (
    <ApplicationLayout email={user.email} hasFamily={Boolean(family)} onNavigate={setActiveView} onExpire={() => void handleExpire()}>
      {message && <Message tone={message.tone}>{message.text}</Message>}
      {activeView === 'dashboard' && family ? (
        <DashboardPage key={family.id} />
      ) : activeView === 'shopping' && family ? (
        <ShoppingPage key={family.id} familyId={family.id} products={products} onProductsChange={updateProducts} />
      ) : activeView === 'pantry' && family ? (
        <PantryPage key={family.id} />
      ) : activeView === 'markets' && family ? (
        <StorePage key={family.id} />
      ) : activeView === 'insights' && family ? (
        <InsightsPage key={family.id} />
      ) : activeView === 'recipes' && family ? (
        <RecipesPage key={family.id} />
      ) : activeView === 'calendar' && family ? (
        <CalendarPage key={family.id} />
      ) : (
        <FamilyPage
          family={family}
          familyName={familyName}
          familyLoading={familyLoading}
          familyLoadError={familyLoadError}
          familyMessage={familyMessage}
          editingFamily={editingFamily}
          editedFamilyName={editedFamilyName}
          members={members}
          memberName={memberName}
          editingMember={editingMember}
          editedMemberName={editedMemberName}
          editedBirthDate={editedBirthDate}
          memberMessage={memberMessage}
          membersLoading={membersLoading}
          membersLoadError={membersLoadError}
          membersMutating={membersMutating}
          primary={primary}
          primaryLabel={primaryLabel}
          onFamilyNameChange={setFamilyName}
          onEditedFamilyNameChange={setEditedFamilyName}
          onCreateFamily={() => void handleCreateFamily()}
          onBeginFamilyEdit={() => {
            if (family) {
              setEditedFamilyName(family.name)
              setEditingFamily(true)
            }
          }}
          onCancelFamilyEdit={() => setEditingFamily(false)}
          onSaveFamily={() => void handleUpdateFamily()}
          onMemberNameChange={setMemberName}
          onCreateMember={() => void runMemberMutation(handleCreateMember)}
          onBeginMemberEdit={(member) => {
            setEditedMemberName(member.name)
            setEditedBirthDate(member.birthDate ?? '')
            setEditingMember(member.id)
          }}
          onCancelMemberEdit={() => setEditingMember(null)}
          onSaveMember={(member) => void runMemberMutation(() => handleUpdateMember(member))}
          onEditedMemberNameChange={setEditedMemberName}
          onEditedBirthDateChange={setEditedBirthDate}
          onResponsibleChange={(member, responsible) => void runMemberMutation(() => handleResponsible(member, responsible))}
          onSetPrimary={(memberId) => void runMemberMutation(() => handlePrimary(memberId))}
          onRemoveMember={(member) => void runMemberMutation(() => handleRemoveMember(member))}
        />
      )}
    </ApplicationLayout>
  )
}

export default App

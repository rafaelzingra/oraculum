import { useEffect, useRef, useState } from 'react'
import { Button, EmptyState, Field, List, ListItem, Message, Panel, type MessageTone } from '../components/Visual'
import { createStore, listStores, normalizeStoreName, validStoreName } from '../services/store'
import type { Store } from '../types/store'

type Notice = { text: string; tone: MessageTone }

export function StorePage() {
  const [stores, setStores] = useState<Store[]>([])
  const [name, setName] = useState('')
  const [notice, setNotice] = useState<Notice | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(true)
  const [uncertain, setUncertain] = useState(false)
  const pending = useRef(true)
  const initialRequest = useRef<ReturnType<typeof listStores> | null>(null)

  useEffect(() => {
    let active = true
    if (!initialRequest.current) initialRequest.current = listStores()
    void initialRequest.current.then((result) => {
      if (!active) return
      if (result.ok) {
        setStores(result.stores)
        setLoadError(null)
      } else {
        setLoadError(result.message)
      }
      pending.current = false
      setLoading(false)
      setBusy(false)
    })
    return () => { active = false }
  }, [])

  async function submit() {
    if (pending.current) return
    if (!validStoreName(name)) {
      setNotice({ text: 'Store name must contain 2 to 50 characters.', tone: 'error' })
      return
    }
    const normalized = normalizeStoreName(name)
    pending.current = true
    setBusy(true)
    setNotice(null)
    try {
      const result = await createStore(normalized)
      setNotice({
        text: result.outcome === 'rejected' ? `Store was not created. ${result.message}` : result.message,
        tone: result.outcome === 'success' ? 'success' : 'error',
      })
      if (result.outcome === 'success') {
        setStores((current) => [...current, result.value])
        setName('')
      } else if (result.outcome === 'unknown') {
        setUncertain(true)
        const current = await listStores()
        if (current.ok) {
          setStores(current.stores)
          setLoadError(null)
        } else {
          setLoadError(current.authExpired
            ? 'Current state is unknown. Please sign in again.'
            : 'Current state is unknown.')
        }
      }
    } finally {
      pending.current = false
      setBusy(false)
    }
  }

  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Markets</h1>
          <p className="subtitle">Manage your family's stores and markets.</p>
        </div>
      </div>
      <Panel>
        <div className="panel-heading">
          <h2>Stores</h2>
          <p className="subtitle">Stores registered for your family.</p>
        </div>
        <form className="form" onSubmit={(event) => { event.preventDefault(); void submit() }}>
          <Field label="Store name" value={name} onChange={(event) => setName(event.target.value)} />
          {uncertain && <Message tone="warning">Another submission may create an additional store; the previous outcome remains unknown.</Message>}
          <div className="form-actions">
            <Button type="submit" disabled={busy}>Add store</Button>
            <Button type="button" variant="secondary" disabled={busy} onClick={() => setName('')}>Cancel store</Button>
          </div>
        </form>
        {loading ? <Message>Loading stores...</Message> : (
          <>
            {loadError && <Message tone="error">{loadError}</Message>}
            {stores.length === 0 ? !loadError && <EmptyState>No stores yet.</EmptyState> : (
              <List>
                {stores.map((store) => (
                  <ListItem key={store.id}>
                    <strong>{store.name}</strong>
                    <span>{store.id}</span>
                  </ListItem>
                ))}
              </List>
            )}
          </>
        )}
        {notice && <Message tone={notice.tone}>{notice.text}</Message>}
      </Panel>
    </>
  )
}

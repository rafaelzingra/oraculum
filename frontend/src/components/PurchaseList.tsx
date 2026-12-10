import type { Purchase } from '../types/purchase'
import { EmptyState, List, ListItem, Message, Panel } from './Visual'

type Props = { purchases: Purchase[]; loading: boolean; error: string | null }

export function PurchaseList({ purchases, loading, error }: Props) {
  return (
    <Panel>
      <div className="panel-heading"><h2>Purchases</h2></div>
      {loading ? <Message>Loading purchases...</Message> : (
        <>
          {error && <Message tone="error">{error}</Message>}
          {purchases.length === 0 ? !error && <EmptyState>No purchases yet.</EmptyState> : (
          <List>
            {purchases.map((purchase) => (
              <ListItem key={purchase.id}>
                <strong>{purchase.date}</strong>
                <span>{purchase.id}</span>
                <span>{purchase.store.name} — {purchase.store.id}</span>
                <ul>
                  {purchase.items.map((item, index) => (
                    <li key={`${purchase.id}-${index}`}>
                      {item.product.name} — {item.product.id} — {item.quantity.replace('.', ',')} {item.product.unit}
                      {' — R$ '}{item.unitPrice.replace('.', ',')} / {item.product.unit}
                    </li>
                  ))}
                </ul>
              </ListItem>
            ))}
          </List>
          )}
        </>
      )}
    </Panel>
  )
}

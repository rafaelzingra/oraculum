import { useEffect, useRef, useState } from 'react'
import { listPantry } from '../services/pantry'
import { listRecipeSuggestions } from '../services/recipes'
import type { RecipeSuggestion } from '../types/recipes'
import { EmptyState, Message } from '../components/Visual'

type Emptiness = 'no-products' | 'no-matches'

export function RecipesPage() {
  const [recipes, setRecipes] = useState<RecipeSuggestion[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [emptiness, setEmptiness] = useState<Emptiness>('no-matches')
  const active = useRef(false)
  const initial = useRef<ReturnType<typeof load> | null>(null)

  async function load() {
    const result = await listRecipeSuggestions()
    if (!result.ok || result.recipes.length > 0) return { result, emptiness: 'no-matches' as Emptiness }
    const pantry = await listPantry()
    return { result, emptiness: (pantry.ok && pantry.items.length === 0 ? 'no-products' : 'no-matches') as Emptiness }
  }

  useEffect(() => {
    active.current = true
    if (!initial.current) initial.current = load()
    void initial.current.then(({ result, emptiness: kind }) => {
      if (!active.current) return
      if (result.ok) {
        setRecipes(result.recipes)
        setEmptiness(kind)
      } else setError(result.message)
      setLoading(false)
    })
    return () => { active.current = false }
  }, [])

  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Recipes</h1>
          <p className="subtitle">Ideas based on what you probably have at home.</p>
        </div>
      </div>
      <Message>Based on your estimated pantry. It can be wrong.</Message>
      {loading && <Message>Loading recipes...</Message>}
      {!loading && error && <Message tone="error">{error}</Message>}
      {!loading && !error && recipes.length === 0 && (
        <EmptyState>{emptiness === 'no-products'
          ? 'No products yet. Register a purchase to get recipe ideas.'
          : 'No recipes match your pantry right now.'}</EmptyState>
      )}
      {!loading && !error && recipes.length > 0 && (
        <ul className="recipe-list">
          {recipes.map((recipe) => (
            <li key={recipe.id} className="panel recipe-card">
              <strong>{recipe.name}</strong>
              <span>{recipe.prepMinutes} min — {recipe.difficulty}</span>
              <span className={`recipe-badge recipe-badge--${recipe.missingCount === 0 ? 'ready' : 'missing'}`}>
                {recipe.missingCount === 0 ? 'You have everything' : `${recipe.missingCount} missing`}
              </span>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

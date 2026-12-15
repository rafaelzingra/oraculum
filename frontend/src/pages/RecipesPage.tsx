import { useEffect, useRef, useState } from 'react'
import { listPantry } from '../services/pantry'
import { listRecipeSuggestions } from '../services/recipes'
import type { RecipeSuggestion } from '../types/recipes'
import { Button, EmptyState, Field, Message } from '../components/Visual'
import { Pagination } from '../components/Pagination'
import { usePagination } from '../pagination'

type Emptiness = 'no-products' | 'no-matches'
type Tab = 'all' | 'ready' | 'missing' | 'quick'

const tabs: { value: Tab; label: string; matches: (recipe: RecipeSuggestion) => boolean }[] = [
  { value: 'all', label: 'All', matches: () => true },
  { value: 'ready', label: 'With what I have', matches: (recipe) => recipe.missingCount === 0 },
  { value: 'missing', label: 'Missing ingredients', matches: (recipe) => recipe.missingCount > 0 },
  { value: 'quick', label: 'Quick', matches: (recipe) => recipe.prepMinutes <= 30 },
]

/** Mesma normalização do backend: minúsculas, sem acento, não alfanumérico vira espaço. */
function normalize(value: string) {
  return value.toLowerCase().normalize('NFD').replace(/\p{M}+/gu, '').replace(/[^a-z0-9]+/g, ' ').trim()
}

export function RecipesPage() {
  const [recipes, setRecipes] = useState<RecipeSuggestion[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [emptiness, setEmptiness] = useState<Emptiness>('no-matches')
  const [tab, setTab] = useState<Tab>('all')
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState<string | null>(null)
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

  const needle = normalize(query)
  const visible = recipes.filter((recipe) => tabs.find((entry) => entry.value === tab)!.matches(recipe)
    && (needle === '' || normalize(recipe.name).includes(needle)))

  const pagination = usePagination<RecipeSuggestion, HTMLHeadingElement>(visible, `${tab}|${query}`)

  return (
    <>
      <div className="page-heading">
        <div>
          <h1 tabIndex={-1} ref={pagination.headingRef}>Recipes</h1>
          <p className="subtitle">Ideas based on what you probably have at home.</p>
        </div>
      </div>
      <Message>Suggestions are estimated from your pantry and product names.</Message>
      {loading && <Message>Loading recipes...</Message>}
      {!loading && error && <Message tone="error">{error}</Message>}
      {!loading && !error && recipes.length === 0 && (
        <EmptyState>{emptiness === 'no-products'
          ? 'Register purchases to get recipe suggestions.'
          : 'No recipes match your pantry yet.'}</EmptyState>
      )}
      {!loading && !error && recipes.length > 0 && (
        <>
          <Field label="Search recipes" type="search" value={query} onChange={(event) => setQuery(event.target.value)} />
          <div className="recipe-tabs" role="group" aria-label="Filter recipes">
            {tabs.map((option) => (
              <Button key={option.value} type="button" variant={tab === option.value ? 'primary' : 'secondary'}
                aria-pressed={tab === option.value} onClick={() => setTab(option.value)}>
                {option.label} ({recipes.filter(option.matches).length})
              </Button>
            ))}
          </div>
          <p className="pantry-showing" role="status">Showing {visible.length} of {recipes.length} recipes</p>
          {visible.length === 0 ? <EmptyState>No recipes match.</EmptyState> : (
            <ul className="recipe-list">
              {pagination.pageItems.map((recipe) => {
                const expanded = open === recipe.id
                return (
                  <li key={recipe.id} className="panel recipe-card">
                    <strong>{recipe.name}</strong>
                    <span>{recipe.prepMinutes} min — {recipe.difficulty}</span>
                    <span className={`recipe-badge recipe-badge--${recipe.missingCount === 0 ? 'ready' : 'missing'}`}>
                      {recipe.missingCount === 0 ? 'You have everything' : `${recipe.missingCount} missing`}
                    </span>
                    <Button type="button" variant="secondary" aria-expanded={expanded} aria-controls={`recipe-${recipe.id}`}
                      aria-label={`${expanded ? 'Hide' : 'Show'} details of ${recipe.name}`}
                      onClick={() => setOpen(expanded ? null : recipe.id)}>
                      {expanded ? 'Hide details' : 'Show details'}
                    </Button>
                    {expanded && (
                      <div className="recipe-detail" id={`recipe-${recipe.id}`}>
                        <p>Serves {recipe.servings}</p>
                        <h2>Ingredients</h2>
                        <ul>
                          {recipe.ingredients.map((ingredient) => (
                            <li key={ingredient.name}>
                              {ingredient.name} — {ingredient.quantity}{' '}
                              <span className={`recipe-badge recipe-badge--${ingredient.available ? 'ready' : 'missing'}`}>
                                {ingredient.basic ? 'Basic' : ingredient.available ? 'Have' : 'Missing'}
                              </span>
                            </li>
                          ))}
                        </ul>
                        <h2>Steps</h2>
                        <ol>{recipe.steps.map((step, index) => <li key={index}>{step}</li>)}</ol>
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
          <Pagination pagination={pagination} showTotal={tab !== 'all' || needle !== ''} />
        </>
      )}
    </>
  )
}

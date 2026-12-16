import { useEffect, useRef, useState } from 'react'
import { listPantry } from '../services/pantry'
import { listRecipeSuggestions } from '../services/recipes'
import type { RecipeSuggestion } from '../types/recipes'
import { Button, EmptyState, Field, Message } from '../components/Visual'
import { Pagination } from '../components/Pagination'
import { usePagination } from '../pagination'
import { useI18n } from '../i18n/I18nContext'
import { useLanguageChange } from '../i18n/useLanguageChange'
import type { TranslationKey } from '../i18n/translate'

type Emptiness = 'no-products' | 'no-matches'
type Tab = 'all' | 'ready' | 'missing' | 'quick'

const tabs: { value: Tab; label: TranslationKey; matches: (recipe: RecipeSuggestion) => boolean }[] = [
  { value: 'all', label: 'recipes.all', matches: () => true },
  { value: 'ready', label: 'recipes.ready', matches: (recipe) => recipe.missingCount === 0 },
  { value: 'missing', label: 'recipes.missing', matches: (recipe) => recipe.missingCount > 0 },
  { value: 'quick', label: 'recipes.quick', matches: (recipe) => recipe.prepMinutes <= 30 },
]

/** Mesma normalização do backend: minúsculas, sem acento, não alfanumérico vira espaço. */
function normalize(value: string) {
  return value.toLowerCase().normalize('NFD').replace(/\p{M}+/gu, '').replace(/[^a-z0-9]+/g, ' ').trim()
}

export function RecipesPage() {
  const { t } = useI18n()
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

  // Troca de idioma: o erro em estado volta no idioma antigo; limpa e relê.
  useLanguageChange(() => {
    if (!error) return
    setError(null)
    setLoading(true)
    void load().then(({ result, emptiness: kind }) => {
      if (!active.current) return
      if (result.ok) {
        setRecipes(result.recipes)
        setEmptiness(kind)
      } else setError(result.message)
      setLoading(false)
    })
  })

  const needle = normalize(query)
  const visible = recipes.filter((recipe) => tabs.find((entry) => entry.value === tab)!.matches(recipe)
    && (needle === '' || normalize(recipe.name).includes(needle)))

  const pagination = usePagination<RecipeSuggestion, HTMLHeadingElement>(visible, `${tab}|${query}`)

  return (
    <>
      <div className="page-heading">
        <div>
          <h1 tabIndex={-1} ref={pagination.headingRef}>{t('recipes.title')}</h1>
          <p className="subtitle">{t('recipes.subtitle')}</p>
        </div>
      </div>
      <Message>{t('recipes.estimated')}</Message>
      {loading && <Message>{t('recipes.loading')}</Message>}
      {!loading && error && <Message tone="error">{error}</Message>}
      {!loading && !error && recipes.length === 0 && (
        <EmptyState>{emptiness === 'no-products'
          ? t('recipes.no_products')
          : t('recipes.no_matches_pantry')}</EmptyState>
      )}
      {!loading && !error && recipes.length > 0 && (
        <>
          <Field label={t('recipes.search')} type="search" value={query} onChange={(event) => setQuery(event.target.value)} />
          <div className="recipe-tabs" role="group" aria-label={t('recipes.filter')}>
            {tabs.map((option) => (
              <Button key={option.value} type="button" variant={tab === option.value ? 'primary' : 'secondary'}
                aria-pressed={tab === option.value} onClick={() => setTab(option.value)}>
                {t(option.label)} ({recipes.filter(option.matches).length})
              </Button>
            ))}
          </div>
          <p className="pantry-showing" role="status">{t('recipes.showing', { shown: visible.length, total: recipes.length })}</p>
          {visible.length === 0 ? <EmptyState>{t('recipes.no_match')}</EmptyState> : (
            <ul className="recipe-list">
              {pagination.pageItems.map((recipe) => {
                const expanded = open === recipe.id
                return (
                  <li key={recipe.id} className="panel recipe-card">
                    <strong>{recipe.name}</strong>
                    <span>{t('recipes.minutes', { minutes: recipe.prepMinutes, difficulty: t(`recipes.difficulty_${recipe.difficulty}` as const) })}</span>
                    <span className={`recipe-badge recipe-badge--${recipe.missingCount === 0 ? 'ready' : 'missing'}`}>
                      {recipe.missingCount === 0 ? t('recipes.have_everything') : t('recipes.missing_count', { count: recipe.missingCount })}
                    </span>
                    <Button type="button" variant="secondary" aria-expanded={expanded} aria-controls={`recipe-${recipe.id}`}
                      aria-label={t(expanded ? 'recipes.hide_aria' : 'recipes.show_aria', { name: recipe.name })}
                      onClick={() => setOpen(expanded ? null : recipe.id)}>
                      {t(expanded ? 'recipes.hide' : 'recipes.show')}
                    </Button>
                    {expanded && (
                      <div className="recipe-detail" id={`recipe-${recipe.id}`}>
                        <p>{t('recipes.serves', { count: recipe.servings })}</p>
                        <h2>{t('recipes.ingredients')}</h2>
                        <ul>
                          {recipe.ingredients.map((ingredient) => (
                            <li key={ingredient.name}>
                              {ingredient.name} — {ingredient.quantity}{' '}
                              <span className={`recipe-badge recipe-badge--${ingredient.available ? 'ready' : 'missing'}`}>
                                {ingredient.basic ? t('recipes.basic') : ingredient.available ? t('recipes.have') : t('recipes.lacking')}
                              </span>
                            </li>
                          ))}
                        </ul>
                        <h2>{t('recipes.steps')}</h2>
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

import { useEffect, useRef, useState } from 'react'
import { listPantry } from '../services/pantry'
import { listRecipeSuggestions, RecipeEmoji } from '../services/recipes'
import type { RecipeSuggestion } from '../types/recipes'
import { Button, EmptyState, Field, Message } from '../components/Visual'
import { CalendarDayDialog } from '../components/CalendarDayDialog'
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

  const selected = open === null ? null : recipes.find((recipe) => recipe.id === open) ?? null

  const pagination = usePagination<RecipeSuggestion, HTMLHeadingElement>(visible, `${tab}|${query}`)

  return (
    <>
      <div className="page-heading">
        <div>
          <h1 tabIndex={-1} ref={pagination.headingRef}><span className="page-emoji" aria-hidden="true">🍳</span>{t('recipes.title')}</h1>
        </div>
      </div>
      <div className="recipe-note"><Message>{t('recipes.estimated')}</Message></div>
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
                aria-pressed={tab === option.value} onClick={(event) => {
                  setTab(option.value)
                  event.currentTarget.scrollIntoView?.({ inline: 'nearest', block: 'nearest' })
                }}>
                {t(option.label)} ({recipes.filter(option.matches).length})
              </Button>
            ))}
          </div>
          <p className="pantry-showing recipe-showing" role="status">{t('recipes.showing', { shown: visible.length, total: recipes.length })}</p>
          {visible.length === 0 ? <EmptyState>{t('recipes.no_match')}</EmptyState> : (
            <ul className="recipe-list">
              {pagination.pageItems.map((recipe) => {
                const missing = recipe.missingCount === 0 ? t('recipes.have_everything')
                  : recipe.missingCount === 1 ? t('recipes.missing_one') : t('recipes.missing_count', { count: recipe.missingCount })
                const level = t(`recipes.difficulty_${recipe.difficulty}` as const)
                return (
                  <li key={recipe.id}>
                    <button type="button" className="recipe-card" data-recipe-id={recipe.id} aria-haspopup="dialog"
                      aria-label={t('recipes.card_aria', { name: recipe.name, minutes: recipe.prepMinutes, difficulty: level, missing })}
                      onClick={() => setOpen(recipe.id)}>
                      <span className="recipe-card-top">
                        <span className="recipe-emoji" aria-hidden="true">{RecipeEmoji(recipe.id)}</span>
                        <strong className="recipe-name">{recipe.name}</strong>
                      </span>
                      <span className="recipe-card-meta">
                        <span>{t('recipes.minutes', { minutes: recipe.prepMinutes, difficulty: level })}</span>
                        <span className={`recipe-badge recipe-badge--${recipe.missingCount === 0 ? 'ready' : 'missing'}`}>{missing}</span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
          {selected && (
            <CalendarDayDialog title={selected.name} onClose={() => setOpen(null)}
              returnFocus={() => document.querySelector<HTMLElement>(`.recipe-card[data-recipe-id="${selected.id}"]`)}>
              <p>
                {t('recipes.minutes', { minutes: selected.prepMinutes, difficulty: t(`recipes.difficulty_${selected.difficulty}` as const) })}
                {' '}
                <span className={`recipe-badge recipe-badge--${selected.missingCount === 0 ? 'ready' : 'missing'}`}>
                  {selected.missingCount === 0 ? t('recipes.have_everything')
                    : selected.missingCount === 1 ? t('recipes.missing_one') : t('recipes.missing_count', { count: selected.missingCount })}
                </span>
              </p>
              <div className="recipe-detail">
                <p>{t('recipes.serves', { count: selected.servings })}</p>
                <h3>{t('recipes.ingredients')}</h3>
                <ul>
                  {selected.ingredients.map((ingredient) => (
                    <li key={ingredient.name}>
                      {ingredient.name} — {ingredient.quantity}{' '}
                      <span className={`recipe-badge recipe-badge--${ingredient.available ? 'ready' : 'missing'}`}>
                        {ingredient.basic ? t('recipes.basic') : ingredient.available ? t('recipes.have') : t('recipes.lacking')}
                      </span>
                    </li>
                  ))}
                </ul>
                <h3>{t('recipes.steps')}</h3>
                <ol>{selected.steps.map((step, index) => <li key={index}>{step}</li>)}</ol>
              </div>
            </CalendarDayDialog>
          )}
          <Pagination pagination={pagination} showTotal={tab !== 'all' || needle !== ''} />
        </>
      )}
    </>
  )
}

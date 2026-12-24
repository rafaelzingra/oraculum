export type RecipeDifficulty = 'easy' | 'medium' | 'hard'
export type RecipeIngredient = { name: string; quantity: string; basic: boolean; available: boolean }
export type RecipeSuggestion = {
  id: string
  name: string
  prepMinutes: number
  difficulty: RecipeDifficulty
  servings: number
  availableCount: number
  missingCount: number
  ingredients: RecipeIngredient[]
  steps: string[]
  matchedIngredient?: string | null
}

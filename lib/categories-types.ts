export interface CategorySubcategory {
  id: string
  name: string
  order: number
}

export interface Category {
  id: string
  name: string
  icon: string
  order: number
  subcategories: CategorySubcategory[]
}

export const SLUG_PATTERN = /^[a-z0-9_]+$/

export function isValidSlug(id: string): boolean {
  return typeof id === 'string' && SLUG_PATTERN.test(id)
}

export function sortCategories(categories: Category[]): Category[] {
  return [...categories]
    .sort((a, b) => a.order - b.order)
    .map((cat) => ({
      ...cat,
      subcategories: [...(cat.subcategories || [])].sort((a, b) => a.order - b.order),
    }))
}

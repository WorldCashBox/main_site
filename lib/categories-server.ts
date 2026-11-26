import { readFile, writeFile } from 'fs/promises'
import { join } from 'path'
import {
  Category,
  CategorySubcategory,
  isValidSlug,
  sortCategories,
} from '@/lib/categories-types'
import { Product } from '@/data/products'
import { resolveCatalogPublicRenderSource } from '@/lib/cms-catalog-public'
import { getProductsServer } from '@/lib/products-server'

const categoriesJsonPath = join(process.cwd(), 'data', 'categories.json')
const productsJsonPath = join(process.cwd(), 'data', 'products.json')

async function readLegacyCategories(): Promise<Category[]> {
  try {
    const content = await readFile(categoriesJsonPath, 'utf-8')
    const categories = JSON.parse(content)
    if (!Array.isArray(categories)) return []
    return sortCategories(categories as Category[])
  } catch {
    return []
  }
}

export async function getCategoriesServer(): Promise<Category[]> {
  const source = await resolveCatalogPublicRenderSource()
  if (source.kind === 'cms') {
    return source.model.categories.filter((category) => category.id !== 'video')
  }
  return (await readLegacyCategories()).filter((category) => category.id !== 'video')
}

export async function saveCategoriesServer(categories: Category[]): Promise<void> {
  await writeFile(
    categoriesJsonPath,
    JSON.stringify(sortCategories(categories), null, 2),
    'utf-8'
  )
}

async function getProductsRaw(): Promise<Product[]> {
  try {
    const content = await readFile(productsJsonPath, 'utf-8')
    const products = JSON.parse(content)
    return Array.isArray(products) ? products : []
  } catch {
    return []
  }
}

async function saveProductsRaw(products: Product[]): Promise<void> {
  await writeFile(productsJsonPath, JSON.stringify(products, null, 2), 'utf-8')
}

export async function countProductsByCategory(categoryId: string): Promise<number> {
  const products = await getProductsServer()
  return products.filter((p) => p.category === categoryId).length
}

export async function countProductsBySubcategory(
  categoryId: string,
  subcategoryId: string
): Promise<number> {
  const products = await getProductsServer()
  return products.filter(
    (p) => p.category === categoryId && p.subcategory === subcategoryId
  ).length
}

export async function remapProductCategory(
  oldId: string,
  newId: string
): Promise<number> {
  const products = await getProductsRaw()
  let changed = 0
  for (const product of products) {
    if (product.category === oldId) {
      product.category = newId
      changed++
    }
  }
  if (changed > 0) {
    await saveProductsRaw(products)
  }
  return changed
}

export async function remapProductSubcategory(
  categoryId: string,
  oldSubId: string,
  newSubId: string
): Promise<number> {
  const products = await getProductsRaw()
  let changed = 0
  for (const product of products) {
    if (product.category === categoryId && product.subcategory === oldSubId) {
      product.subcategory = newSubId
      changed++
    }
  }
  if (changed > 0) {
    await saveProductsRaw(products)
  }
  return changed
}

export function findCategory(
  categories: Category[],
  id: string
): Category | undefined {
  return categories.find((c) => c.id === id)
}

export function findSubcategory(
  category: Category,
  subId: string
): CategorySubcategory | undefined {
  return category.subcategories.find((s) => s.id === subId)
}

export function assertUniqueCategoryId(
  categories: Category[],
  id: string,
  exceptId?: string
): void {
  if (!isValidSlug(id)) {
    throw new Error('Invalid slug: use lowercase latin letters, digits and underscore')
  }
  if (categories.some((c) => c.id === id && c.id !== exceptId)) {
    throw new Error(`Category id "${id}" already exists`)
  }
}

export function assertUniqueSubcategoryId(
  category: Category,
  id: string,
  exceptId?: string
): void {
  if (!isValidSlug(id)) {
    throw new Error('Invalid slug: use lowercase latin letters, digits and underscore')
  }
  if (category.subcategories.some((s) => s.id === id && s.id !== exceptId)) {
    throw new Error(`Subcategory id "${id}" already exists in this category`)
  }
}

export function nextCategoryOrder(categories: Category[]): number {
  if (categories.length === 0) return 0
  return Math.max(...categories.map((c) => c.order)) + 1
}

export function nextSubcategoryOrder(category: Category): number {
  if (!category.subcategories.length) return 0
  return Math.max(...category.subcategories.map((s) => s.order)) + 1
}

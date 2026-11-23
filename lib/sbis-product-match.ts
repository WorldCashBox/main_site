export type SbisProductIdentity = {
  id: string | number
  code?: string
  article?: string
}

export type SbisMatch<T> =
  | { kind: 'match'; item: T }
  | { kind: 'none' }
  | { kind: 'ambiguous' }

export function normalizeSbisIdentifier(value: unknown): string | null {
  if (typeof value !== 'string' && typeof value !== 'number') return null
  const normalized = String(value).trim().toUpperCase()
  return normalized || null
}

export function findExactSbisMatch<T extends SbisProductIdentity>(
  identifier: unknown,
  records: T[],
): SbisMatch<T> {
  const target = normalizeSbisIdentifier(identifier)
  if (!target) return { kind: 'none' }

  const matches = records.filter((record) =>
    [record.id, record.code, record.article].some(
      (value) => normalizeSbisIdentifier(value) === target,
    ),
  )
  const unique = new Map(
    matches.map((record) => [normalizeSbisIdentifier(record.id), record]),
  )
  if (unique.size > 1) return { kind: 'ambiguous' }
  const item = unique.values().next().value as T | undefined
  return item ? { kind: 'match', item } : { kind: 'none' }
}

export function findCmsSbisProductMatch<
  T extends { id: string; sbisId?: string | number },
>(
  products: T[],
  identity: Pick<SbisProductIdentity, 'id' | 'code'>,
  generatedProductId: string,
): SbisMatch<T> {
  const identifiers = new Set(
    [identity.id, identity.code]
      .map(normalizeSbisIdentifier)
      .filter((value): value is string => value !== null),
  )
  const matches = products.filter(
    (product) =>
      product.id === generatedProductId ||
      identifiers.has(normalizeSbisIdentifier(product.sbisId) ?? ''),
  )
  const unique = new Map(matches.map((product) => [product.id, product]))
  if (unique.size > 1) return { kind: 'ambiguous' }
  const item = unique.values().next().value as T | undefined
  return item ? { kind: 'match', item } : { kind: 'none' }
}

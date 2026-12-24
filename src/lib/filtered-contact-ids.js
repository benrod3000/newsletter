/** Refuse an incomplete or inconsistent Contacts response instead of guessing. */
export function validateContactPage(data, offset, limit) {
  if (!data || !Number.isSafeInteger(data.total) || data.total < 0 ||
      !Array.isArray(data.subscribers) ||
      data.subscribers.length !== Math.min(limit, Math.max(0, data.total - offset))) {
    throw new Error('Exact contact page unavailable')
  }
  const ids = data.subscribers.map(row => row?.id)
  if (ids.some(id => typeof id !== 'string' || !id.trim()) || new Set(ids).size !== ids.length) {
    throw new Error('Invalid contact identifiers')
  }
}
export async function collectMatchingContactIds(expectedTotal, loadPage) {
  const PAGE = 1000
  if (!Number.isSafeInteger(expectedTotal) || expectedTotal < 1 || expectedTotal > 25000) throw new Error('Invalid selection size')
  const ids = new Set()
  for (let offset = 0; offset < expectedTotal; offset += PAGE) {
    const data = await loadPage(offset, PAGE)
    validateContactPage(data, offset, PAGE)
    if (data.total !== expectedTotal) throw new Error('Contact total changed')
    for (const row of data.subscribers) {
      if (ids.has(row.id)) throw new Error('Duplicate contact across pages')
      ids.add(row.id)
    }
  }
  if (ids.size !== expectedTotal) throw new Error('Incomplete selection')
  return [...ids]
}

/** A newly created list starts empty. Count only acknowledged writes. */
export async function populateNewList(ids, sendBatch) {
  const size = 500
  let added = 0
  for (let i = 0; i < ids.length; i += size) {
    const batch = ids.slice(i, i + size)
    try {
      const response = await sendBatch(batch)
      const result = await response.json()
      if (!Number.isSafeInteger(result?.added) || result.added < 0 || result.added > batch.length) {
        return { complete: false, added }
      }
      added += result.added
      if (!response.ok || result.ok !== true || result.partial || result.added !== batch.length) {
        return { complete: false, added }
      }
    } catch {
      // A lost response does not tell us whether the server committed the batch.
      return { complete: false, added }
    }
  }
  return { complete: added > 0 && added === ids.length, added }
}

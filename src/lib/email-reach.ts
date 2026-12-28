export function verifiedReach(total: number, count: unknown) {
  return Number.isSafeInteger(total) && total >= 0 && typeof count === 'number' &&
    Number.isSafeInteger(count) && count >= 0 && count <= total ? count : null
}

const labels = {
  suppressed: 'Suppressed, including opt-outs',
  no_permission: 'No email permission on file',
  unconfirmed: 'Email unconfirmed',
  other: 'Other eligibility checks',
}

export function exclusionRows(counts: unknown, excluded: number) {
  if (!counts || typeof counts !== 'object') return []
  const rows = Object.entries(labels).map(([key, label]) => ({
    label, count: verifiedReach(excluded, (counts as Record<string, unknown>)[key]),
  }))
  if (rows.some(row => row.count === null) ||
      rows.reduce((sum, row) => sum + (row.count ?? 0), 0) !== excluded) return []
  return rows.flatMap(({label, count}) => count ? [{label, count}] : [])
}

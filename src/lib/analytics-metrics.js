/** Keep missing data distinct from measured zero and avoid meaningless ratios. */
export function coverageMetric(part, total) {
  if (!Number.isSafeInteger(part) || !Number.isSafeInteger(total) || part < 0 || total < part) return null
  return { part, total, missing: total - part, percent: total > 0 ? 100 * part / total : null }
}

/** The old API supplied rates but no denominator. Do not infer measurement. */
export function observedRate(rate, sent) {
  return Number.isSafeInteger(sent) && sent > 0 && Number.isFinite(rate) && rate >= 0 ? rate : null
}

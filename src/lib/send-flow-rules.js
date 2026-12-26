/**
 * The rules that decide whether a broadcast may advance toward being sent.
 *
 * Split out of SendFlow.jsx rather than exported from it: a file that exports
 * both a component and plain functions breaks React Fast Refresh, and these are
 * the parts most worth testing in isolation anyway. This is the
 * highest-consequence logic in the product - a bug here sends real email to real
 * people and cannot be undone.
 */

/**
 * Identity of the content a test proves.
 *
 * Include subject, HTML, CSS and plain text, all of which affect the email.
 * Including the audience would force a pointless re-test when someone narrows
 * the recipient list, and the audience is verified separately at the Recipients
 * step anyway.
 */
export function contentFingerprint(campaign) {
  return JSON.stringify([campaign?.subject ?? '', campaign?.editor_html ?? '', campaign?.editor_css ?? '', campaign?.plain_text ?? ''])
}

/** Why the count is what it is, so the number is checkable rather than trusted. */
export function describeFilters(estimate, lists = []) {
  const f = estimate?.filters || {}
  const parts = []

  const audienceLabels = {
    confirmed: 'Confirmed subscribers',
    pending: 'Unconfirmed subscribers',
    all: 'Everyone',
    claimed_offer: 'People who claimed an offer',
  }
  const audience = estimate?.audience
  const listId = f.list_id || (audience?.startsWith('list:') ? audience.slice(5) : null)
  if (listId) {
    const name = lists.find(list => list.id === listId)?.name
    parts.push(name ? `List: ${name}` : `List ID: ${listId}`)
  } else {
    parts.push(audienceLabels[audience] || audience || 'Audience unavailable')
  }
  if (f.country) parts.push(`in ${f.country}`)
  if (f.regions?.length) parts.push(`in ${f.regions.join(', ')}`)
  if (f.cities?.length) parts.push(`in ${f.cities.join(', ')}`)
  if (f.radius_km) parts.push(`within ${Math.round(f.radius_km)} km of your pin`)

  return parts.join(' · ')
}

export function validRecipientCount(count) {
  return Number.isSafeInteger(count) && count > 0
}

export function isFutureSchedule(value, now = Date.now()) {
  return Number.isFinite(now) && new Date(value).getTime() > now
}

export function canAdvance(step, { testValid, estimate, estimateLoading, estimateError }) {
  if (step === 'test') return testValid
  if (step === 'confirm') return !estimateLoading && !estimateError && validRecipientCount(estimate?.count)
  return true
}

/** Compare reviewed audience criteria as well as the count. A stable count alone
 * does not prove unchanged targeting. This is a UI recheck, not a reservation.
 */
export function audienceReviewKey(estimate) {
  const f = estimate?.filters || {}
  return JSON.stringify([
    estimate?.count, estimate?.audience, f.list_id ?? null, f.country ?? null,
    [...(f.regions || [])].sort(), [...(f.cities || [])].sort(),
    f.radius_km ?? null, f.center_lat ?? null, f.center_lng ?? null,
  ])
}

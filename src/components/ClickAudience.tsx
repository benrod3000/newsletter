import { useNavigate } from 'react-router-dom'
import { useEffect, useRef, useState } from 'react'
import { analyticsAPI, type RadiusSelection } from '../lib/api'
import type { ReactNode } from 'react'

type NearbyReview = { eligible: number; matched: number; broadcasts: number; as_of: string; receipt: string | null }
type Props = { workspaceId: string } & (
  { campaignId: string; radius?: never; children?: never } |
  { campaignId?: never; radius: { selection: RadiusSelection; eligible: number }; children: ReactNode }
)

function validNearby(row: NearbyReview) {
  return typeof row?.as_of === 'string' && Number.isFinite(Date.parse(row.as_of))
    && [row.eligible, row.matched, row.broadcasts].every(n => Number.isSafeInteger(n) && n >= 0)
    && row.matched <= row.eligible && row.broadcasts <= 3 && (!row.matched || row.broadcasts > 0)
    && (row.matched > 0 && row.matched <= 5000
      ? typeof row.receipt === 'string' && Boolean(row.receipt.trim()) : row.receipt === null)
}

type Review = { receipt?: string; campaign_id: string; as_of: string; events: number; linked_ids: number; unlinked_events: number; matched: number }

function valid(row: Review, id: string) {
  return row?.campaign_id === id && typeof row.as_of === 'string' && Number.isFinite(Date.parse(row.as_of))
    && [row.events, row.linked_ids, row.unlinked_events, row.matched].every(n => Number.isSafeInteger(n) && n >= 0)
    && row.matched <= row.linked_ids && row.linked_ids <= row.events - row.unlinked_events
    && (row.linked_ids > 0 || row.events === row.unlinked_events)
}

export default function ClickAudience({workspaceId, campaignId, radius, children}: Props) {
  const navigate = useNavigate()
  const [result, setResult] = useState<Review | NearbyReview | 'changed' | 'loading' | 'error' | null>(null)
  const [name, setName] = useState('')
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'conflict' | 'unknown'>('idle')
  const saving = useRef(false)
  const request = useRef<AbortController | null>(null)
  useEffect(() => () => request.current?.abort(), [])
  async function review() {
    if (saving.current) return
    setSaveState('idle')
    request.current?.abort()
    const controller = new AbortController()
    request.current = controller
    setResult('loading')
    try {
      if (radius) {
        const {data} = await analyticsAPI.radiusClicks(workspaceId, radius.selection, controller.signal)
        if (!controller.signal.aborted) setResult(!validNearby(data) ? 'error'
          : data.eligible === radius.eligible ? data : 'changed')
      } else {
        const {data} = await analyticsAPI.clickAudience(workspaceId, campaignId, controller.signal)
        if (!controller.signal.aborted) setResult(valid(data, campaignId) ? data : 'error')
      }
    } catch {
      if (!controller.signal.aborted) setResult('error')
    }
  }
  const row = result && typeof result === 'object' ? result : null
  async function save() {
    if (!row?.receipt || !name.trim() || saving.current || saveState !== 'idle') return
    saving.current = true
    setSaveState('saving')
    try {
      const {data} = radius
        ? await analyticsAPI.radiusClicks(workspaceId, radius.selection, undefined, { name: name.trim(), receipt: row.receipt })
        : await analyticsAPI.saveClickList(workspaceId, campaignId, name.trim(), row.receipt)
      setSaveState(data?.list_id === row.receipt.split('.')[0] && data?.added === row.matched ? 'saved' : 'unknown')
    } catch (error) {
      const status = (error as {response?: {status?: number}})?.response?.status
      setSaveState(status === 409 ? 'conflict' : 'unknown')
    } finally {
      saving.current = false
    }
  }
  return <section className="border-t border-neutral-200 pt-3 text-sm space-y-2">
    {radius && <div>
      <label className="flex items-center gap-3 min-h-11 font-semibold cursor-pointer">
        <input type="checkbox" className="w-5 h-5 accent-brutal-green shrink-0" checked={result !== null}
          disabled={saveState === 'saving'} onChange={event => {
            if (event.target.checked) { review(); return }
            request.current?.abort()
            setResult(null)
            setName('')
            setSaveState('idle')
          }} />
        Only contacts who clicked
      </label>
      <p className="text-sm text-neutral-600">Check for a link click in any of your last three email broadcasts. This narrows the new list only. The Contacts table stays the same.</p>
    </div>}
    {radius && result === null ? children : <>
    <button type="button" className="min-h-11 px-3 border border-brutal-fg bg-brutal-yellow font-semibold"
      onClick={review} disabled={result === 'loading' || saveState === 'saving'}>
      {result === 'loading' ? 'Checking…' : radius ? 'Refresh nearby clicks' : row ? 'Refresh click audience' : 'Review click audience'}
    </button>
    <div role="status" className="space-y-2">
      {result === 'error' && <p>Couldn’t verify this audience. Try again later.</p>}
      {result === 'changed' && <p>The eligible count changed. Reload Contacts and check the area again.</p>}
      {row && 'broadcasts' in row && <>
        {row.broadcasts === 0 ? <p>No sent email broadcasts with a send date to check yet.</p> : <>
          <p className="font-semibold text-lg leading-snug">
            {row.matched.toLocaleString()} of {row.eligible.toLocaleString()} eligible contacts had a recorded click.
          </p>
          <p>Checked {row.broadcasts} {row.broadcasts === 1 ? 'email broadcast' : 'email broadcasts'}. Each person counts once, even across overlapping areas. Only contacts with tracking permission qualify.</p>
          <p className="text-xs text-neutral-600">Checked {new Date(row.as_of).toLocaleString()}. Automated clicks can count. Saving sends no email.</p>
          {row.matched === 0 && <p>Try a wider radius or uncheck the click filter.</p>}
          {row.matched > 5000 && <p>Narrow your area to save up to 5,000 contacts at a time.</p>}
        </>}
      </>}
      {row && 'campaign_id' in row && <>
        <p className="font-semibold">{row.linked_ids === 0 ? 'No linked contacts to check.' :
          `${row.matched.toLocaleString()} of ${row.linked_ids.toLocaleString()} linked contact IDs passed the checks.`}</p>
        <p>Each match has the same email on file, a confirmed address, permission for email marketing and tracking, and no suppression.</p>
        <dl className="space-y-1 tabular-nums">
          {[
            ['Recorded clicks', row.events],
            ['Clicks without a contact ID', row.unlinked_events],
            ['Repeat clicks on linked IDs', row.events - row.unlinked_events - row.linked_ids],
          ].map(([label, count]) => <div key={label} className="flex justify-between gap-2"><dt>{label}</dt><dd>{count.toLocaleString()}</dd></div>)}
        </dl>
        <p className="text-xs text-neutral-600">Clicks since send through {new Date(row.as_of).toLocaleString()}. Automated clicks can count. Reviewing and saving never send email.</p>
      </>}
    </div>
    {row && row.matched > 0 && typeof row.receipt === 'string' && row.receipt && (
      <div className="border-t border-neutral-200 pt-3 space-y-2">
        {saveState === 'saved' ? <>
          <p role="status" className="font-semibold text-brutal-green break-words">Saved {row.matched.toLocaleString()} to “{name.trim()}”. Find it in Lists.</p>
          <button type="button" className="min-h-11 border border-brutal-fg bg-brutal-yellow px-4 py-2 font-semibold"
            onClick={() => navigate('/dashboard/campaigns', { state: {
              draftList: { workspaceId, id: row.receipt?.split('.')[0], requireClickList: true }
            } })}>
            Write a follow-up
          </button>
          <p className="text-xs text-neutral-600">Opens a blank email with this list selected. Check current eligibility before sending.</p>
        </>
          : saveState === 'unknown' ? <p role="alert">Save unconfirmed. Check Lists before trying again.</p>
          : saveState === 'conflict' ? <p role="alert">The review expired, the audience changed, or the list already exists. Check Lists and refresh the review.</p>
          : <>
            <label className="block font-medium">New list name
              <input className="block mt-1 min-w-0 w-full min-h-11 border border-neutral-300 px-2 text-base" maxLength={100}
                placeholder="LA presale follow-up" value={name} disabled={saveState === 'saving'}
                onChange={event => setName(event.target.value)} />
            </label>
            <p className="text-xs text-neutral-600">Save within 10 minutes. We’ll check the same contacts and permissions again. Later clicks won’t add anyone. Changing an address or withdrawing tracking or email permission removes that contact from this list.</p>
            <button type="button" onClick={save} disabled={!name.trim() || saveState === 'saving'}
              className="min-h-11 border border-brutal-fg px-3 font-semibold disabled:opacity-50">
              {saveState === 'saving' ? 'Saving…' : `Save ${row.matched.toLocaleString()} to a new list`}
            </button>
          </>}
      </div>
    )}
    </>}
  </section>
}

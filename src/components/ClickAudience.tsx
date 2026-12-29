import { useNavigate } from 'react-router-dom'
import { useEffect, useRef, useState } from 'react'
import { analyticsAPI } from '../lib/api'

type Review = { receipt?: string; campaign_id: string; as_of: string; events: number; linked_ids: number; unlinked_events: number; matched: number }

function valid(row: Review, id: string) {
  return row?.campaign_id === id && typeof row.as_of === 'string' && Number.isFinite(Date.parse(row.as_of))
    && [row.events, row.linked_ids, row.unlinked_events, row.matched].every(n => Number.isSafeInteger(n) && n >= 0)
    && row.matched <= row.linked_ids && row.linked_ids <= row.events - row.unlinked_events
    && (row.linked_ids > 0 || row.events === row.unlinked_events)
}

export default function ClickAudience({workspaceId, campaignId}: {workspaceId: string; campaignId: string}) {
  const navigate = useNavigate()
  const [result, setResult] = useState<Review | 'loading' | 'error' | null>(null)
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
      const {data} = await analyticsAPI.clickAudience(workspaceId, campaignId, controller.signal)
      if (!controller.signal.aborted) setResult(valid(data, campaignId) ? data : 'error')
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
      const {data} = await analyticsAPI.saveClickList(workspaceId, campaignId, name.trim(), row.receipt)
      setSaveState(data?.list_id === row.receipt.split('.')[0] && data?.added === row.matched ? 'saved' : 'unknown')
    } catch (error) {
      const status = (error as {response?: {status?: number}})?.response?.status
      setSaveState(status === 409 ? 'conflict' : 'unknown')
    } finally {
      saving.current = false
    }
  }
  return <section className="border-t border-neutral-200 pt-3 text-sm space-y-2">
    <button type="button" className="min-h-11 px-3 border border-brutal-fg bg-brutal-yellow font-semibold"
      onClick={review} disabled={result === 'loading' || saveState === 'saving'}>
      {result === 'loading' ? 'Checking…' : row ? 'Refresh click audience' : 'Review click audience'}
    </button>
    <div role="status" className="space-y-2">
      {result === 'error' && <p>Couldn’t verify this audience. Try again later.</p>}
      {row && <>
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
              <input className="block mt-1 w-full min-h-11 border border-neutral-300 px-2 text-base" maxLength={100}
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
  </section>
}

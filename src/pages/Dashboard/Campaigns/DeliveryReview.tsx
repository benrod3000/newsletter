import { useState } from 'react'
import { campaignsAPI } from '../../../lib/api'

type Props = { workspaceId: string; campaignId: string; role?: string }

export default function DeliveryReview({ workspaceId, campaignId, role }: Props) {
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  if (role !== 'owner' && role !== 'editor') return null

  async function check() {
    setBusy(true)
    setMessage('')
    try {
      const { data } = await campaignsAPI.reconciliation(workspaceId, campaignId)
      const { total, candidates } = data
      if (!data.jobId || data.readOnly !== true || !Array.isArray(candidates) ||
          typeof total !== 'number' || !Number.isSafeInteger(total) || total < candidates.length) {
        throw new Error('Incomplete status')
      }
      if (total === 0) {
        setMessage('No unresolved attempts older than 15 minutes. Recent sends may still be processing.')
        return
      }
      const first = candidates[0]?.dispatch_started_at
      if (!first || !Number.isFinite(Date.parse(first))) throw new Error('Missing dispatch time')
      setMessage(`${total.toLocaleString()} ${total === 1 ? 'attempt needs' : 'attempts need'} review. Oldest attempt was ${new Date(first).toLocaleString()}. Check your provider’s activity before resending. Some messages may have gone through.`)
    } catch {
      setMessage('Couldn’t verify delivery. Check your provider’s activity before resending.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mt-2 max-w-sm text-xs font-medium normal-case tracking-normal whitespace-normal">
      <button type="button" className="underline font-bold py-2 text-brutal-fg" disabled={busy} onClick={check}>
        {busy ? 'Checking…' : message ? 'Check again' : 'Check delivery'}
      </button>
      <p role="status" className="leading-relaxed">{message}</p>
    </div>
  )
}

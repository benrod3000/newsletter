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
      if (typeof data.jobId !== 'string' || !data.jobId.trim() || data.readOnly !== true || !Array.isArray(candidates) ||
          typeof total !== 'number' || !Number.isSafeInteger(total) || total < candidates.length) {
        throw new Error('Incomplete status')
      }
      if (total === 0) {
        setMessage('No unresolved attempts older than 15 minutes. Recent sends may still be processing. This check can’t confirm receipt or tell you it’s safe to resend.')
        return
      }
      const first = candidates[0]?.dispatch_started_at
      if (typeof first !== 'string' || !Number.isFinite(Date.parse(first))) throw new Error('Missing dispatch time')
      setMessage(`${total.toLocaleString()} ${total === 1 ? 'attempt needs' : 'attempts need'} review. Oldest attempt was ${new Date(first).toUTCString()}. Don’t resend. Your provider may have accepted the message before the connection dropped.`)
    } catch {
      setMessage('Couldn’t verify delivery. Don’t resend. Check again to refresh the status without sending email.')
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
      {message && (
        <details className="mt-1 leading-relaxed">
          <summary className="cursor-pointer py-2 font-bold underline">How to verify delivery</summary>
          <ol className="list-decimal pl-4 space-y-2">
            <li>Open your email provider’s activity for this workspace. Check the broadcast subject and time, including any fallback provider.</li>
            <li>Match the original message or attempt ID. Time alone can’t identify a message. If the provider accepted it, don’t send another copy.</li>
            <li>If records are missing or disagree, leave the broadcast alone. Ask the person who manages sending to investigate before any retry.</li>
          </ol>
          <p className="mt-2">For example, if your presale email timed out but the provider accepted it, a replacement could give fans two copies.</p>
        </details>
      )}
    </div>
  )
}

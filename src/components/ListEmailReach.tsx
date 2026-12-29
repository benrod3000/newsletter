import { useEffect, useState } from 'react'
import { listsAPI } from '../lib/api'
import { verifiedReach } from '../lib/email-reach'

type Props = { workspaceId: string; listId: string }
type Counts = { total: number; eligible: number }

export default function ListEmailReach(props: Props) {
  return <Reach key={JSON.stringify([props.workspaceId, props.listId])} {...props} />
}

function Reach({workspaceId, listId}: Props) {
  const [result, setResult] = useState<Counts | null | undefined>(undefined)
  const [revision, setRevision] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    const {signal} = controller
    async function check() {
      try {
        const {data} = await listsAPI.emailReach(workspaceId, listId, signal)
        if (signal.aborted) return
        const eligible = verifiedReach(data.total, data.email_eligible)
        setResult(data.workspace_id === workspaceId && data.list_id === listId && eligible !== null
          ? {total: data.total, eligible} : null)
      } catch {
        if (!signal.aborted) setResult(null)
      }
    }
    void check()
    return () => controller.abort()
  }, [workspaceId, listId, revision])

  return <section aria-label="List email eligibility" className="mt-2 border-l-4 border-brutal-green pl-3 text-sm">
    <div className="flex flex-wrap items-center justify-between gap-x-3">
      <p role="status" className="min-w-0 break-words font-semibold">
        {result === undefined ? 'Checking list eligibility…' : result === null ? 'List eligibility unavailable.' :
          result.total === 0 ? 'This list is empty.' :
          `${result.eligible.toLocaleString()} of ${result.total.toLocaleString()} list contacts eligible for email`}
      </p>
      {result !== undefined && <button type="button" className="min-h-11 underline text-brutal-green font-semibold"
        onClick={() => { setResult(undefined); setRevision(n => n + 1) }}>
        {result ? 'Refresh count' : 'Retry count'}
      </button>}
    </div>
    {result && result.total > result.eligible && <p className="text-neutral-600">
      {(result.total - result.eligible).toLocaleString()} {result.total - result.eligible === 1 ? 'contact is' : 'contacts are'} excluded. Email requires confirmation, marketing permission and no suppression.
    </p>}
    <p className="text-xs text-neutral-600">Broadcast review checks eligibility again with any additional filters.</p>
  </section>
}

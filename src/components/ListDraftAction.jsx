import ListEmailReach from './ListEmailReach'
import { useNavigate } from 'react-router-dom'

export default function ListDraftAction({ workspaceId, list }) {
  const navigate = useNavigate()
  return (
    <section aria-label="Saved audience" className="flex flex-wrap items-center justify-between gap-4 border border-neutral-200 bg-white p-4">
      <div className="min-w-0 flex-1 basis-56">
        <p className="font-semibold break-words">{list.name}</p>
        <p className="text-sm text-neutral-600">
          {list.added.toLocaleString()} {list.added === 1 ? 'contact' : 'contacts'} saved.
        </p>
        <ListEmailReach workspaceId={workspaceId} listId={list.id} />
      </div>
      <button type="button" className="min-h-11 border border-brutal-fg bg-brutal-yellow px-4 py-2 text-sm font-semibold"
        onClick={() => navigate('/dashboard/campaigns', { state: { draftList: { workspaceId, id: list.id } } })}>
        Write a broadcast
      </button>
    </section>
  )
}

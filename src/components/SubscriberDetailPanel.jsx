import { useState, useEffect, useRef } from 'react'
import { notesAPI, getAuthToken } from '../lib/api'
import { useToast } from './Toast'

export default function SubscriberDetailPanel({ subscriber, onClose, onRemove }) {
  const toast = useToast()
  const panelRef = useRef(null)
  const restoreFocusTo = useRef(null)
  // Notes & tags state
  const [notes, setNotes] = useState([])
  const [tags, setTags] = useState([])
  const [timeline, setTimeline] = useState([])
  const [timelineLoading, setTimelineLoading] = useState(false)
  const [newNote, setNewNote] = useState('')
  const [newTag, setNewTag] = useState('')
  const [editingName, setEditingName] = useState(false)
  const [editFirst, setEditFirst] = useState(subscriber?.first_name || '')
  const [editLast, setEditLast] = useState(subscriber?.last_name || '')
  // The `?? subscriber?.client_id` fallback that stood here is gone, as its own
  // comment asked once the backend rename was live and stable. Migration 048
  // shipped on 2026-07-30 and `client_id` has not existed on any API response
  // since, so the fallback could only ever have masked a *different* field going
  // missing - which is precisely how this class of bug has stayed invisible
  // elsewhere in the codebase.
  const workspaceId = subscriber?.workspace_id

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (!subscriber?.id || !workspaceId) return
    const token = getAuthToken()
    notesAPI.get(workspaceId, subscriber.id)
      .then(({ data }) => { setNotes(data?.notes || []); setTags(data?.tags || []) })
      .catch(() => {})
    setTimelineLoading(true)
    fetch(`${import.meta.env.VITE_API_URL || 'https://newsletter-core.vercel.app'}/api/clients/${workspaceId}/subscribers/${subscriber.id}/timeline`, {
      headers: { Authorization: `Bearer ${token}` }
    }).then(r => r.json()).then(d => { setTimeline(d.timeline || []) }).catch(() => setTimeline([])).finally(() => setTimelineLoading(false))
  }, [subscriber?.id, workspaceId])
  /* eslint-enable */

  // Same modal a11y contract as ConfirmModal: close on Escape, keep Tab inside
  // the drawer, and restore focus to the trigger on close. Keyed on the
  // subscriber id so it re-arms each time a different row opens the panel.
  useEffect(() => {
    if (!subscriber) return

    restoreFocusTo.current = document.activeElement
    panelRef.current?.focus()

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose?.()
        return
      }
      if (e.key !== 'Tab' || !panelRef.current) return
      const focusable = panelRef.current.querySelectorAll(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      )
      if (!focusable.length) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      restoreFocusTo.current?.focus?.()
    }
    // Keyed on the subscriber's identity, not the object or `onClose`: the trap
    // should arm once per panel opening. Re-running whenever the parent hands
    // down a fresh callback would tear the listener down and steal focus back
    // to the panel mid-interaction.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subscriber?.id])

  if (!subscriber) return null

  const name = [subscriber.first_name, subscriber.last_name].filter(Boolean).join(' ')
  const location = [subscriber.city, subscriber.region, subscriber.country].filter(Boolean).join(', ')

  async function addNote() {
    if (!newNote.trim()) return
    try {
      const { data } = await notesAPI.addNote(workspaceId, subscriber.id, newNote)
      const created = data?.note
      if (created) { setNotes(prev => [created, ...prev]); setNewNote('') }
    } catch {
      // Previously this read the response as JSON and checked for `data.note`,
      // so a 500 - which is what every attempt returned before the table
      // existed - left the note in the box with no explanation.
      toast.addToast('Could not save that note', 'error')
    }
  }

  async function addTag() {
    const tag = newTag.trim().toLowerCase()
    if (!tag) return
    try {
      await notesAPI.addTag(workspaceId, subscriber.id, tag)
      // Updated only after the write succeeds. It used to be applied
      // unconditionally, so a failed request still showed the tag until reload.
      setTags(prev => (prev.includes(tag) ? prev : [...prev, tag]))
      setNewTag('')
    } catch {
      toast.addToast('Could not add that tag', 'error')
    }
  }

  async function saveName() {
    const token = getAuthToken()
    await fetch(`${import.meta.env.VITE_API_URL || 'https://newsletter-core.vercel.app'}/api/clients/${workspaceId}/subscribers/${subscriber.id}`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ first_name: editFirst, last_name: editLast })
    })
    subscriber.first_name = editFirst // eslint-disable-line
    subscriber.last_name = editLast
    setEditingName(false)
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end" onClick={onClose}>
      <div className="absolute inset-0 bg-brutal-fg/30" />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="subscriber-panel-title"
        tabIndex={-1}
        className="relative w-full max-w-md bg-brutal-bg border-l-3 border-brutal-fg overflow-y-auto shadow-brutal animate-slide-in focus:outline-none"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="border-b-3 border-brutal-fg bg-brutal-yellow p-6">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <p className="text-xs font-bold uppercase tracking-wider text-brutal-fg/60 mb-1">Subscriber</p>
              <h2 id="subscriber-panel-title" className="font-heading text-2xl uppercase tracking-wide leading-none break-all">{subscriber.email}</h2>
              {name && !editingName && (
                <div className="flex items-center gap-2">
                  <p className="text-sm font-bold mt-1">{name}</p>
                  <button onClick={() => { setEditingName(true); setEditFirst(subscriber.first_name || ''); setEditLast(subscriber.last_name || '') }} className="text-[10px] font-bold text-brutal-muted hover:text-brutal-fg uppercase tracking-wider">Edit</button>
                </div>
              )}
              {editingName && (
                <div className="mt-2 space-y-2">
                  <div className="flex gap-2">
                    <input value={editFirst} onChange={e => setEditFirst(e.target.value)} placeholder="First name" className="flex-1 px-3 py-1.5 bg-white border-2 border-brutal-fg text-xs focus:outline-none" />
                    <input value={editLast} onChange={e => setEditLast(e.target.value)} placeholder="Last name" className="flex-1 px-3 py-1.5 bg-white border-2 border-brutal-fg text-xs focus:outline-none" />
                  </div>
                  <div className="flex gap-2">
                    <button onClick={saveName} className="px-3 py-1 border-2 border-brutal-fg bg-brutal-yellow text-brutal-fg text-[10px] font-bold uppercase tracking-wider">Save</button>
                    <button onClick={() => setEditingName(false)} className="px-3 py-1 border-2 border-brutal-fg bg-white text-brutal-fg text-[10px] font-bold uppercase tracking-wider">Cancel</button>
                  </div>
                </div>
              )}
              {!name && !editingName && (
                <button onClick={() => { setEditingName(true); setEditFirst(''); setEditLast('') }} className="text-xs font-bold text-brutal-muted hover:text-brutal-fg mt-1 uppercase tracking-wider">+ Add name</button>
              )}
            </div>
            <button onClick={onClose} aria-label="Close subscriber details" className="px-2 py-1 border-3 border-brutal-fg bg-white text-brutal-fg font-bold text-lg leading-none hover:opacity-80">×</button>
          </div>
          <span className={`inline-block mt-3 text-xs font-bold px-2 py-1 border border-brutal-fg ${
            subscriber.suppressed ? 'bg-brutal-bg text-brutal-fg' : subscriber.confirmed ? 'bg-brutal-green text-white' : 'bg-brutal-yellow text-brutal-fg'
          }`}>
            {subscriber.suppressed ? (subscriber.suppressed_reason === 'unsubscribe' ? 'unsubscribed' : 'suppressed') : subscriber.confirmed ? 'confirmed' : 'pending'}
          </span>
          {subscriber.health_score && (
            <span className={`inline-block ml-2 mt-3 text-xs font-bold px-2 py-1 border border-brutal-fg ${
              subscriber.health_score === 'active' ? 'bg-brutal-green/10 text-brutal-green' :
              subscriber.health_score === 'at_risk' ? 'bg-brutal-yellow/10 text-brutal-yellow-800' :
              'bg-brutal-red/10 text-brutal-red'
            }`}>
              {subscriber.health_score === 'active' ? '🟢' : subscriber.health_score === 'at_risk' ? '🟡' : '🔴'} {subscriber.health_score}
            </span>
          )}
        </div>

        {/* Profile info */}
        <div className="p-6 space-y-6">
          <Section title="Profile">
            {(subscriber.phone || subscriber.phone_number) && <Row label="Phone" value={subscriber.phone || subscriber.phone_number} />}
            {subscriber.sms_consent && <Row label="SMS Consent" value="✅ Yes" />}
            {subscriber.date_of_birth && <Row label="Date of Birth" value={subscriber.date_of_birth} />}
            {location && <Row label="Location" value={location} />}
            {subscriber.postal_code && <Row label="ZIP / Postal" value={subscriber.postal_code} />}
            {(subscriber.latitude && subscriber.longitude) && (
              <div className="flex items-center justify-between py-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-brutal-muted">Map</span>
                <a
                  href={`https://maps.google.com/?q=${subscriber.latitude},${subscriber.longitude}`}
                  target="_blank"
                  rel="noopener"
                  className="text-xs font-bold text-brutal-green hover:underline flex items-center gap-1"
                >
                  📍 View on map →
                </a>
              </div>
            )}
            {subscriber.timezone && <Row label="Timezone" value={subscriber.timezone} />}
            <Row label="Joined" value={subscriber.created_at ? new Date(subscriber.created_at).toLocaleDateString() : 'None'} />
          </Section>

          {/* Subscriber Journey Timeline */}
          <Section title="Journey">
            {timelineLoading ? (
              <p className="text-xs text-brutal-muted">Loading timeline...</p>
            ) : timeline.length === 0 ? (
              <p className="text-xs text-brutal-muted">No activity recorded yet.</p>
            ) : (
              <div className="space-y-0 relative">
                <div className="absolute left-[11px] top-2 bottom-2 w-0.5 bg-brutal-fg/10" />
                {timeline.map((event, i) => (
                  <div key={i} className="flex gap-3 py-1.5 relative">
                    <span className="shrink-0 text-xs z-10">{event.icon}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold">{event.label}</p>
                      {event.detail && <p className="text-[10px] text-brutal-muted mt-0.5">{event.detail}</p>}
                      <p className="text-[9px] text-brutal-muted mt-0.5">{new Date(event.date).toLocaleDateString()} {new Date(event.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Section>

          <Section title="Attribution">
            {subscriber.utm_source && <Row label="UTM Source" value={subscriber.utm_source} />}
            {subscriber.utm_medium && <Row label="UTM Medium" value={subscriber.utm_medium} />}
            {subscriber.utm_campaign && <Row label="UTM Campaign" value={subscriber.utm_campaign} />}
            {subscriber.referrer && <Row label="Referrer" value={subscriber.referrer} />}
            {!subscriber.utm_source && !subscriber.referrer && <p className="text-xs text-brutal-muted">No attribution data</p>}
          </Section>

          <Section title="Consent">
            <Row label="Email Marketing" value={subscriber.consent_email_marketing ? 'Yes' : 'No'} />
            <Row label="Analytics" value={subscriber.consent_analytics_tracking ? 'Yes' : 'No'} />
            {subscriber.suppressed && <Row label="Suppressed" value={subscriber.suppressed_reason || 'Yes'} />}
          </Section>

          {/* Tags */}
          <Section title="Tags">
            <div className="flex flex-wrap gap-1.5">
              {tags.map(t => (
                <span key={t} className="px-2 py-0.5 border-2 border-brutal-fg bg-brutal-yellow text-[10px] font-bold uppercase">{t}</span>
              ))}
              <input value={newTag} onChange={e => setNewTag(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && addTag()}
                placeholder="+ tag" className="w-24 px-2 py-0.5 border-2 border-brutal-fg text-[10px] focus:outline-none" />
            </div>
          </Section>

          {/* Notes */}
          <Section title="Notes">
            <div className="flex gap-2 mb-2">
              <input value={newNote} onChange={e => setNewNote(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && addNote()}
                placeholder="Add a note..." className="flex-1 px-3 py-1.5 border-2 border-brutal-fg text-xs focus:outline-none" />
              <button onClick={addNote} className="px-3 py-1.5 border-2 border-brutal-fg bg-brutal-yellow text-xs font-bold uppercase hover:shadow-brutal transition">Add</button>
            </div>
            {notes.map(n => (
              <div key={n.id} className="border-l-3 border-brutal-fg pl-3 py-1 mb-1">
                <p className="text-xs">{n.note}</p>
                <p className="text-[9px] text-brutal-muted mt-0.5">{new Date(n.created_at).toLocaleDateString()}</p>
              </div>
            ))}
          </Section>
        </div>

        {/* Actions */}
        <div className="border-t-3 border-brutal-fg p-6 space-y-3 bg-white">
          <button
            onClick={() => onRemove(subscriber.id)}
            disabled={subscriber.suppressed}
            title={subscriber.suppressed ? 'Protected to preserve opt-out history' : undefined}
            className="w-full px-4 py-3 border-3 border-brutal-fg bg-brutal-red text-white font-bold text-xs uppercase tracking-wider hover:opacity-80 disabled:opacity-50"
          >
            {subscriber.suppressed ? 'Protected contact' : 'Remove Subscriber'}
          </button>
          <button
            onClick={onClose}
            className="w-full px-4 py-3 border-3 border-brutal-fg bg-white text-brutal-fg font-bold text-xs uppercase tracking-wider hover:opacity-80"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
}

function Section({ title, children }) {
  return (
    <div>
      <h4 className="text-xs font-bold uppercase tracking-wider text-brutal-muted mb-2 border-b border-brutal-fg/20 pb-1">{title}</h4>
      <div className="space-y-1.5">{children}</div>
    </div>
  )
}

function Row({ label, value }) {
  return (
    <div className="flex justify-between text-sm">
      <span className="text-brutal-muted font-bold">{label}</span>
      <span className="text-brutal-fg font-bold">{value}</span>
    </div>
  )
}

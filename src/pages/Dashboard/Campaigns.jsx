import ListEmailReach from '../../components/ListEmailReach'
import DeliveryReview from './Campaigns/DeliveryReview'
import { useEffect, useState, useRef, useCallback, lazy, Suspense } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { CalendarDays, ChevronLeft, ChevronRight, FileText, Plus, Smartphone } from 'lucide-react'
import { useAuthStore } from '../../stores/authStore'
import { campaignsAPI, listsAPI, getAuthToken } from '../../lib/api'
import SendFlow from '../../components/SendFlow'
import { EmptyState, LoadingState } from '../../components/ux'
import Btn from '../../components/ui/Button'
import { useToast } from '../../components/Toast'
// The rich-text editor pulls in TipTap and dominates this route's bundle, but
// it is only rendered while editing a campaign - most visits here are to read
// the list. Loading it on demand keeps the list view light.
const EmailEditor = lazy(() => import('../../components/EmailEditor'))
import ConfirmModal from '../../components/ConfirmModal'
import { useCommandAction } from '../../components/useCommandAction'
import { STATUS_STYLES, STATUS_LABELS, AUDIENCE_OPTIONS, getAudienceLabel } from './Campaigns/constants'
import { SMS_ENABLED } from '../../lib/features'
import { smsSegments, estimateSmsCost, withoutNonGsm, MAX_SMS_SEGMENTS } from '../../lib/sms-segments'

export default function CampaignsPage() {
  const { workspaceId, email, role } = useAuthStore()
  const location = useLocation()
  const navigate = useNavigate()
  const [request] = useState(() => location.state?.draftList)
  const props = { workspaceId, email, role }
  const key = JSON.stringify([workspaceId, email])

  // Consume the shortcut once. Refreshing a saved draft must not start another.
  useEffect(() => {
    if (request && location.state?.draftList) {
      navigate(location.pathname, { replace: true, state: null })
    }
  }, [request, location.state, location.pathname, navigate])

  if (!request) return <WorkspaceBroadcasts key={key} {...props} />
  if (!workspaceId || request.workspaceId !== workspaceId || !['owner', 'editor'].includes(role) ||
      typeof request.id !== 'string' || !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(request.id)) {
    return <ListUnavailable />
  }
  return <ListDraft key={key} {...props} listId={request.id} requireClickList={request.requireClickList === true} />
}

function ListUnavailable({ retry }) {
  return (
    <div role="alert" className="space-y-3 border border-neutral-200 p-5">
      <p>We couldn’t verify this list. No broadcast was started.</p>
      <div className="flex flex-wrap gap-4">
        {retry && <button type="button" onClick={retry} className="underline">Try again</button>}
        <Link to="/dashboard/subscribers" className="underline">Back to contacts</Link>
      </div>
    </div>
  )
}

function ListDraft({ listId, requireClickList, ...props }) {
  const { workspaceId } = props
  const [attempt, setAttempt] = useState(0)
  const [verified, setVerified] = useState(null)
  useEffect(() => {
    let current = true
    async function verify() {
      try {
        const { data } = await listsAPI.list(workspaceId)
        const matches = data.lists.filter(list => list.id === listId && list.workspace_id === workspaceId)
        if (current) setVerified(matches.length === 1 && matches[0].name?.trim() &&
          (!requireClickList || matches[0].click_derived === true) ? data.lists : false)
      } catch {
        if (current) setVerified(false)
      }
    }
    verify()
    return () => { current = false }
  }, [workspaceId, listId, requireClickList, attempt])

  if (verified === null) return <p role="status">Checking your list…</p>
  if (!verified) return <ListUnavailable retry={() => { setVerified(null); setAttempt(n => n + 1) }} />
  return <WorkspaceBroadcasts {...props} initialLists={verified} initialAudience={`list:${listId}`} />
}

function WorkspaceBroadcasts({ workspaceId, email, role, initialLists, initialAudience }) {
  const toast = useToast()
  const [campaigns, setCampaigns] = useState([])
  const [lists, setLists] = useState(initialLists ?? [])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [busyId, setBusyId] = useState(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)
  const [viewMode, setViewMode] = useState('cards')
  const [calendarMonth, setCalendarMonth] = useState(new Date().getMonth())
  const [calendarYear, setCalendarYear] = useState(new Date().getFullYear())
  const [editingId, setEditingId] = useState(initialAudience ? 'new' : null)
  const [editCampaign, setEditCampaign] = useState(initialAudience ? { name: '', title: '', subject: '', audience: initialAudience, status: 'draft' } : null)
  const [editContent, setEditContent] = useState('')
  const [editSubject, setEditSubject] = useState('')
  const [editAudience, setEditAudience] = useState(initialAudience ?? 'confirmed')
  const selectedList = lists.find(list => list.workspace_id === workspaceId && editAudience === `list:${list.id}`)
  const clickListSelected = lists.some(list => list.click_derived === true && editAudience === `list:${list.id}`)
  const [listsError, setListsError] = useState(null)
  const [autosaving, setAutosaving] = useState(false)
  // The indicator was driven purely by "is a request in flight", so a failed
  // save rendered a green "Saved" over unsaved newsletter copy.
  const [autosaveFailed, setAutosaveFailed] = useState(false)
  const saveLock = useRef(false)
  const reviewLock = useRef(false)
  const [openingReview, setOpeningReview] = useState(false)
  const readOnly = editingId !== null && editingId !== 'new' && editCampaign?.status !== 'draft'
  const dirty = !readOnly && (editingId === 'new' || editContent !== (editCampaign?.editor_html || '') || editSubject !== (editCampaign?.subject || '') || editAudience !== (editCampaign?.audience || 'confirmed'))
  const [testEmailId, setTestEmailId] = useState(null)
  const [testEmail, setTestEmail] = useState('')
  const [testSending, setTestSending] = useState(false)
  const [smsOpen, setSmsOpen] = useState(false)
  const [smsMessage, setSmsMessage] = useState('')
  const [smsSending, setSmsSending] = useState(false)
  // null means not loaded yet. 0 is a real answer and must look different.
  const [smsCount, setSmsCount] = useState(null)
  const [smsPreview, setSmsPreview] = useState(false)

  /*
    Derived, not stored. The segment count has to track the textarea exactly;
    holding it in state means one render where the count and the body disagree,
    and the number it disagrees about is the price.

    The opt-out line the backend appends is included, because the operator is
    billed for it.
  */
  const smsBodyAsSent = smsMessage.trim() ? `${smsMessage.trimEnd()}\nReply STOP to opt out` : ''
  const smsInfo = smsSegments(smsBodyAsSent)
  const smsCost = estimateSmsCost(smsCount ?? 0, smsBodyAsSent)
  const [confirmAction, setConfirmAction] = useState(null) // { title, message, onConfirm, danger }
  const [sendFlowCampaign, setSendFlowCampaign] = useState(null)
  const [confirmDiscard, setConfirmDiscard] = useState(false)
  const [inlineEditId, setInlineEditId] = useState(null)
  const [inlineEditVal, setInlineEditVal] = useState('')
  const { action, consume } = useCommandAction()
  const pendingSends = useRef({}) // { [campaignId]: { pollCount: number, intervalId: any } }
  // Render must not read the ref above: on the poll-timeout path it is mutated
  // with no state change, so React never re-rendered and the row pulsed
  // "Sending..." forever, contradicting the toast that just said to check back.
  const [sendingIds, setSendingIds] = useState({})

  function startPollingSend(id) {
    if (pendingSends.current[id]) return
    let pollCount = 0
    const intervalId = setInterval(async () => {
      pollCount++
      try {
        const { data } = await campaignsAPI.list(workspaceId)
        const updated = (data.campaigns || []).find(c => c.id === id)
        if (updated && updated.status === 'sent') {
          clearInterval(intervalId)
          delete pendingSends.current[id]
          setSendingIds(({ [id]: _drop, ...rest }) => rest)
          await loadCampaigns()
          toast.addToast(`Broadcast reported sent: ${(updated.sent_count ?? 0).toLocaleString()}. See delivery reports for outcomes.`, 'success')
        } else if (pollCount >= 30) {
          // 5 min timeout (~10s × 30)
          clearInterval(intervalId)
          delete pendingSends.current[id]
          setSendingIds(({ [id]: _drop, ...rest }) => rest)
          toast.addToast('Still delivering. Check back in a moment.', 'info')
        }
      } catch { /* keep polling */ }
    }, 10000)
    pendingSends.current[id] = { pollCount, intervalId }
    setSendingIds((prev) => ({ ...prev, [id]: true }))
  }

  useEffect(() => {
    return () => {
      // Cleanup all polling intervals on unmount
      Object.values(pendingSends.current).forEach(p => clearInterval(p.intervalId))
      pendingSends.current = {}
    }
  }, [])


  useEffect(() => {
    if (!action) return
    const id = action.id
    consume()
    if (id === 'create-campaign') startNewCampaign()
  }, [action?.timestamp])

  useEffect(() => {
    if (workspaceId) { loadCampaigns(); if (!initialLists) loadLists() }
    document.title = 'Broadcasts | Veloce'
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspaceId])

  async function loadLists() {
    // An empty catch here dropped the "Custom Lists" optgroup from the audience
    // picker with no explanation, which reads as "my lists were deleted".
    try { const { data } = await listsAPI.list(workspaceId); setLists(data.lists || []); setListsError(null) }
    catch (err) {
      console.error('Failed to load lists:', err)
      setListsError('Could not load your custom lists.')
    }
  }

  async function loadCampaigns() {
    setLoading(true); setError(null)
    try { const { data } = await campaignsAPI.list(workspaceId); setCampaigns(data.campaigns || []) }
    catch { setError('Could not load campaigns') }
    finally { setLoading(false) }
  }

  async function startNewCampaign() {
    if (editingId || saveLock.current) return
    setAutosaveFailed(false)
    setEditingId('new')
    setEditCampaign({ name: '', title: '', subject: '', audience: 'confirmed', status: 'draft' })
    setEditContent('')
    setEditSubject('')
    setEditAudience('confirmed')
  }

  /**
   * Opens the staged send flow rather than sending.
   *
   * This used to raise a one-click confirm whose three figures were all
   * fabricated: the recipient count read `sent_count` (how many were *already*
   * sent, so 0 on a draft, falling through to the string "all confirmed"), the
   * cost was `(sent_count || 100) * 0.0001`, and it said "via AWS SES" whatever
   * provider the workspace used. SendFlow replaces it with a preview, a required
   * test send, and a real count from the same SQL predicate the send uses.
   */
  async function sendNow(id) {
    if (saveLock.current || reviewLock.current) return
    reviewLock.current = true
    setOpeningReview(true)
    try {
      if (editingId) {
        if (readOnly) { toast.addToast('Return the broadcast to draft before reviewing changes.', 'warning'); return }
        if (id !== editingId) { toast.addToast('Close the current editor before reviewing another broadcast', 'warning'); return }
        id = await saveDraft()
        if (!id) return
      }
      // Read from the freshly saved draft, not from `campaigns`, which may be a
      // render behind the editor after an autosave.
      const saved = await refreshCampaign(id)
      if (!saved) return
      if (saved.status !== 'draft' && saved.status !== 'scheduled') {
        toast.addToast('This broadcast is no longer available to send.', 'warning')
        return
      }
      setSendFlowCampaign(saved)
    } finally {
      reviewLock.current = false
      setOpeningReview(false)
    }
  }

  /** The campaign as the server currently has it, which is what would be sent. */
  async function refreshCampaign(id) {
    try {
      const { data } = await campaignsAPI.list(workspaceId)
      const list = data?.campaigns || data?.data?.campaigns || []
      const found = list.find((c) => c.id === id)
      if (!found) toast.addToast('Could not load this newsletter', 'error')
      setCampaigns(list)
      return found || null
    } catch {
      toast.addToast('Could not load this newsletter', 'error')
      return null
    }
  }

  async function handleFlowSent(id, { scheduled = false } = {}) {
    setSendFlowCampaign(null)
    if (editingId === id) discardAndClose()
    setBusyId(id)
    try {
      await loadCampaigns()
      // SendFlow reports the outcome itself now, with the recipient count for a
      // send or the time for a schedule. A second toast here said "on its way"
      // for both, which is wrong for a campaign queued for next Tuesday.
      if (!scheduled) startPollingSend(id)
    } finally { setBusyId(null) }
  }

  async function handleSendTest() {
    if (!testEmail.trim() || !testEmailId) return
    setTestSending(true)
    try {
      await campaignsAPI.sendTest(workspaceId, testEmailId, testEmail.trim())
      toast.addToast(`Test sent to ${testEmail.trim()}`, 'success')
      setTestEmailId(null)
      setTestEmail('')
    } catch (err) {
      const apiErr = err?.response?.data?.error
      toast.addToast(typeof apiErr === 'object' ? apiErr?.message : apiErr || 'Failed to send test', 'error')
    } finally { setTestSending(false) }
  }

  async function deleteCampaign(id) {
    setBusyId(id)
    try {
      await campaignsAPI.remove(workspaceId, id)
      setCampaigns((prev) => prev.filter((c) => c.id !== id))
      toast.addToast('Draft deleted', 'success')
    } catch (err) {
      const apiErr = err?.response?.data?.error
      toast.addToast(typeof apiErr === 'object' ? apiErr?.message : apiErr || 'Failed to delete', 'error')
    } finally {
      setBusyId(null)
      setConfirmDeleteId(null)
    }
  }

  function requestUnschedule(c) {
    if (c.status !== 'scheduled' || busyId || editingId) return
    setConfirmAction({ title: 'Return to draft?', message: 'This cancels the pending schedule if it has not started. You can edit the draft and complete a fresh sending review afterward.', confirmLabel: 'Return to draft', danger: true, onCancel: () => setConfirmAction(null), onConfirm: async () => {
      setConfirmAction(null); setBusyId(c.id)
      try {
        const {data} = await campaignsAPI.unschedule(workspaceId,c.id)
        if (data?.status !== 'draft') throw new Error('Schedule status could not be verified')
        await loadCampaigns()
        toast.addToast('Schedule canceled. Broadcast returned to draft.', 'success')
      } catch { toast.addToast('Could not cancel the schedule. Refresh to check its current status.', 'error'); await loadCampaigns() }
      finally { setBusyId(null) }
    } })
  }

  // ---- Edit draft flow ----
  function openEditor(c) {
    if (editingId || saveLock.current) return
    setAutosaveFailed(false)
    setEditingId(c.id)
    setEditCampaign(c)
    setEditContent(c.editor_html || '')
    setEditSubject(c.subject || '')
    setEditAudience(c.audience || 'confirmed')
  }

  function closeEditor() {
    if (saveLock.current || reviewLock.current) return
    if (dirty) {
      setConfirmDiscard(true)
      return
    }
    discardAndClose()
  }

  function discardAndClose() {
    if (saveLock.current) return
    setConfirmDiscard(false)
    setEditingId(null)
    setEditCampaign(null)
    setEditContent('')
    setEditSubject('')
    setEditAudience('confirmed')
  }

  // Explicit saves serialize writes and persist the complete draft before review.
  const saveDraft = useCallback(async ({ automatic = false } = {}) => {
    if (!editingId || readOnly || !workspaceId || saveLock.current || (automatic && reviewLock.current)) return null
    if (!editSubject.trim()) {
      if (!automatic) toast.addToast('Please enter a subject line', 'warning')
      return null
    }
    saveLock.current = true
    setAutosaving(true)
    setAutosaveFailed(false)
    const fields = { editor_html: editContent, subject: editSubject, audience: editAudience }
    let id = editingId
    try {
      if (id === 'new') {
        const { data } = await campaignsAPI.create(workspaceId, { title: editSubject.slice(0, 60), ...fields })
        id = data?.id
        if (!id) throw new Error('Draft ID missing')
        setEditingId(id)
      } else {
        await campaignsAPI.update(workspaceId, id, fields)
      }
      setEditCampaign(prev => ({ ...prev, ...fields, id, status: 'draft' }))
      if (!automatic) toast.addToast('Draft saved', 'success')
      if (!automatic) await loadCampaigns()
      return id
    } catch {
      setAutosaveFailed(true)
      if (!automatic) toast.addToast('Failed to save draft. Your changes remain in the editor.', 'error')
      return null
    } finally {
      saveLock.current = false
      setAutosaving(false)
    }
  // loadCampaigns is only used for explicit saves; workspaceId scopes that request.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editingId, readOnly, workspaceId, editContent, editSubject, editAudience, toast])

  // Existing drafts only: never create a campaign merely because someone typed.
  // A failed background save waits for explicit retry instead of looping.
  useEffect(() => {
    if (!editingId || readOnly || editingId === 'new' || !dirty || autosaving || autosaveFailed || openingReview || sendFlowCampaign || !editSubject.trim()) return
    const timer = setTimeout(() => { saveDraft({ automatic: true }) }, 2000)
    return () => clearTimeout(timer)
  }, [editingId, readOnly, dirty, autosaving, autosaveFailed, openingReview, sendFlowCampaign, editSubject, saveDraft])

  return (
    <div className="dashboard-stack">
      {/* Staged send: preview, required test, real recipient count, then send. */}
      {sendFlowCampaign && (
        <SendFlow
          key={sendFlowCampaign.id}
          campaign={sendFlowCampaign}
          lists={lists}
          workspaceId={workspaceId}
          ownEmail={email}
          onClose={() => setSendFlowCampaign(null)}
          onSent={handleFlowSent}
        />
      )}

      {/* Confirm Modal */}
      {confirmAction && (
        <ConfirmModal
          open={true}
          title={confirmAction.title}
          message={confirmAction.message}
          confirmLabel={confirmAction.confirmLabel || "Send"}
          onConfirm={confirmAction.onConfirm}
          onCancel={confirmAction.onCancel}
          danger={confirmAction.danger}
        />
      )}

      <ConfirmModal
        open={confirmDiscard}
        title="Discard changes"
        message="This campaign has unsaved changes. Leaving now will lose them."
        confirmLabel="Discard"
        cancelLabel="Keep editing"
        danger
        onConfirm={discardAndClose}
        onCancel={() => setConfirmDiscard(false)}
      />


      <div className="flex items-center justify-between flex-wrap gap-4 border-b border-neutral-200 pb-4">
        <div>
          <h2 className="text-3xl font-semibold tracking-tight leading-tight">
            <span className="text-brutal-green">Broadcasts</span>
          </h2>
          <p className="text-xs font-bold text-brutal-muted uppercase tracking-wider mt-1">Create and send messages to your people</p>
        </div>
        {/* Wraps: three controls in one non-wrapping row ran off a phone screen,
            taking the SMS button with it. */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex border border-neutral-200 bg-white overflow-x-auto">
            <button aria-pressed={viewMode === 'table'} onClick={() => setViewMode('table')} className={`shrink-0 px-3 py-1.5 font-medium text-xs transition ${viewMode === 'table' ? 'bg-brutal-yellow text-brutal-fg' : 'bg-white text-brutal-muted hover:text-brutal-fg'}`}>Table</button>
            <button aria-pressed={viewMode === 'cards'} onClick={() => setViewMode('cards')} className={`shrink-0 px-3 py-1.5 font-medium text-xs transition border-l border-neutral-200 ${viewMode === 'cards' ? 'bg-brutal-yellow text-brutal-fg' : 'bg-white text-brutal-muted hover:text-brutal-fg'}`}>Cards</button>
            <button aria-pressed={viewMode === 'calendar'} onClick={() => setViewMode('calendar')} className={`shrink-0 px-3 py-1.5 font-medium text-xs transition border-l border-neutral-200 ${viewMode === 'calendar' ? 'bg-brutal-yellow text-brutal-fg' : 'bg-white text-brutal-muted hover:text-brutal-fg'}`}>Calendar</button>
          </div>
          <Btn variant="primary" size="md" onClick={startNewCampaign} disabled={!!editingId} icon={<Plus size={16} aria-hidden="true"/>}>New broadcast</Btn>
          {SMS_ENABLED && <button
            onClick={async () => {
              setSmsOpen(!smsOpen)
              if (!smsOpen) {
                try {
                  const token = getAuthToken()
                  const res = await fetch(`${import.meta.env.VITE_API_URL || 'https://newsletter-core.vercel.app'}/api/clients/${workspaceId}/campaigns/sms`, { headers: { Authorization: `Bearer ${token}` } })
                  const data = await res.json()
                  if (!res.ok || typeof data.reachable !== 'number') throw new Error('Audience unavailable')
                  setSmsCount(data.reachable)
                } catch {
                  // Left null rather than set to 0. Showing "0 contacts" for a
                  // failed count is the same class of lie as reporting a send
                  // that did not happen.
                  setSmsCount(null)
                }
              }
            }}
            className="px-3 py-2 border border-neutral-200 bg-brutal-green text-white font-bold text-[10px] uppercase tracking-wider hover:border-neutral-400 transition flex items-center gap-1.5"
          >
            <Smartphone size={14} aria-hidden="true"/> SMS/RCS {smsOpen ? 'Hide' : 'Show'}
          </button>}
        </div>
      </div>
      {/* SMS Panel */}
      {SMS_ENABLED && smsOpen && (
        <div className="border border-neutral-200 bg-white p-5 space-y-4 animate-fade-up">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xl font-semibold tracking-tight">SMS campaign</h3>
              <p className="text-[10px] text-brutal-muted font-bold uppercase tracking-wider mt-0.5">
                {smsCount === null ? 'Counting...' : `${smsCount} contacts with a number and SMS consent`}
              </p>
            </div>
            <span className="text-[9px] font-bold bg-brutal-surface px-2 py-1 border border-brutal-fg uppercase">Beta</span>
          </div>

          <div>
            <label htmlFor="sms-body" className="block text-xs font-medium text-brutal-muted mb-1">
              Message
            </label>
            <textarea
              id="sms-body"
              value={smsMessage}
              onChange={(e) => setSmsMessage(e.target.value)}
              placeholder="Your message. An opt-out line is added automatically."
              rows={3}
              className="w-full px-4 py-3 bg-brutal-bg border border-neutral-200 text-sm focus-visible:outline-2 focus:bg-brutal-yellow/10 resize-y"
            />
          </div>

          {/*
            Segments, not characters.
            There is no character limit worth showing: carriers bill per segment,
            and the segment size depends on the encoding. The old counter said
            "/320", which corresponded to nothing on the invoice.
          */}
          <div className="flex items-center gap-3 flex-wrap text-xs font-medium">
            <span className={smsInfo.segments > 1 ? 'text-brutal-fg' : 'text-brutal-muted'}>
              {smsInfo.segments} segment{smsInfo.segments === 1 ? '' : 's'} per recipient
            </span>
            <span className="text-brutal-muted">
              {smsInfo.remainingInSegment} left in this one
            </span>
            <button
              onClick={() => setSmsPreview(!smsPreview)}
              className="px-3 py-1 border border-neutral-200 bg-white hover:bg-brutal-surface transition"
            >
              {smsPreview ? 'Hide preview' : 'Preview'}
            </button>
          </div>

          {/*
            The expensive, invisible mistake: one character outside GSM-7 drops
            capacity from 160 to 70, so a pasted curly apostrophe can nearly
            triple the cost of the whole send. Name the characters responsible.
          */}
          {smsInfo.encoding === 'UCS-2' && (
            <p className="text-[10px] font-bold text-brutal-fg bg-brutal-yellow border border-neutral-200 px-3 py-2">
              These characters cut each segment from 160 to 70:{' '}
              <span className="font-mono">{smsInfo.nonGsmCharacters.join(' ')}</span>. Replacing them
              would bring this message down to {smsSegments(withoutNonGsm(smsBodyAsSent)).segments}{' '}
              segment(s) per recipient.
            </p>
          )}

          {smsInfo.segments > MAX_SMS_SEGMENTS && (
            <p className="text-[10px] font-bold text-white bg-brutal-red border border-neutral-200 px-3 py-2">
              Too long to send. The limit is {MAX_SMS_SEGMENTS} segments per recipient.
            </p>
          )}

          {smsPreview && smsMessage && (
            <div className="border border-neutral-200/30 p-3 bg-white max-w-[280px]">
              <p className="text-[8px] font-bold uppercase tracking-wider text-brutal-muted mb-1">Preview</p>
              <div className="bg-gray-100 p-3 rounded text-xs whitespace-pre-wrap">
                {smsMessage}
                {'\n'}Reply STOP to opt out
              </div>
              <p className="text-[8px] text-brutal-muted mt-1 font-bold uppercase tracking-wider">
                The opt-out line is added for you and is counted above
              </p>
            </div>
          )}

          <div className="flex items-center justify-between flex-wrap gap-3">
            <p className="text-[10px] text-brutal-muted font-bold">
              Sends between 8am and 9pm in each contact's local time
            </p>
            <button
              onClick={() => {
                if (!smsMessage.trim()) { toast.addToast('Enter a message', 'warning'); return }
                setConfirmAction({
                  title: 'Send SMS Campaign?',
                  message:
                    `"${smsMessage.trim().slice(0, 50)}${smsMessage.length > 50 ? '...' : ''}" goes to ${smsCount} contacts ` +
                    `at ${smsInfo.segments} segment(s) each. Estimated cost $${smsCost.toFixed(2)} via Twilio, before carrier surcharges. ` +
                    `Anyone outside 8am to 9pm locally is sent later.`,
                  onConfirm: async () => {
                    setConfirmAction(null)
                    setSmsSending(true)
                    try {
                      const token = getAuthToken()
                      const res = await fetch(`${import.meta.env.VITE_API_URL || 'https://newsletter-core.vercel.app'}/api/clients/${workspaceId}/campaigns/sms`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                        body: JSON.stringify({ message: smsMessage.trim() }),
                      })
                      const data = await res.json()
                      /*
                        Read `ok`, not `sent`.
                        The send is a durable queue now, so a perfectly successful
                        request routinely comes back with sent: 0 and the whole
                        audience still queued - a long code manages about one
                        message a second. The old check was `data.sent > 0`, which
                        would have reported every large send as a failure.
                      */
                      if (!res.ok) {
                        toast.addToast(data.error || 'Failed to send', 'error')
                      } else if (data.remaining > 0) {
                        toast.addToast(
                          `Queued ${data.queued}. ${data.sent} sent so far, the rest continues automatically.`,
                          'success'
                        )
                      } else {
                        toast.addToast(`Sent to ${data.sent} contact${data.sent === 1 ? '' : 's'}.`, 'success')
                      }
                    } catch { toast.addToast('Failed to send', 'error') }
                    finally { setSmsSending(false) }
                  },
                  onCancel: () => setConfirmAction(null),
                })
              }}
              disabled={smsSending || smsCount === null || !smsMessage.trim() || smsInfo.segments > MAX_SMS_SEGMENTS}
              className="px-5 py-2 border border-neutral-200 bg-brutal-green text-white font-medium text-xs hover:border-neutral-400 transition disabled:opacity-50"
            >
              {smsSending ? 'Sending...' : smsCount === null ? 'Audience count unavailable' : `Send to ${smsCount} // ${smsCost.toFixed(2)}`}
            </button>
          </div>
        </div>
      )}
      {/* ======== EDIT DRAFT PANEL (also used for new newsletters) ======== */}
      {(editingId || editingId === 'new') && (
        <div className="border border-neutral-200 bg-white animate-fade-up">
          <div className="border-b border-neutral-200 bg-white px-4 py-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <span className="text-xl font-semibold tracking-tight">{editingId === 'new' ? 'New broadcast' : readOnly ? 'Broadcast details' : 'Edit broadcast'}</span>
              {editCampaign?.name && <span className="text-xs font-medium bg-brutal-bg px-2 py-1 break-all">{editCampaign.name}</span>}
            </div>
            <button onClick={closeEditor} disabled={autosaving || openingReview || !!sendFlowCampaign} className="px-3 py-1 border border-neutral-200 bg-white text-brutal-fg font-medium text-xs hover:border-neutral-400 transition">
              Close
            </button>
          </div>

          <fieldset disabled={autosaving || openingReview || !!sendFlowCampaign} className="p-3 sm:p-5 space-y-4 min-w-0">
            {readOnly && <p className="border border-neutral-200 bg-brutal-bg p-3 text-sm">This broadcast is read-only. {editCampaign?.status === 'scheduled' ? 'Close this view and return it to draft before editing.' : 'Its saved content and audience are shown for reference.'}</p>}
            {/* Subject + Audience row */}
            <div className="grid sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label htmlFor="broadcast-subject" className="block text-xs font-medium text-brutal-muted mb-1">Subject Line</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    id="broadcast-subject"
                    readOnly={readOnly}
                    value={editSubject}
                    onChange={(e) => setEditSubject(e.target.value)}
                    className="flex-1 min-w-0 px-3 py-3 bg-white border border-neutral-200 text-sm focus-visible:outline-2 focus:bg-brutal-yellow/10 placeholder:text-brutal-muted"
                    placeholder="Enter a subject line"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="broadcast-audience" className="block text-xs font-medium text-brutal-muted mb-1">Audience</label>
                <select
                  id="broadcast-audience"
                  aria-describedby={clickListSelected ? 'click-list-note' : undefined}
                  disabled={readOnly}
                  value={editAudience}
                  onChange={(e) => setEditAudience(e.target.value)}
                  className="w-full min-w-0 px-3 py-3 bg-white border border-neutral-200 text-sm font-medium focus-visible:outline-2"
                >
                  {!AUDIENCE_OPTIONS.some(opt => opt.value === editAudience) && !lists.some(l => `list:${l.id}` === editAudience) && (
                    <option value={editAudience}>{getAudienceLabel(editAudience, lists)} (not in current options)</option>
                  )}
                  {AUDIENCE_OPTIONS.map((opt) => (<option key={opt.value} value={opt.value}>{opt.label}</option>))}
                  {lists.length > 0 && (<optgroup label="Custom Lists">{lists.map((l) => (<option key={`list:${l.id}`} value={`list:${l.id}`}>{l.name}</option>))}</optgroup>)}
                </select>
                {!readOnly && selectedList && <ListEmailReach workspaceId={workspaceId} listId={selectedList.id} />}
                {listsError && (
                  <p className="text-[10px] font-bold text-brutal-red mt-1">
                    {listsError}{' '}
                    <button type="button" onClick={loadLists} className="underline">Retry</button>
                  </p>
                )}
                {clickListSelected && (
                  <p id="click-list-note" className="mt-2 border-l-4 border-brutal-yellow pl-3 text-sm">
                    Saved click list. Later clicks won’t add anyone. To include new clicks, review the original broadcast in Analytics and save a new list.
                  </p>
                )}
                {/* To send to an area, build the list in Contacts and pick it
                    above. See the note on AUDIENCE_OPTIONS for why the map that
                    used to appear here is gone. */}
                <p className="mt-1.5 text-xs font-medium text-brutal-muted">
                  Only contacts eligible for email can receive broadcasts. The actual count is checked during review.{' '}
                  Sending to a location?{' '}
                  <Link to="/dashboard/subscribers?view=geography" onClick={e => {
                    if (dirty || autosaving || openingReview) {
                      e.preventDefault()
                      toast.addToast('Save your draft before leaving to create a list.', 'warning')
                    }
                  }} className="text-brutal-green underline">
                    Filter contacts by radius
                  </Link>
                  {' '}and create a list. Lists are snapshots of matching contacts.
                </p>
              </div>
            </div>

            {/* TipTap Editor */}
            <div>
              <label className="block text-xs font-medium text-brutal-muted mb-1">Email Content</label>
              <Suspense fallback={<div className="border border-neutral-200 bg-white p-8 text-xs font-medium text-brutal-muted" role="status">Loading editor…</div>}>
                <EmailEditor
                  content={editContent}
                  onChange={setEditContent}
                  onSave={() => saveDraft()}
                  saving={autosaving}
                  readOnly={readOnly || autosaving || openingReview || !!sendFlowCampaign}
                />
              </Suspense>
            </div>

            {/* Bottom actions */}
            <div className="flex flex-wrap gap-3 items-center justify-between pt-2 border-t border-neutral-200">
              <div className="flex items-center gap-3">
                <span
                  role="status"
                  className={`text-xs font-medium ${autosaving ? 'text-brutal-yellow-text' : autosaveFailed ? 'text-brutal-red' : dirty ? 'text-neutral-600' : 'text-brutal-green'}`}
                >
                  {readOnly ? 'Read-only' : autosaving ? 'Saving…' : autosaveFailed ? 'Not saved - retry' : dirty ? 'Unsaved changes' : 'Saved'}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {editingId !== 'new' && (
                  <>
                    {editCampaign?.status === 'sent' && (
                      <button
                        onClick={async () => {
                          try {
                            const { data } = await campaignsAPI.publish(workspaceId, editingId)
                            if (data.public) {
                              const url = `https://newsletter.brod3000.com/newsletter/${data.slug}`
                              await navigator.clipboard.writeText(url)
                              toast.addToast(`Published! Link copied to clipboard.`, 'success')
                            } else {
                              toast.addToast('Removed from public archive.', 'info')
                            }
                          } catch (err) {
                            const apiErr = err?.response?.data?.error
                            toast.addToast(apiErr || 'Failed to update archive', 'error')
                          }
                        }}
                        disabled={autosaving}
                        className="px-4 py-2 border border-neutral-200 bg-white text-brutal-fg font-bold text-[10px] uppercase tracking-wider hover:bg-brutal-surface transition disabled:opacity-50"
                      >
                        <span className="inline-flex gap-1 items-center"><FileText size={14} aria-hidden="true"/>{editCampaign?.public_archive ? 'Unpublish' : 'Publish to web'}</span>
                      </button>
                    )}
                  </>
                )}
                {!readOnly && <Btn
                  variant="primary"
                  size="md"
                  onClick={() => sendNow(editingId)}
                  disabled={autosaving || openingReview || !!sendFlowCampaign}
                >
                  {/*
                    "Send Now" was a lie about what the button does even before
                    this change, and more so now: it opens the review flow. Both
                    labels name a process rather than promising an immediate
                    send, which is the point of the flow existing.
                  */}
                  {openingReview ? 'Preparing review…' : 'Review & send'}
                </Btn>}
              </div>
            </div>
          </fieldset>
        </div>
      )}

      {loading ? (<LoadingState label="Loading campaign workspace" />) : error ? (
        <EmptyState title="Couldn't load your newsletters" description={error} action={{ label: 'Try Again', onClick: loadCampaigns }} />
      ) : campaigns.length === 0 ? (
        <EmptyState title="Nothing sent yet" description="Your first newsletter is waiting to be written." action={{ label: '+ Write Your First Newsletter', onClick: startNewCampaign }} />
      ) : viewMode === 'cards' ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {campaigns.map((c) => {
            const status = c.status || 'draft'; const isBusy = busyId === c.id; const isConfirmingDelete = confirmDeleteId === c.id
            return (
              <div key={c.id} className="border border-neutral-200 bg-white p-5 flex flex-col justify-between space-y-4 hover:border-neutral-400 transition-colors">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className={`text-[10px] font-bold px-2 py-0.5 uppercase tracking-wider ${STATUS_STYLES[status] || STATUS_STYLES.draft}`}>{STATUS_LABELS[status] || status}</span>
                    <span className="text-xs font-mono font-bold text-brutal-muted">{c.updated_at ? new Date(c.updated_at).toLocaleDateString() : 'None'}</span>
                  </div>
                  <h3 className="text-lg font-semibold tracking-tight text-brutal-fg truncate" title={c.title || c.name}>{c.title || c.name}</h3>
                  <p className="text-xs font-bold text-brutal-fg/70 line-clamp-2" title={c.subject}>{c.subject}</p>
                  {status === 'sending' && <DeliveryReview key={`${workspaceId}:${c.id}:${c.delivery_attempt_id || c.last_sent_at}`} workspaceId={workspaceId} campaignId={c.id} role={role} />}
                </div>
                <div className="border-t border-neutral-200 pt-3 space-y-2">
                  <div className="flex justify-between text-xs font-medium"><span className="text-brutal-muted">Audience:</span><span className="text-brutal-fg">{getAudienceLabel(c.audience, lists)}</span></div>
                  <div className="flex justify-between text-xs font-medium"><span className="text-brutal-muted">Sent:</span><span className="font-mono text-brutal-fg">{(c.sent_count ?? 0).toLocaleString()}</span></div>
                </div>
                {status === 'draft' && (
                  <div className="border-t border-neutral-200 pt-3 flex items-center justify-between gap-2">
                    {isConfirmingDelete ? (
                      <div className="flex items-center gap-2 w-full">
                        <span className="text-[10px] font-bold uppercase text-brutal-red">Confirm?</span>
                        <button onClick={() => deleteCampaign(c.id)} disabled={isBusy} className="px-2 py-1 bg-brutal-red text-white border border-neutral-200 text-xs font-medium hover:opacity-90">Delete</button>
                        <button onClick={() => setConfirmDeleteId(null)} className="px-2 py-1 bg-white border border-neutral-200 text-xs font-medium">Cancel</button>
                      </div>
                    ) : (
                      <>
                        <button onClick={() => openEditor(c)} className="flex-1 py-1.5 border border-neutral-200 bg-white text-brutal-fg font-medium text-xs hover:bg-brutal-yellow transition">Edit</button>
                        <button onClick={() => { setTestEmailId(c.id); setTestEmail(email || '') }} className="px-2 py-1.5 border border-neutral-200 bg-white text-brutal-fg font-medium text-xs hover:bg-brutal-green hover:text-white transition" title="Send test" aria-label="Send test email">Test</button>
                        <button onClick={() => sendNow(c.id)} disabled={isBusy} className="flex-1 py-1.5 border border-neutral-200 bg-brutal-yellow text-brutal-fg font-medium text-xs hover:opacity-80 disabled:opacity-50">{isBusy ? 'Working…' : 'Review & send'}</button>
                        <button onClick={() => setConfirmDeleteId(c.id)} disabled={isBusy} className="px-3 py-1.5 border border-neutral-200 bg-white text-brutal-fg font-medium text-xs hover:bg-brutal-red hover:text-white transition">Delete</button>
                      </>
                    )}
                  </div>
                )}
                {status === 'scheduled' && <div className="border-t border-neutral-200 pt-3 flex flex-wrap gap-2 items-center"><CalendarDays size={15} aria-hidden="true"/><span className="text-xs text-neutral-600">{c.scheduled_for ? new Date(c.scheduled_for).toLocaleString() : 'Schedule time unavailable'}</span><Btn variant="secondary" size="sm" disabled={isBusy || !!editingId} onClick={()=>requestUnschedule(c)}>Return to draft</Btn></div>}
                {status === 'sent' && (
                  <div className="border-t border-neutral-200 pt-3 flex items-center gap-2">
                    <button onClick={() => openEditor(c)} className="flex-1 py-1.5 border border-neutral-200 bg-white text-brutal-fg font-medium text-xs hover:bg-brutal-yellow transition">
                      View
                    </button>
                    {c.public_archive && c.public_slug && (
                      <a
                        href={`https://newsletter.brod3000.com/newsletter/${c.public_slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 py-1.5 border border-neutral-200 bg-brutal-green text-white font-medium text-xs hover:opacity-80 transition text-center"
                      >
                        Public
                      </a>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      ) : viewMode === 'table' ? (
        // Was a bare `else`, so the table rendered for calendar mode too and the
        // calendar below was appended underneath it - which is why picking
        // Calendar appeared to show the table "as well as" the calendar. The
        // three views are alternatives, not layers.
        <div className="border border-neutral-200 overflow-x-auto bg-white">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b border-neutral-200 bg-brutal-surface">
                <th className="text-left p-3 text-xs font-medium text-neutral-600">Broadcast</th>
                <th className="text-left p-3 text-xs font-medium text-neutral-600 hidden sm:table-cell">Audience</th>
                <th className="text-left p-3 text-xs font-medium text-neutral-600">Status</th>
                <th className="text-right p-3 text-xs font-medium text-neutral-600 hidden md:table-cell">Sent</th>
                <th className="text-left p-3 text-xs font-medium text-neutral-600 hidden md:table-cell">Modified</th>
                <th className="text-right p-3"></th>
              </tr>
            </thead>
            <tbody>
              {campaigns.map((c) => {
                const status = c.status || 'draft'; const isBusy = busyId === c.id; const isConfirmingDelete = confirmDeleteId === c.id
                return (
                  <tr key={c.id} className="border-t border-neutral-200 hover:bg-brutal-yellow/10 transition">
                    <td className="p-3">
                      {inlineEditId === c.id ? (
                        <input
                          type="text"
                          value={inlineEditVal}
                          onChange={e => setInlineEditVal(e.target.value)}
                          onBlur={async () => {
                            try {
                              if (inlineEditVal.trim() && inlineEditVal !== (c.title || c.name)) {
                                await campaignsAPI.update(workspaceId, c.id, { title: inlineEditVal.trim() })
                                toast.addToast('Campaign renamed', 'success')
                              }
                            } catch (err) {
                              // Without this the throw skipped both lines below, so the
                              // field stayed open showing a name that was never saved.
                              toast.addToast(err?.response?.data?.error || 'Could not rename campaign', 'error')
                            } finally {
                              setInlineEditId(null)
                              loadCampaigns()
                            }
                          }}
                          onKeyDown={e => { if (e.key === 'Enter') e.target.blur(); if (e.key === 'Escape') setInlineEditId(null) }}
                          className="px-2 py-1 border border-neutral-200 text-sm focus-visible:outline-2 bg-brutal-yellow/20"
                          autoFocus
                        />
                      ) : (
                        <div
                          className="font-bold text-brutal-fg cursor-pointer hover:text-brutal-green transition"
                          onClick={(e) => { if (status !== 'draft') return; e.stopPropagation(); setInlineEditId(c.id); setInlineEditVal(c.title || c.name || '') }}
                          title={status === 'draft' ? "Click to rename draft" : undefined}
                        >
                          {c.title || c.name}
                        </div>
                      )}
                      <div className="text-xs font-bold text-brutal-muted mt-0.5">{c.subject}</div>
                      {status === 'sending' && <DeliveryReview key={`${workspaceId}:${c.id}:${c.delivery_attempt_id || c.last_sent_at}`} workspaceId={workspaceId} campaignId={c.id} role={role} />}
                    </td>
                    <td className="p-3 text-xs font-bold text-brutal-fg/80 uppercase tracking-wider hidden sm:table-cell">{getAudienceLabel(c.audience, lists)}</td>
                    <td className="p-3">
                      <span className={`text-[10px] font-bold px-2 py-0.5 uppercase tracking-wider ${sendingIds[c.id] ? 'bg-brutal-yellow text-brutal-fg border border-neutral-200 animate-pulse' : STATUS_STYLES[status] || STATUS_STYLES.draft}`}>
                        {sendingIds[c.id] ? 'Sending...' : STATUS_LABELS[status] || status}
                      </span>
                    </td>
                    <td className="p-3 text-right font-mono font-bold hidden md:table-cell">{(c.sent_count ?? 0).toLocaleString()}</td>
                    <td className="p-3 text-brutal-muted font-mono text-xs hidden md:table-cell">{c.updated_at ? new Date(c.updated_at).toLocaleDateString() : 'None'}</td>
                    <td className="p-3 text-right whitespace-nowrap">
                      {status === 'draft' ? (
                        <div className="flex items-center justify-end gap-2">
                          {isConfirmingDelete ? (
                            <><button onClick={() => deleteCampaign(c.id)} disabled={isBusy} className="px-2 py-1 bg-brutal-red text-white border border-neutral-200 text-xs font-medium hover:opacity-90">Delete</button><button onClick={() => setConfirmDeleteId(null)} className="px-2 py-1 bg-white border border-neutral-200 text-xs font-medium">Cancel</button></>
                          ) : (
                            <><button onClick={() => openEditor(c)} className="px-3 py-1 border border-neutral-200 bg-white text-brutal-fg font-medium text-xs hover:bg-brutal-yellow transition">Edit</button><button onClick={() => sendNow(c.id)} disabled={isBusy} className="px-3 py-1 border border-neutral-200 bg-brutal-yellow text-brutal-fg font-medium text-xs hover:border-neutral-400 transition disabled:opacity-50">{isBusy ? 'Sending...' : 'Review & send'}</button><button onClick={() => setConfirmDeleteId(c.id)} disabled={isBusy} className="px-2 py-1 border-2 border-transparent text-xs font-bold text-brutal-fg/50 uppercase tracking-wider hover:text-brutal-red hover:border-brutal-fg transition">Delete</button></>
                          )}
                        </div>
                      ) : (
                        <div className="flex items-center justify-end gap-2">
                          {status === 'scheduled' ? <Btn variant="secondary" size="sm" disabled={isBusy || !!editingId} onClick={()=>requestUnschedule(c)}>Return to draft</Btn> : status === 'sent' ? (
                            <>
                              <button onClick={() => openEditor(c)} className="px-3 py-1 border border-neutral-200 bg-white text-brutal-fg font-medium text-xs hover:bg-brutal-yellow transition">View</button>
                              {c.public_archive && c.public_slug && (
                                <a href={`https://newsletter.brod3000.com/newsletter/${c.public_slug}`} target="_blank" rel="noopener noreferrer" className="px-3 py-1 border border-neutral-200 bg-brutal-green text-white font-medium text-xs hover:opacity-80 transition">Public</a>
                              )}
                            </>
                          ) : (
                            <span className="text-xs text-brutal-muted font-bold uppercase tracking-wider">--</span>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      ) : null}

      {/* ======== Calendar View ======== */}
      {viewMode === 'calendar' && (
        (() => {
          const months = ['January','February','March','April','May','June','July','August','September','October','November','December']
          const daysInMonth = new Date(calendarYear, calendarMonth + 1, 0).getDate()
          const firstDay = new Date(calendarYear, calendarMonth, 1).getDay()
          const today = new Date()
          const calendarDays = []
          for (let i = 0; i < firstDay; i++) calendarDays.push(null)
          for (let d = 1; d <= daysInMonth; d++) calendarDays.push(d)
          const getDayCampaigns = (day) => {
            if (!day) return []
            const dateStr = `${calendarYear}-${String(calendarMonth+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`
            return campaigns.filter(c => {
              const d = c.scheduled_for || c.last_sent_at || c.created_at
              return d && d.startsWith(dateStr)
            })
          }

          return (
            <div className="border border-neutral-200 bg-white">
              <div className="border-b border-neutral-200 bg-white px-5 py-3 flex items-center justify-between flex-wrap gap-3">
                <div className="flex items-center gap-3">
                  <button onClick={() => { if (calendarMonth===0) { setCalendarMonth(11); setCalendarYear(y=>y-1) } else setCalendarMonth(m=>m-1) }} aria-label="Previous month" className="px-3 py-2 border border-neutral-200 bg-white text-xs font-bold hover:bg-brutal-surface"><ChevronLeft size={16}/></button>
                  <span className="font-heading text-xl uppercase">{months[calendarMonth]} {calendarYear}</span>
                  <button onClick={() => { if (calendarMonth===11) { setCalendarMonth(0); setCalendarYear(y=>y+1) } else setCalendarMonth(m=>m+1) }} aria-label="Next month" className="px-3 py-2 border border-neutral-200 bg-white text-xs font-bold hover:bg-brutal-surface"><ChevronRight size={16}/></button>
                </div>
                <button onClick={() => { setCalendarMonth(today.getMonth()); setCalendarYear(today.getFullYear()) }} className="px-3 py-1 border border-neutral-200 bg-white text-[10px] font-bold uppercase">Today</button>
              </div>
              <div className="grid grid-cols-7 border-b border-neutral-200">
                {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d => (
                  <div key={d} className="p-2 text-center text-xs font-medium bg-brutal-surface border-r border-brutal-fg/20 last:border-r-0">{d}</div>
                ))}
              </div>
              <div className="grid grid-cols-7">
                {calendarDays.map((day, i) => {
                  const dayCamps = getDayCampaigns(day)
                  const isToday = day === today.getDate() && calendarMonth === today.getMonth() && calendarYear === today.getFullYear()
                  return (
                    <div key={i} className={`min-h-[60px] sm:min-h-[80px] p-1.5 border-r border-b border-brutal-fg/20 ${day ? 'hover:bg-brutal-yellow/5' : 'bg-brutal-bg/50'} ${isToday ? 'ring-2 ring-brutal-green' : ''}`}>
                      {day && <p className={`text-xs font-bold mb-0.5 ${isToday ? 'text-brutal-green' : ''}`}>{day}</p>}
                      {dayCamps.slice(0, 2).map(c => (
                        <div key={c.id} className={`text-[8px] font-bold uppercase px-1 py-0.5 mb-0.5 truncate ${c.status === 'sent' || c.status === 'completed' ? 'bg-brutal-green/20 text-brutal-green' : c.status === 'sending' ? 'bg-brutal-yellow/30 text-brutal-fg animate-pulse' : c.status === 'scheduled' ? 'bg-brutal-yellow/30 text-brutal-fg' : 'bg-brutal-surface text-brutal-muted'}`}>
                          {c.title || c.name || 'Draft'}
                        </div>
                      ))}
                      {dayCamps.length > 2 && <div className="text-[7px] text-brutal-muted font-bold">+{dayCamps.length-2} more</div>}
                    </div>
                  )
                })}
              </div>
            </div>
          )
        })()
      )}

      {/* Test email modal */}
      {testEmailId && (
        <div className="border border-neutral-200 bg-brutal-yellow p-5 space-y-3 animate-fade-up">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium">Send test email</span>
            <button onClick={() => { setTestEmailId(null); setTestEmail('') }} className="px-2 py-0.5 border border-neutral-200 bg-white text-brutal-fg font-bold text-xs hover:opacity-80">×</button>
          </div>
          <div className="flex gap-3">
            <input
              type="email"
              value={testEmail}
              onChange={(e) => setTestEmail(e.target.value)}
              placeholder="test@example.com"
              className="flex-1 px-4 py-2.5 bg-white border border-neutral-200 text-sm focus-visible:outline-2 placeholder:text-brutal-muted"
              onKeyDown={(e) => e.key === 'Enter' && handleSendTest()}
            />
            <button
              onClick={handleSendTest}
              disabled={testSending || !testEmail.trim()}
              className="px-5 py-2.5 border border-neutral-200 bg-brutal-green text-white font-medium text-xs hover:opacity-80 disabled:opacity-50"
            >
              {testSending ? 'Sending...' : 'Send Test'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

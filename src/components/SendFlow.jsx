import { useEffect, useRef, useState } from 'react'
import { campaignsAPI } from '../lib/api'
import { useToast } from './Toast'
import Btn from './ui/Button'
import { Eye, Send, Users, CheckCircle, AlertTriangle, Loader2 } from 'lucide-react'
import { canAdvance, contentFingerprint, describeFilters, validRecipientCount, isFutureSchedule, audienceReviewKey } from '../lib/send-flow-rules'

/**
 * The four steps between finishing a draft and mailing an audience.
 *
 * Previously there was one button. Pressing it opened a confirm dialog and the
 * next click sent to everybody, and the dialog itself was misleading: it read
 * `campaign.sent_count` as the recipient count, which is how many were *already*
 * sent, so on an unsent draft it was 0, fell through `||`, and the text said
 * "will be sent to all confirmed subscribers" with no number. Beneath it sat a
 * cost estimate computed from an invented 100 recipients and attributed to AWS
 * SES regardless of the workspace's actual provider.
 *
 * So the single most dangerous action in the product was guarded by a dialog in
 * which all three figures were fabricated. This replaces it.
 *
 * The test send is required, not encouraged. Sending is irreversible and the
 * common failure is not "wrong audience" but "broken rendering", which no
 * amount of confirming catches and one real email does. Editing the subject or
 * body after testing invalidates it, because a test of different content proves
 * nothing about what would go out.
 */

const STEPS = [
  { key: 'preview', label: 'Preview', icon: Eye },
  { key: 'test', label: 'Test', icon: Send },
  { key: 'confirm', label: 'Recipients', icon: Users },
  { key: 'send', label: 'Send', icon: CheckCircle },
]

/**
 * Mounted per send rather than kept alive and reset, so every field starts from
 * its initial value by construction. That includes `testedFingerprint`: closing
 * and reopening the flow requires a fresh test, which is the safe direction to
 * fail and avoids resetting five pieces of state in an effect.
 */
function matchesDraftList(audience, estimate) {
  const listId = estimate?.filters?.list_id
  if (typeof audience === 'string' && audience.startsWith('list:')) {
    return !!audience.slice(5).trim() && estimate?.audience === audience && listId === audience.slice(5)
  }
  return listId == null && !String(estimate?.audience).startsWith('list:')
}

function membershipNote(list, scheduled) {
  if (list?.click_derived === true) {
    const timing = scheduled ? 'Veloce checks list membership when processing starts. ' : ''
    return timing + 'This saved click list can shrink. Later clicks won’t add anyone. Changing an email address or withdrawing tracking or email permission removes a contact from this list.'
  }
  if (scheduled && list?.click_derived === false) {
    return 'Veloce checks list membership when processing starts. Eligible contacts added before then can receive this email. Contacts removed before then won’t.'
  }
  if (scheduled) return 'Veloce checks list membership and email eligibility when processing starts.'
  return 'Eligibility can change afterward, especially for scheduled broadcasts.'
}

export default function SendFlow({ campaign, lists = [], workspaceId, ownEmail, onClose, onSent }) {
  const toast = useToast()
  const [step, setStep] = useState('preview')
  const [testEmail, setTestEmail] = useState(ownEmail || '')
  const [testing, setTesting] = useState(false)
  const [testedFingerprint, setTestedFingerprint] = useState(null)
  const [reviewReceipt, setReviewReceipt] = useState(null)
  const [reviewRevision, setReviewRevision] = useState(campaign?.updated_at ?? null)
  const [estimate, setEstimate] = useState(null)
  const [estimateLoading, setEstimateLoading] = useState(false)
  const [estimateError, setEstimateError] = useState(null)
  const [sending, setSending] = useState(false)
  const [testError, setTestError] = useState(null)
  const [reviewNotice, setReviewNotice] = useState(null)
  const [acknowledged, setAcknowledged] = useState(false)
  const [testedAddress, setTestedAddress] = useState(null)
  // 'now' | 'later'. Defaults to 'now' because that is what pressing Send used
  // to do, or rather what it was labelled as doing.
  const [when, setWhen] = useState('now')
  const [sendAt, setSendAt] = useState('')
  const [nowTs, setNowTs] = useState(null)
  const dialogRef = useRef(null)
  const sendLock = useRef(false)
  const testLock = useRef(false)
  const [estimateRetry, setEstimateRetry] = useState(0)

  const fingerprint = contentFingerprint(campaign)
  // A test only counts for the content it was sent for.
  const testValid = !!reviewReceipt && testedFingerprint !== null && testedFingerprint === fingerprint
  const testStale = testedFingerprint !== null && testedFingerprint !== fingerprint

  // The picker refuses past times in the browser, and the API refuses them
  // again on arrival - `min` on an input is a hint, not a guarantee.
  //
  // Read from state rather than calling Date.now() during render: "now" is not
  // a pure value, and a dialog left open long enough for the chosen time to
  // pass should notice, which a value captured once at mount would not.
  const minLocal = nowTs === null ? undefined : toLocalInputValue(new Date(nowTs + 60_000))
  const scheduleValid =
    when === 'now' || (Boolean(sendAt) && nowTs !== null && new Date(sendAt).getTime() > nowTs)

  useEffect(() => {
    const previous = document.activeElement
    dialogRef.current?.focus()
    return () => previous?.focus?.()
  }, [])

  // Ticks so a time that was valid when picked stops being valid once it passes.
  // Deferred, following Analytics.jsx, so the effect body itself never calls
  // setState synchronously.
  useEffect(() => {
    queueMicrotask(() => setNowTs(Date.now()))
    const id = setInterval(() => setNowTs(Date.now()), 30_000)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && !sending && !testing) { e.preventDefault(); onClose(); return }
      if (e.key !== 'Tab' || !dialogRef.current) return
      const nodes = [...dialogRef.current.querySelectorAll('button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href]')]
      if (!nodes.length) { e.preventDefault(); return }
      const first = nodes[0], last = nodes[nodes.length - 1]
      if (e.shiftKey && (document.activeElement === first || document.activeElement === dialogRef.current)) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [sending, testing, onClose])

  useEffect(() => {
    if (step !== 'confirm' || !campaign?.id) return
    let cancelled = false

    async function loadEstimate() {
      setEstimate(null)
      setEstimateLoading(true)
      setEstimateError(null)
      try {
        const { data } = await campaignsAPI.audienceEstimate(workspaceId, campaign.id)
        const result = data?.count !== undefined ? data : data?.data
        if (!Number.isSafeInteger(result?.count) || result.count < 0) throw new Error('Invalid recipient count')
        if (!matchesDraftList(campaign.audience, result)) {
          if (!cancelled) setEstimateError('The recipient list doesn’t match this draft. Close review and reopen the saved broadcast.')
          return
        }
        if (!cancelled) setEstimate(result)
      } catch (err) {
        // No fallback number. Showing a guess here is what the old dialog did.
        const msg = err?.response?.data?.error
        if (!cancelled) setEstimateError(typeof msg === 'object' ? msg?.message : msg || 'Could not calculate recipients')
      } finally {
        if (!cancelled) setEstimateLoading(false)
      }
    }

    loadEstimate()
    return () => { cancelled = true }
  }, [step, campaign?.id, campaign?.audience, workspaceId, estimateRetry])

  async function handleTest() {
    const email = testEmail.trim()
    if (!email || testLock.current) return
    testLock.current = true
    setTestedFingerprint(null)
    setReviewReceipt(null)
    setTestError(null)
    setTestedAddress(null)
    setTesting(true)
    try {
      if (!reviewRevision) throw new Error('Saved revision unavailable. Reopen review.')
      const { data } = await campaignsAPI.sendTest(workspaceId, campaign.id, email, reviewRevision)
      const result = data?.data ?? data
      if (typeof result?.review_receipt !== 'string' || !result.review_receipt || typeof result.revision !== 'string' || !result.revision) {
        throw new Error('Server review verification is unavailable. No broadcast can be submitted.')
      }
      setReviewReceipt(result.review_receipt)
      setReviewRevision(result.revision)
      setTestedFingerprint(fingerprint)
      setTestedAddress(email)
      toast.addToast(`Test accepted for ${email}. Check your inbox.`, 'success')
    } catch (err) {
      const msg = err?.response?.data?.error
      const reason = (typeof msg === 'string' ? msg : msg?.message) || err?.message
      const message = typeof reason === 'string' ? reason : 'Failed to send test'
      setTestError(message)
      toast.addToast(message, 'error')
    } finally {
      testLock.current = false
      setTesting(false)
    }
  }

  async function handleSend() {
    if (sendLock.current || !acknowledged || !testValid || !validRecipientCount(recipientCount) || estimateError || estimateLoading) return
    if (when === 'later' && (!scheduleValid || !isFutureSchedule(sendAt))) return
    sendLock.current = true
    setSending(true)
    let rechecking = true
    try {
      const { data: freshData } = await campaignsAPI.audienceEstimate(workspaceId, campaign.id)
      const fresh = freshData?.count !== undefined ? freshData : freshData?.data
      if (!Number.isSafeInteger(fresh?.count) || fresh.count < 0) throw new Error('Could not verify recipients')
      if (!matchesDraftList(campaign.audience, fresh) || audienceReviewKey(fresh) !== audienceReviewKey(estimate)) {
        setReviewNotice('The recipient count or targeting changed. Review the updated audience before continuing.')
        setEstimate(null)
        setAcknowledged(false)
        setStep('confirm')
        setEstimateRetry(n => n + 1)
        sendLock.current = false
        setSending(false)
        return
      }
      rechecking = false
      if (when === 'later' && !isFutureSchedule(sendAt)) {
        throw new Error('The selected time has passed. Choose a new time.')
      }
      if (when === 'later') {
        // datetime-local yields wall-clock text with no zone ("2026-08-18T09:00").
        // new Date() reads that in the browser's timezone, which is the one the
        // person picking it is thinking in, and toISOString converts to the UTC
        // the API stores.
        await campaignsAPI.schedule(workspaceId, campaign.id, new Date(sendAt).toISOString(), reviewReceipt)
        toast.addToast(`Scheduled. Eligible for processing from ${formatWhen(sendAt)}.`, 'success')
      } else {
        const { data } = await campaignsAPI.send(workspaceId, campaign.id, reviewReceipt)
        const body = data?.data ?? data
        // A send too large for one invocation finishes in the background. Saying
        // "sent" here would be a claim the response does not support.
        if (body?.remaining > 0) {
          toast.addToast(
            `Sending. ${body.sentCount?.toLocaleString() ?? 0} reported sent so far, ${body.remaining.toLocaleString()} still going out.`,
            'success'
          )
        } else {
          toast.addToast(typeof body?.sentCount === 'number' ? `Reported sent: ${body.sentCount.toLocaleString()}.` : 'Send accepted. Check campaign status for delivery results.', 'info')
        }
      }
      onSent?.(campaign.id, { scheduled: when === 'later' })
    } catch (err) {
      const msg = err?.response?.data?.error
      toast.addToast(
        typeof msg === 'object' ? msg?.message : msg || err?.message || (when === 'later' ? 'Failed to schedule' : 'Failed to send'),
        'error'
      )
      if (rechecking) {
        setReviewNotice('The audience could not be rechecked. Confirm a fresh recipient count before sending.')
        setEstimate(null)
        setStep('confirm')
        setEstimateRetry(n => n + 1)
      }
      if (!rechecking && err?.response?.status === 409) {
        setReviewReceipt(null)
        setReviewNotice('The saved broadcast changed or your test review expired. Close and reopen review to test the current draft.')
      }
      setAcknowledged(false)
      sendLock.current = false
      setSending(false)
    }
  }

  const stepIndex = STEPS.findIndex((s) => s.key === step)
  const recipientCount = estimate?.count
  const listId = estimate?.filters?.list_id
  const reviewedList = listId ? lists.find(list => list.id === listId) : null

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-brutal-fg/40 p-2 sm:p-4">
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label="Review broadcast"
        className="w-full max-w-2xl max-h-[92dvh] flex flex-col overflow-hidden border border-neutral-200 bg-white shadow-lg focus-visible:outline-2"
      >
        {/* Progress */}
        <div className="border-b border-neutral-200 p-3 sm:p-4 flex items-center gap-2 shrink-0">
          {STEPS.map((s, i) => {
            const Icon = s.icon
            const done = i < stepIndex
            const current = i === stepIndex
            return (
              <div key={s.key} className="flex items-center gap-2 flex-1 last:flex-none">
                <div
                  aria-current={current ? 'step' : undefined}
                  className={`flex items-center gap-1.5 px-2 py-1 border border-neutral-200 text-[10px] font-bold uppercase tracking-wider ${
                    current ? 'bg-brutal-yellow' : done ? 'bg-brutal-green text-white' : 'bg-white text-brutal-muted'
                  }`}
                >
                  <Icon size={12} />
                  <span className="hidden sm:inline">{s.label}</span>
                  <span className="sr-only sm:hidden">{s.label}</span>
                </div>
                {i < STEPS.length - 1 && <div className="flex-1 h-0.5 bg-brutal-fg/20" />}
              </div>
            )
          })}
        </div>

        <div className="p-3 sm:p-5 overflow-y-auto min-h-0">
          <p className="text-xs text-neutral-600 font-medium mb-3">Step {stepIndex+1} of {STEPS.length} · {STEPS[stepIndex].label}</p>
          {step === 'preview' && (
            <div className="space-y-4">
              <h3 className="text-xl font-semibold tracking-tight">Preview</h3>
              <div className="border border-neutral-200 bg-brutal-bg p-3 space-y-1">
                <p className="text-[10px] font-bold uppercase tracking-wider text-brutal-muted">Subject</p>
                <p className="text-sm font-bold">{campaign?.subject || <span className="text-brutal-red">No subject set</span>}</p>
              </div>
              {/*
                srcDoc, not src: the preview must render the exact HTML held in
                the draft. sandbox with no allow-scripts because this is
                customer-authored content being rendered inside the dashboard.
              */}
              <iframe
                title="Newsletter preview"
                srcDoc={campaign?.editor_html || '<p style="font-family:sans-serif;padding:2rem;color:#888">This newsletter is empty.</p>'}
                sandbox=""
                className="w-full h-[260px] sm:h-[360px] border border-neutral-200 bg-white"
              />
              <p className="text-[10px] text-brutal-muted font-bold uppercase tracking-wider">
                This previews the saved draft HTML. Images and fonts may render differently in each email client.
              </p>
            </div>
          )}

          {step === 'test' && (
            <div className="space-y-4">
              <h3 className="text-xl font-semibold tracking-tight">Send yourself a test</h3>
              <p className="text-xs text-brutal-fg/70">
                Required before sending. A preview cannot show you how a real inbox will render this,
                and sending to your audience cannot be undone.
              </p>

              <div className="flex flex-wrap gap-2">
                <input
                  type="email"
                  value={testEmail}
                  disabled={testing}
                  onChange={(e) => {
                    setTestEmail(e.target.value)
                    setTestError(null)
                    setReviewReceipt(null)
                    setTestedFingerprint(null)
                    setTestedAddress(null)
                  }}
                  placeholder="you@example.com"
                  aria-label="Test recipient email"
                  className="flex-1 min-w-[140px] px-3 py-3 bg-brutal-bg border border-neutral-200 text-sm focus-visible:outline-2 focus:bg-brutal-yellow/10"
                />
                <Btn variant="secondary" size="md" onClick={handleTest} disabled={testing || !testEmail.trim()}>
                  {testing ? 'Sending...' : 'Send test'}
                </Btn>
              </div>

              {testError && <p role="alert" className="text-sm text-brutal-red">{testError}</p>}
              {testValid && (
                <div className="border-3 border-brutal-green bg-brutal-green/5 p-3 flex items-start gap-2">
                  <CheckCircle size={16} className="text-brutal-green shrink-0 mt-0.5" />
                  <p className="text-xs font-bold">Test accepted for {testedAddress}. Check your inbox and review the email before continuing.</p>
                </div>
              )}

              {testStale && (
                <div className="border-3 border-brutal-yellow-dark bg-brutal-yellow/10 p-3 flex items-start gap-2">
                  <AlertTriangle size={16} className="text-brutal-yellow-dark shrink-0 mt-0.5" />
                  <p className="text-xs font-bold">
                    The subject or body changed after your test. Send another so you are checking what will actually go out.
                  </p>
                </div>
              )}
            </div>
          )}

          {step === 'confirm' && (
            <div className="space-y-4">
              <h3 className="text-xl font-semibold tracking-tight">Confirm recipients</h3>
              {reviewNotice && <p role="status" className="border border-neutral-200 bg-brutal-yellow/15 p-3 text-sm">{reviewNotice}</p>}

              {estimateLoading && (
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brutal-muted">
                  <Loader2 size={14} className="animate-spin" /> Counting recipients
                </div>
              )}

              {estimateError && (
                <div className="border-3 border-brutal-red bg-brutal-red/5 p-4">
                  <p className="text-xs font-bold text-brutal-red">{estimateError}</p>
                  <p className="text-[10px] text-brutal-muted mt-1">
                    Sending is blocked until the recipient count can be confirmed.
                  </p>
                  <button type="button" onClick={() => setEstimateRetry(n => n + 1)} className="mt-2 text-xs underline">Retry count</button>
                </div>
              )}

              {!estimateLoading && !estimateError && estimate && (
                <>
                  <div className="border border-neutral-200 bg-brutal-bg p-6 text-center">
                    <p className="text-5xl font-heading tracking-tight">{recipientCount?.toLocaleString()}</p>
                    <p className="text-xs font-bold uppercase tracking-wider text-brutal-muted mt-1">
                      {recipientCount === 1 ? 'eligible recipient at time of review' : 'eligible recipients at time of review'}
                    </p>
                  </div>

                  <div className="border border-neutral-200 p-3 space-y-1">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-brutal-muted">Matching</p>
                    <p className="text-xs font-bold">{describeFilters(estimate, lists)}</p>
                    {reviewedList?.click_derived === true && <p className="text-sm">{membershipNote(reviewedList, false)}</p>}
                  </div>

                  {recipientCount === 0 && (
                    <div className="border-3 border-brutal-yellow-dark bg-brutal-yellow/10 p-3">
                      <p className="text-xs font-bold">
                        Nobody matches these filters, so this send would reach no one.
                      </p>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {step === 'send' && (
            <div className="space-y-4">
              <h3 className="text-xl font-semibold tracking-tight">Ready to send</h3>
              {reviewNotice && <p role="alert" className="border border-neutral-200 bg-brutal-yellow/15 p-3 text-sm">{reviewNotice}</p>}
              <div className="border border-neutral-200 bg-brutal-bg p-4 space-y-2">
                <Row label="Subject" value={campaign?.subject} />
                <Row label="Recipients" value={recipientCount?.toLocaleString()} />
                <Row label="Test sent to" value={testValid ? testedAddress : 'Not tested'} />
                <Row label="Audience" value={describeFilters(estimate, lists)} />
              </div>

              <fieldset disabled={sending} className="space-y-2">
                <legend className="text-[10px] font-bold uppercase tracking-wider text-brutal-muted mb-2">
                  When
                </legend>
                <div className="grid sm:grid-cols-2 gap-2">
                  <WhenOption
                    checked={when === 'now'}
                    onChange={() => { setWhen('now'); setAcknowledged(false) }}
                    label="Send now"
                    hint="Submit for processing now"
                  />
                  <WhenOption
                    checked={when === 'later'}
                    onChange={() => { setWhen('later'); setAcknowledged(false) }}
                    label="Schedule"
                    hint="Pick the earliest start time"
                  />
                </div>

                {when === 'later' && (
                  <div className="space-y-1 pt-1">
                    <label
                      htmlFor="send-at"
                      className="block text-[10px] font-bold uppercase tracking-wider text-brutal-muted"
                    >
                      Start no earlier than ({timeZoneLabel()})
                    </label>
                    <input
                      id="send-at"
                      type="datetime-local"
                      value={sendAt}
                      min={minLocal}
                      onChange={(e) => { setSendAt(e.target.value); setAcknowledged(false) }}
                      className="w-full px-4 py-2.5 bg-brutal-bg border border-neutral-200 text-sm focus-visible:outline-2 focus:bg-brutal-yellow/10"
                    />
                    {sendAt && !scheduleValid && (
                      <p className="text-[10px] font-bold uppercase tracking-wider text-brutal-red">
                        That time has already passed
                      </p>
                    )}
                  </div>
                )}
              </fieldset>

              <div className="border border-neutral-200 bg-brutal-yellow/15 p-3">
                <p className="text-xs font-bold">
                  {when === 'later'
                    ? scheduleValid
                      ? `Eligible for processing from ${formatWhen(sendAt)}. The scheduler normally checks for due broadcasts every five minutes; processing and delivery can be delayed. You can unschedule before processing begins.`
                      : 'Pick a time in the future.'
                    : 'This cannot be undone. Once sending starts, the emails are on their way.'}
                </p>
              </div>
              <p className="text-xs text-neutral-600">The server verifies the tested draft revision before accepting this action. Test verification expires after two hours. Recipients will be rechecked before this action. {membershipNote(reviewedList, when === 'later' && Boolean(listId))} Delivery is not guaranteed.</p>
              <label className="flex items-start gap-2 text-sm font-medium">
                <input type="checkbox" checked={acknowledged} disabled={sending} onChange={e => setAcknowledged(e.target.checked)} className="mt-1 accent-brutal-green" />
                I reviewed the test email, audience and send timing.
              </label>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-neutral-200 bg-white p-3 sm:p-4 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={stepIndex === 0 ? onClose : () => { setAcknowledged(false); setStep(STEPS[stepIndex - 1].key) }}
            disabled={sending || testing}
            className="px-4 py-2 border border-neutral-200 bg-white font-bold text-[10px] uppercase tracking-wider hover:bg-brutal-surface transition disabled:opacity-50"
          >
            {stepIndex === 0 ? 'Cancel' : 'Back'}
          </button>

          {step !== 'send' ? (
            <Btn
              variant="primary"
              size="md"
              onClick={() => { setReviewNotice(null); setAcknowledged(false); setStep(STEPS[stepIndex + 1].key) }}
              disabled={testing || !canAdvance(step, { testValid, estimate, estimateLoading, estimateError })}
            >
              {advanceLabel(step, { testValid })}
            </Btn>
          ) : (
            <Btn
              variant="primary"
              size="md"
              onClick={handleSend}
              disabled={sending || !acknowledged || !testValid || !validRecipientCount(recipientCount) || !scheduleValid || estimateLoading || !!estimateError}
            >
              {sending
                ? 'Checking / submitting…'
                : when === 'later'
                  ? 'Schedule'
                  : `Send to ${recipientCount?.toLocaleString() ?? 0}`}
            </Btn>
          )}
        </div>
      </div>
    </div>
  )
}

function WhenOption({ checked, onChange, label, hint }) {
  return (
    <label
      className={`flex items-start gap-2 p-3 border border-neutral-200 cursor-pointer transition ${
        checked ? 'bg-brutal-yellow' : 'bg-white hover:bg-brutal-surface'
      }`}
    >
      <input
        type="radio"
        name="send-when"
        checked={checked}
        onChange={onChange}
        className="mt-0.5 accent-brutal-fg"
      />
      <span className="space-y-0.5">
        <span className="block text-xs font-bold uppercase tracking-wider">{label}</span>
        <span className="block text-[10px] text-brutal-muted">{hint}</span>
      </span>
    </label>
  )
}

/**
 * A Date as the "YYYY-MM-DDTHH:mm" that datetime-local expects, in local time.
 * toISOString() would be UTC and would shift the value the user sees by their
 * offset, so the arithmetic is done against the local getters instead.
 */
function toLocalInputValue(date) {
  const pad = (n) => String(n).padStart(2, '0')
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}`
  )
}

function formatWhen(localValue) {
  const d = new Date(localValue)
  if (Number.isNaN(d.getTime())) return 'None'
  return d.toLocaleString(undefined, {
    weekday: 'short', month: 'short', day: 'numeric', year: 'numeric',
    hour: 'numeric', minute: '2-digit', timeZoneName: 'short',
  })
}

function timeZoneLabel() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'local time'
  } catch {
    return 'local time'
  }
}

function Row({ label, value }) {
  return (
    <div className="flex justify-between gap-3 text-xs font-medium">
      <span className="text-brutal-muted">{label}</span>
      <span className="text-brutal-fg text-right min-w-0 break-words">{value || 'None'}</span>
    </div>
  )
}

function advanceLabel(step, { testValid }) {
  if (step === 'preview') return 'Looks right →'
  if (step === 'test') return testValid ? 'I checked it →' : 'Send a test first'
  return 'Continue →'
}

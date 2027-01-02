import { captureSpacing, spacingChoices } from '../../lib/capture-spacing'
import CaptureColors from '../../components/CaptureColors'
import SquarespaceInstall from '../../components/SquarespaceInstall'
import WordPressInstall from '../../components/WordPressInstall'
import { formSources } from '../../lib/form-sources'
import { downloadLink, mayExpire } from '../../lib/download-link'
import CaptureRetention from '../../components/CaptureRetention'
import { useEffect, useState, useRef } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAuthStore } from '../../stores/authStore'
import { widgetsAPI, listsAPI } from '../../lib/api'
import { EmptyState, LoadingState } from '../../components/ux'
import AssetPicker from '../../components/AssetPicker'
import { useToast } from '../../components/Toast'
import Btn from '../../components/ui/Button'
import ConfirmModal from '../../components/ConfirmModal'
import { SMS_ENABLED } from '../../lib/features'
import CapturePreview from '../../components/CapturePreview'
import FormEmailActivity from '../../components/FormEmailActivity'
import CaptureIntelligence from '../../components/CaptureIntelligence'
import { Download, Mail, Calendar, Ticket, MessageSquare, Phone, Check } from 'lucide-react'

const EMBED_BASE = 'https://newsletter.brod3000.com/w'

const DEFAULT_FORM = {
  name: '',
  slug: '',
  list_id: '',
  type: 'lead_magnet',
  size: 'medium',
  headline: 'Get the Free Download',
  description: 'Enter your email and we\'ll send you the download link.',
  download_url: '',
  asset_id: null,
  button_text: 'Send Me the Link',
  success_message: 'Your request was received. Check your inbox for the download link.',
  placeholder: 'you@example.com',
  fields: { email: { required: true } },
  styles: { primary_color: '#f5e642', bg_color: '#f5f5f0', text_color: '#0a0a0a', border_color: '#0a0a0a', button_text_color: '#0a0a0a' },
  collect_location: true,
  // Off by default: delivering a file someone asked for and signing them up for
  // future mail are different things, and the second is not implied by the first.
  subscribe_to_list: false,
  // Blank means "use the built-in wording" - see the note by the inputs.
  email_subject: '',
  email_heading: '',
  email_body: '',
  /*
   * `feedback_message` was here and has been removed.
   *
   * There is no such column on `widgets` and no backend reference to it, so the
   * whole-form PUT sent it and the route's allowlist dropped it. It also had no
   * input: it existed only in this initial state and in the edit loader, so
   * nothing ever set it to anything and nothing ever displayed it.
   *
   * Not replaced with a column, because a field with no UI and no reader is not a
   * feature that was broken - it is one that was never built. A Feedback widget
   * already has `description` and `placeholder`, both of which are rendered to the
   * visitor, if a prompt above the message box is wanted.
   */
}

const WIDGET_TYPES = [
  { value: 'lead_magnet', icon: Download, label: 'Free Download', goal: 'Give something away', desc: 'Offer music, artwork or a file by email.' },
  { value: 'newsletter', icon: Mail, label: 'Newsletter Signup', goal: 'Build a following', desc: 'Give people a way to subscribe.' },
  { value: 'event_rsvp', icon: Calendar, label: 'Event RSVP', goal: 'Bring people together', desc: 'Collect names and emails for an event.' },
  { value: 'coupon', icon: Ticket, label: 'Coupon Code', goal: 'Reward your audience', desc: 'Show an offer after signup.' },
  { value: 'feedback', icon: MessageSquare, label: 'Feedback Form', goal: 'Listen to your audience', desc: 'Collect an email and a short message.' },
]

/*
 * The SMS List type is withheld while SMS sending is off.
 *
 * A form that collects phone numbers, for a channel that cannot send, is a
 * promise to the visitor as well as to the operator - they hand over a number
 * expecting to be texted. It reappears with the rest of the SMS surface.
 *
 * It also still carries the unresolved question from before: `subscribers` has
 * a NOT NULL email keyed UNIQUE (workspace_id, email), so a phone-first contact
 * has nowhere to live regardless of whether sending works.
 */
if (SMS_ENABLED) {
  WIDGET_TYPES.push({ value: 'sms_list', icon: Phone, label: 'SMS List', goal: 'Stay in touch by text', desc: 'Collect a phone number alongside email.' })
}

/**
 * The fields each type implies, applied when the type is chosen.
 *
 * Choosing a type used to set `type` and nothing else, so every description
 * above was a promise the picker did not keep: Event RSVP said "name + email"
 * and enabled neither name field, and SMS said "phone numbers" and did not
 * enable the phone field. The only way to get the advertised form was to know
 * to configure it by hand underneath.
 *
 * Email is in every preset because it is not optional anywhere: `subscribers`
 * has a NOT NULL email with UNIQUE (workspace_id, email), so an address is what
 * identifies a contact, and the public submit endpoint rejects a submission
 * without one before doing anything else. That is why SMS collects a phone
 * number *as well as* an address rather than instead of one.
 */
const TYPE_FIELD_PRESETS = {
  lead_magnet: { email: { required: true } },
  newsletter: { email: { required: true } },
  event_rsvp: { email: { required: true }, first_name: { required: true }, last_name: { required: true } },
  coupon: { email: { required: true } },
  feedback: { email: { required: true } },
  sms_list: { email: { required: true }, phone: { required: true } },
}

/** Types that exchange something for the address, and so need download_url set. */
const TYPES_WITH_DOWNLOAD = ['lead_magnet', 'coupon']

/** Per-type wording for the one input that means different things. */
const DOWNLOAD_FIELD_COPY = {
  lead_magnet: {
    label: 'Link to your file',
    placeholder: 'https://example.com/my-guide.pdf',
    help: 'Emailed to visitors after they sign up',
  },
  coupon: {
    label: 'Coupon code',
    placeholder: 'SAVE20',
    help: 'Shown on screen once the form is submitted',
  },
}

export default function WidgetsPage() {
  const { workspaceId, email, role } = useAuthStore()
  const [params, setParams] = useSearchParams()
  const values = params.getAll('days')
  const reportDays = values.length === 1 && ['7', '14', '30', '90'].includes(values[0]) ? Number(values[0]) : 30
  function setReportDays(days) {
    const next = new URLSearchParams(params)
    next.set('days', String(days))
    setParams(next)
  }
  return <WorkspaceWidgets key={JSON.stringify([workspaceId, email, role])} workspaceId={workspaceId} role={role} reportDays={reportDays} setReportDays={setReportDays} />
}

const BUILDER_STAGES = ['Setup', 'Fields', 'Design', 'Review']

function BuilderProgress({ step }) {
  return <ol aria-label="Form builder progress" className="grid grid-cols-4 border-b border-neutral-200">
    {BUILDER_STAGES.map((name, i) => <li key={name} aria-current={step === i + 1 ? 'step' : undefined} className={`px-2 py-3 sm:p-4 text-xs sm:text-sm font-medium border-r last:border-r-0 border-neutral-200 ${step === i + 1 ? 'bg-brutal-yellow' : 'text-neutral-600'}`}><span className="block text-xs mb-1">Step {i + 1}</span>{name}</li>)}
  </ol>
}

function WorkspaceWidgets({ workspaceId, role, reportDays, setReportDays }) {
  const [setupParams] = useSearchParams()
  const canEdit = role === 'owner' || role === 'editor'
  const writeLock = useRef(false)
  const toast = useToast()
  const [widgets, setWidgets] = useState([])
  const [reportVersion, setReportVersion] = useState(0)
  const [report, setReport] = useState(null)
  const reportKey = `${reportDays}:${reportVersion}`
  const currentReport = report?.key === reportKey ? report : null
  const [lists, setLists] = useState([])
  const [loading, setLoading] = useState(true)
  // Without these, a failed load was indistinguishable from an empty workspace:
  // the page told the user their widgets did not exist and invited them to make
  // a duplicate, and a lists outage left Target List empty while validation
  // blocked on "Select a list" with nothing on screen explaining why.
  const [loadError, setLoadError] = useState(null)
  const [listsError, setListsError] = useState(null)
  const [listsLoading, setListsLoading] = useState(true)
  const guided = canEdit && setupParams.get('setup') === 'squarespace'
  const [creatingList, setCreatingList] = useState(false)
  const [listNotice, setListNotice] = useState('')
  const [previewWidth, setPreviewWidth] = useState('desktop')
  const [step, setStep] = useState(0) // 0=list, 1=setup, 2=permission, 3=design, 4=review
  const [editingId, setEditingId] = useState(null)
  const [removingId, setRemovingId] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [saving, setSaving] = useState(false)
  const [copiedId, setCopiedId] = useState(null)
  const [labelWebsite, setLabelWebsite] = useState(true)
  const embedUrl = id => `${EMBED_BASE}/${encodeURIComponent(id)}${labelWebsite ? '?source=website' : ''}`
  const [intelligenceId, setIntelligenceId] = useState(null)
  const [showEmbed, setShowEmbed] = useState(null) // widget id whose embed modal is open
  const [form, setForm] = useState({ ...DEFAULT_FORM })
  const [errors, setErrors] = useState({})
  const [isDirty, setIsDirty] = useState(false)
  const [confirmDiscard, setConfirmDiscard] = useState(null) // 'cancel' or 'back'

  useEffect(() => {
    if (workspaceId) {
      document.title = 'Capture Forms | Veloce'
      loadWidgets()
      loadLists()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspaceId])

  useEffect(() => {
    if (!workspaceId || step !== 0) return
    let cancelled = false
    widgetsAPI.analytics(workspaceId, reportDays).then(({ data }) => {
      if (cancelled) return
      // An older API returns all-time data even when days is specified.
      // Do not mislabel that response as a selected reporting window.
      if (data?.period?.days !== reportDays || !Array.isArray(data.widgets)) throw new Error('Reporting window unavailable')
      setReport({ key: reportKey, rows: data.widgets, error: false })
    }).catch(() => {
      if (!cancelled) setReport({ key: reportKey, rows: [], error: true })
    })
    return () => { cancelled = true }
  }, [workspaceId, step, reportDays, reportKey])

  async function loadWidgets() {
    setLoading(true)
    setLoadError(null)
    try {
      const { data } = await widgetsAPI.list(workspaceId)
      if (!Array.isArray(data?.widgets)) throw new Error('Incomplete capture forms response')
      setWidgets(data.widgets)
      setReportVersion(version => version + 1)
    } catch (err) {
      console.error('Failed to load widgets:', err)
      const apiError = err?.response?.data?.error
      setLoadError(typeof apiError === 'string' ? apiError : apiError?.message || 'Could not load capture forms. Try again.')
    } finally { setLoading(false) }
  }

  async function loadLists() {
    setListsLoading(true)
    setListsError(null)
    try {
      const { data } = await listsAPI.list(workspaceId)
      if (!Array.isArray(data?.lists)) throw new Error('Incomplete lists response')
      setLists(data.lists.filter(list => !list.click_derived))
    } catch (err) {
      console.error('Failed to load lists:', err)
      setListsError('Could not load your lists. Retry before saving.')
    } finally { setListsLoading(false) }
  }

  async function createWebsiteList() {
    if (!guided || lists.length || listsLoading || listsError || writeLock.current) return
    writeLock.current = true
    setCreatingList(true)
    setListNotice('')
    try {
      await listsAPI.create(workspaceId, { name: 'Website signups' })
    } catch {
      setListNotice('Could not confirm list creation. Check Lists before trying again.')
    } finally {
      await loadLists()
      writeLock.current = false
      setCreatingList(false)
    }
  }

  function resetForm() {
    setForm({ ...DEFAULT_FORM })
    setEditingId(null)
    setErrors({})
    setIsDirty(false)
    setStep(0)
  }

  function openNew() {
    if (!canEdit) return
    setForm(guided ? {
      ...DEFAULT_FORM, type: 'newsletter', headline: 'Get email updates',
      description: 'Sign up to receive our newsletter by email.', button_text: 'Join the list',
      success_message: 'Thanks for signing up!', placeholder: 'you@example.com',
    } : { ...DEFAULT_FORM })
    setEditingId(null)
    setErrors({})
    setIsDirty(false)
    setPreviewWidth('desktop')
    setStep(1)
  }

  function openEdit(w) {
    if (!canEdit) return
    setForm({
      name: w.name || '',
      slug: w.slug || '',
      list_id: w.list_id || '',
      type: w.type || 'lead_magnet',
      size: w.size || 'medium',
      headline: w.headline || 'Get the Free Download',
      description: w.description || '',
      download_url: w.download_url || '',
      asset_id: w.asset_id || null,
      button_text: w.button_text || 'Send Me the Link',
      success_message: w.success_message || 'Check your inbox!',
      placeholder: w.placeholder || 'you@example.com',
      fields: w.fields || { email: { required: true } },
      styles: w.styles || { primary_color: '#f5e642', bg_color: '#f5f5f0', text_color: '#0a0a0a', border_color: '#0a0a0a', button_text_color: '#0a0a0a' },
      collect_location: w.collect_location !== false,
      subscribe_to_list: w.subscribe_to_list === true,
      email_subject: w.email_subject || '',
      email_heading: w.email_heading || '',
      email_body: w.email_body || '',
    })
    setPreviewWidth('desktop')
    setEditingId(w.id)
    setErrors({})
    setIsDirty(false)
    setStep(1)
  }

  /**
   * Choosing a type applies that type's fields.
   *
   * It overwrites whatever is in "Fields to Collect" rather than merging,
   * because the type buttons describe a form ("name + email") and picking one
   * should produce that form. Anything extra is still a click away underneath,
   * and the picker sits above that section so the order reads as choose-then-
   * adjust.
   */
  function selectType(value) {
    setForm(prev => ({
      ...prev,
      type: value,
      fields: { ...(TYPE_FIELD_PRESETS[value] || { email: { required: true } }),
        ...(prev.fields?.device_location ? { device_location: prev.fields.device_location } : {}) },
      // The column is shared but the meaning is not - a file URL left over from
      // Lead Magnet is not a coupon code, and showing it under the new label
      // would present stale input as if it had been entered for this type.
      download_url: prev.type === value ? prev.download_url : '',
      // Only a lead magnet gives away a library file. A coupon stores a discount
      // code in download_url and prints it on screen, so carrying an asset over
      // to one would offer the subscriber a URL where a code should be - and the
      // API refuses that pairing anyway.
      asset_id: value === 'lead_magnet' ? prev.asset_id : null,
    }))
    setIsDirty(true)
    setErrors(prev => ({ ...prev, download_url: undefined }))
  }

  function validateStep(stepNum) {
    const errs = {}
    if (stepNum === 1) {
      if (!form.name.trim()) errs.name = 'Enter a form name.'
      else if (!editingId && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(form.slug)) errs.name = 'Enter a name that can generate a form identifier.'
      if (listsLoading || listsError) errs.list_id = 'Wait for your lists to load, or retry.'
      else if (!form.list_id || !lists.some(list => list.id === form.list_id)) errs.list_id = 'Select a list'
      // Either source counts. A lead magnet can give away a library file
      // instead of a link, and requiring the URL regardless would make the
      // uploaded file impossible to use.
      if (TYPES_WITH_DOWNLOAD.includes(form.type) && !form.download_url.trim() && !form.asset_id) {
        errs.download_url = form.type === 'lead_magnet' ? 'Upload a file or paste a link' : 'Required'
      } else if (form.type === 'lead_magnet' && !form.asset_id && !downloadLink(form.download_url)) {
        errs.download_url = 'Paste a full link starting with https:// or http://, without a username or password.'
      }
    }
    if (stepNum === 2 && guided && !editingId && form.type === 'newsletter' && !form.subscribe_to_list) {
      errs.subscribe_to_list = 'To collect newsletter signups, confirm that subscribers should join the selected list.'
    }
    if (stepNum === 3) {
      if (!form.button_text.trim()) errs.button_text = 'Enter a button label.'
      if (!form.success_message.trim()) errs.success_message = 'Enter a success message.'
      if (!['slim', 'small'].includes(form.size) && !form.headline.trim()) errs.headline = 'Enter a headline.'
      if (Object.entries(form.styles || {}).some(([key, value]) => {
        if (key === 'borderless') return typeof value !== 'boolean'
        if (key === 'form_padding' || key === 'field_gap') return captureSpacing(key, value) === undefined
        return typeof value !== 'string' || !/^#(?:[a-f0-9]{3}|[a-f0-9]{6})$/i.test(value)
      })) errs.styles = 'Check the colors and spacing in Design.'
    }
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  function nextStep() {
    if (step === 1 && !validateStep(1)) return
    if (step === 2 && !validateStep(2)) return
    if (step === 3 && !validateStep(3)) return
    setStep(current => Math.min(current + 1, 4))
  }

  async function saveWidget(e) {
    e?.preventDefault()
    if (!canEdit || !workspaceId || writeLock.current || step !== 4) return
    if (!validateStep(1)) { setStep(1); return }
    if (!validateStep(2)) { setStep(2); return }
    if (!validateStep(3)) { setStep(3); return }
    writeLock.current = true
    setSaving(true)
    try {
      if (editingId) {
        await widgetsAPI.update(workspaceId, editingId, form)
        toast.addToast('Capture form updated', 'success')
      } else {
        const result = await widgetsAPI.create(workspaceId, form)
        const publishedId = result?.data?.widget?.id
        if (guided && publishedId) {
          setLabelWebsite(true)
          setCopiedId(null)
          setShowEmbed(publishedId)
        }
        toast.addToast(guided ? 'Form published. Open Embed to copy your Squarespace URL.' : 'Capture form published. Copy its embed code.', 'success')
      }
      setStep(0)
      resetForm()
      await loadWidgets()
    } catch (err) {
      const apiErr = err?.response?.data?.error
      toast.addToast(typeof apiErr === 'object' ? apiErr?.message : apiErr || 'Could not save your form. Try again.', 'error')
    } finally { writeLock.current = false; setSaving(false) }
  }

  async function removeWidget(id) {
    if (!canEdit || !workspaceId || writeLock.current) return
    writeLock.current = true
    setConfirmDelete(null)
    setRemovingId(id)
    try {
      await widgetsAPI.remove(workspaceId, id)
      setWidgets(prev => prev.filter(w => w.id !== id))
      setReportVersion(version => version + 1)
      toast.addToast('Form deleted', 'success')
    } catch (err) {
      const apiErr = err?.response?.data?.error
      toast.addToast(typeof apiErr === 'object' ? apiErr?.message : apiErr || 'Could not delete your form. Try again.', 'error')
    } finally { writeLock.current = false; setRemovingId(null) }
  }

  // Keyed by widget id, not slug. Slug is unique per workspace
  // (widgets_workspace_id_slug_key), so it cannot identify a widget from a
  // public URL - two customers naming a form the same thing would collide.
  async function copyEmbed(widgetId, widgetSize, fieldCount) {
    // Unawaited and uncaught, this toasted success on a denied clipboard
    // permission or a non-secure origin, and the user pasted stale content.
    try {
      await navigator.clipboard.writeText(buildEmbedCode(widgetId, widgetSize, fieldCount))
    } catch {
      toast.addToast('Could not copy - select the code and copy it manually.', 'error')
      return
    }
    setCopiedId(embedUrl(widgetId))
    toast.addToast('Embed code copied!', 'success')
    setTimeout(() => setCopiedId(null), 2000)
  }

  /**
   * The embed snippet. One definition, used by both the copy button and the
   * code shown on screen.
   *
   * Those were separate before, and had drifted: the displayed version used a
   * different heights map with no `slim` entry, so a slim widget was shown one
   * number and given another when copied.
   */
  function buildEmbedCode(widgetId, widgetSize, fieldCount) {
    const fieldH = Math.max(1, fieldCount || 1) * 60 + 200
    // Slim is one row of controls plus its border, and grows only if extra
    // fields are configured - it must not inherit the card sizes' floor, which
    // is what made "compact" reserve 280px for about 100px of content.
    const heights = {
      slim: 64 + Math.max(0, (fieldCount || 1) - 1) * 52,
      small: Math.max(fieldH, 280),
      medium: Math.max(fieldH, 360),
      large: Math.max(fieldH, 500),
    }
    // Now only the starting height, so the form looks right for the moment
    // before the first message arrives rather than collapsing from zero.
    const h = heights[widgetSize] || heights.medium

    // allow="geolocation" is required for the form to ask for coordinates at
    // all: cross-origin iframes are denied that API by default, so without it
    // the request fails as PERMISSION_DENIED before the visitor sees a prompt.
    //
    // The script is what makes the frame fit its contents. Without it the height
    // above is frozen at the moment this code was copied, so editing the widget
    // later, or a narrow screen wrapping the text onto more lines, clips the
    // form or leaves dead space beneath it.
    //
    // e.source === frame.contentWindow is the check that matters: it accepts
    // messages only from this iframe, so another frame on the host page cannot
    // resize it. The message carries a single integer and no user data.
    // No border on the iframe. The widget draws its own inside the frame, so a
    // border here produced two concentric ones on a real embed - and it could not
    // follow the widget's own border colour, since it is written into the host
    // page once and never updated when the widget is restyled.
    const code = [
      `<iframe title="Signup form" id="veloce-${widgetId}" src="${embedUrl(widgetId)}"`,
      `  width="100%" height="${h}" frameborder="0" allow="geolocation"`,
      `  style="border:0; width:100%; max-width:100%; display:block"></iframe>`,
      `<script>`,
      `  (function () {`,
      `    var frame = document.getElementById("veloce-${widgetId}");`,
      `    window.addEventListener("message", function (e) {`,
      `      if (e.source !== frame.contentWindow) return;`,
      `      if (!e.data || e.data.type !== "veloce:height") return;`,
      `      frame.style.height = e.data.height + "px";`,
      `    });`,
      `  })();`,
      `</script>`,
    ].join('\n')

    return code
  }

  function generateSlug(name) {
    return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  }

  function updateName(name) {
    const slug = editingId ? form.slug : generateSlug(name) || (name.trim() ? `form-${crypto.randomUUID()}` : '')
    setForm(prev => ({ ...prev, name, slug }))
    setIsDirty(true)
    if (errors.name) setErrors(prev => ({ ...prev, name: undefined }))
  }

  function updateField(field, value) {
    setForm(prev => ({ ...prev, [field]: value }))
    setIsDirty(true)
    if (errors[field]) setErrors(prev => ({ ...prev, [field]: undefined }))
  }

  const listName = (id) => lists.find(l => l.id === id)?.name || 'Unknown'

  if (!workspaceId) return <EmptyState title="Select a workspace" description="Choose a workspace to manage capture forms." />
  if (loading) return <LoadingState />

  return (
    <div className="dashboard-stack">
      {guided && step === 0 && (
        <section className="border-2 border-brutal-fg bg-white p-4 space-y-3 text-sm" aria-label="Squarespace setup">
          <h2 className="text-xl font-bold">Add a signup button to Squarespace</h2>
          <p>Choose an active form or create a newsletter form. For new signups, select your list and review the permission setting before publishing.</p>
          {!listsLoading && !listsError && !lists.length && !loadError && (
            <div>
              <p>You’ll need a list for new signups. This creates an empty list in Veloce.</p>
              <button type="button" disabled={creatingList} onClick={createWebsiteList} className="min-h-11 font-semibold underline">Create “Website signups” list</button>
              {listNotice && <p role="alert">{listNotice}</p>}
            </div>
          )}
          <p>Choose <strong>Embed</strong>, then <strong>Copy Squarespace URL</strong>. In Squarespace, add a Button block and paste the URL under Attach Link. Your site only changes when you edit it there.</p>
          <Link className="inline-flex items-center min-h-11 underline" to="/dashboard">Skip setup and go to Overview</Link>
        </section>
      )}
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-neutral-200 pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-brutal-muted mb-2">Acquisition</p>
          <h2 className="text-3xl font-heading uppercase tracking-tight leading-tight">{step === 0 ? 'Capture Forms' : editingId ? 'Edit capture form' : 'Create a capture form'}</h2>
          <p className="text-sm text-brutal-muted mt-2">{step === 0 ? 'Give people a direct way to stay connected.' : 'Choose a purpose, set permission and fields, then review before publishing.'}</p>
        </div>
        {step === 0 && canEdit && (
          <Btn
            variant="primary"
            size="md"
            onClick={openNew}
            disabled={Boolean(loadError)}
          >
            + New Form
          </Btn>
        )}
      </div>

      {step === 0 && role === 'owner' && <CaptureRetention workspaceId={workspaceId} />}

      {/* ======== WIZARD: Step 1 // Form setup ======== */}
      {step === 1 && (
        <div className="border border-neutral-200 bg-white">
          <BuilderProgress step={step} />

          <div className="p-4 sm:p-6 space-y-5">
            <div>
              {!editingId && <div className="border-l-4 border-brutal-yellow bg-brutal-fg text-white px-4 py-4 mb-4">
                <p className="text-xs font-semibold uppercase tracking-widest text-brutal-yellow">01 / Capture</p>
                <p className="font-heading uppercase text-2xl sm:text-3xl leading-tight mt-1">Give people a reason to stay connected.</p>
              </div>}
              <h3 className="text-sm font-semibold mb-2">What do you want to accomplish?</h3>
              <div role="group" aria-label="Capture form purpose" className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {WIDGET_TYPES.map((t) => (
                  <button
                    key={t.value}
                    type="button"
                    aria-pressed={form.type === t.value}
                    onClick={() => selectType(t.value)}
                    className={`flex items-center gap-3 min-h-14 text-left p-3 border transition focus-visible:outline-2 focus-visible:outline-offset-2 ${form.type === t.value ? 'border-brutal-green bg-brutal-green/5' : 'border-neutral-200 bg-white hover:border-neutral-400'}`}
                  >
                    <t.icon size={19} className="text-brutal-green shrink-0" aria-hidden="true"/>
                    <span className="flex-1 min-w-0"><span className="font-semibold text-sm block">{t.goal}</span><span className="text-xs text-neutral-700 block mt-0.5">{t.label} · {t.desc}</span></span>
                    {form.type === t.value && <Check size={17} className="text-brutal-green shrink-0" aria-hidden="true"/>}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label htmlFor="widget-name" className="block text-sm font-medium mb-1.5">Form name</label>
                <input id="widget-name" value={form.name} onChange={e => updateName(e.target.value)}
                  aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? 'widget-name-error' : undefined}
                  className={`w-full min-h-11 px-3 py-2.5 bg-white border text-base focus:outline-2 focus:outline-brutal-green ${errors.name ? 'border-brutal-red' : 'border-neutral-300'}`} placeholder="My Free Guide" />
                {errors.name && <p id="widget-name-error" role="alert" className="text-xs text-brutal-red mt-1">{errors.name}</p>}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium mb-1.5">Public form URL</p>
                <p className="text-xs text-neutral-600 break-all">{editingId ? `${EMBED_BASE}/${editingId}` : 'Created automatically when you publish.'}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label htmlFor="widget-target-list" className="block text-sm font-medium mb-1.5">
                  Target List
                </label>
                <select
                  id="widget-target-list"
                  value={form.list_id}
                  onChange={e => updateField('list_id', e.target.value)}
                  aria-invalid={Boolean(errors.list_id)} aria-describedby={errors.list_id ? 'widget-list-error' : undefined}
                  className={`w-full min-h-11 px-3 py-2.5 bg-white border text-base focus:outline-2 focus:outline-brutal-green ${errors.list_id ? 'border-brutal-red' : 'border-neutral-300'}`}
                >
                  <option value="">Select a list...</option>
                  {lists.map(l => (
                    <option key={l.id} value={l.id}>{l.name}</option>
                  ))}
                </select>
                {errors.list_id && <p id="widget-list-error" role="alert" className="text-xs text-brutal-red mt-1">{errors.list_id}</p>}
                {!listsLoading && !listsError && !lists.length && <p className="text-xs text-neutral-600 mt-2">Create a list in Lists first, then return here to select it.</p>}
                {listsError && (
                  <p className="text-xs font-bold text-brutal-red mt-1">
                    {listsError}{' '}
                    <button type="button" onClick={loadLists} className="underline">Retry</button>
                  </p>
                )}
              </div>
              {/*
                Shown for Coupon as well as Lead Magnet. Both store their value
                in download_url - the lead magnet links to it, the coupon prints
                it as the code - but the input rendered only for lead magnets,
                so a Coupon widget had no way to set the code the success screen
                displays. The label changes because "Link to your file" is the
                wrong prompt for "SAVE20".
              */}
              {TYPES_WITH_DOWNLOAD.includes(form.type) && (
                <div className="space-y-3">
                  {/*
                    A lead magnet can give away a file from the library instead
                    of a link. Both are offered rather than one replacing the
                    other: a hosted download draws on this project's shared
                    egress budget, so an operator with a large list needs
                    somewhere else to point, and pasting a URL stays a first
                    class answer rather than a legacy path.

                    Selecting one clears the other, because a widget gives away
                    exactly one thing - the API refuses both, and migration 079
                    has a CHECK behind that.
                  */}
                  {form.type === 'lead_magnet' && (
                    <AssetPicker
                      workspaceId={workspaceId}
                      value={form.asset_id}
                      onChange={assetId => {
                        updateField('asset_id', assetId)
                        if (assetId) updateField('download_url', '')
                        setErrors(prev => ({ ...prev, download_url: undefined }))
                      }}
                    />
                  )}

                  <div>
                    <label htmlFor="wb-download" className="block text-sm font-medium text-neutral-700 mb-1.5">
                      {form.type === 'lead_magnet' && form.asset_id
                        ? 'Or link to a file elsewhere'
                        : DOWNLOAD_FIELD_COPY[form.type].label}
                    </label>
                    <input
                      id="wb-download"
                      value={form.download_url}
                      onChange={e => {
                        updateField('download_url', e.target.value)
                        // Typing a link means the link is the giveaway now.
                        if (e.target.value.trim() && form.asset_id) updateField('asset_id', null)
                      }}
                      aria-invalid={Boolean(errors.download_url)} aria-describedby={errors.download_url ? 'widget-download-error' : undefined}
                      className={`w-full min-h-11 px-3 py-2.5 bg-white border text-base focus:outline-2 focus:outline-brutal-green ${errors.download_url ? 'border-brutal-red' : 'border-neutral-300'}`}
                      placeholder={DOWNLOAD_FIELD_COPY[form.type].placeholder}
                    />
                    {form.type === 'lead_magnet' && !form.asset_id && mayExpire(form.download_url) && (
                      <p role="status" className="text-sm mt-2 font-medium">
                        This link may expire. For an ongoing giveaway, use a lasting link or upload a file you’re comfortable sharing publicly.
                      </p>
                    )}
                    {errors.download_url && <p id="widget-download-error" role="alert" className="text-xs text-brutal-red mt-1">{errors.download_url}</p>}
                    <p className="text-xs text-neutral-600 mt-1">
                      {form.type === 'lead_magnet' && form.asset_id
                        ? 'Replaces the file selected above'
                        : DOWNLOAD_FIELD_COPY[form.type].help}
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <Btn onClick={nextStep}>Next: permission &amp; fields</Btn>
              <Btn variant="ghost" onClick={() => { if (isDirty) setConfirmDiscard('cancel'); else resetForm() }}>Cancel</Btn>
            </div>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="border border-neutral-200 bg-white">
          <BuilderProgress step={step} />
          <div className="p-4 sm:p-6 space-y-5">
            <p className="text-sm text-neutral-600">Choose the information and permission you need. A download or feedback submission is not automatically permission for future marketing.</p>
            {errors.subscribe_to_list && <p role="alert">{errors.subscribe_to_list}</p>}
            <label className="flex items-start gap-3 border border-neutral-300 bg-white p-4 cursor-pointer">
              <input
                type="checkbox"
                checked={form.subscribe_to_list}
                onChange={e => updateField('subscribe_to_list', e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-brutal-green"
              />
              <span>
                <span className="block text-xs font-bold uppercase tracking-wider">
                  Also add them to the list
                </span>
                <span className="block text-xs text-neutral-600 mt-1 leading-relaxed">
                  {form.type === 'newsletter'
                    ? 'Turn this on to add subscribers to your selected list. Make sure the form explains what they’ll receive.'
                    : 'Turn this on only if the form tells people they are subscribing to future emails.'}
                </span>
              </span>
            </label>

            {/*
              The delivery email. Its wording used to be hardcoded, so every widget
              in every workspace sent the same message - the one thing a capture
              form actually says to a subscriber was the one thing its owner could
              not edit. Blank means "use the built-in wording", so an existing
              widget is unaffected and a new one does not have today's copy frozen
              into it.
            */}
            {form.type === 'lead_magnet' && (
              <div className="border border-neutral-300 bg-brutal-bg p-4 space-y-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider">The email we send</p>
                  <p className="text-xs text-neutral-600 mt-1">
                    Leave blank to use the default wording
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-1.5">
                    Subject
                  </label>
                  <input
                    value={form.email_subject}
                    onChange={e => updateField('email_subject', e.target.value)}
                    className="w-full px-4 py-2.5 bg-white border border-neutral-300 text-sm focus:outline-none focus:bg-brutal-yellow/10 placeholder:text-brutal-muted"
                    placeholder="Here's your download"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-1.5">
                    Headline
                  </label>
                  <input
                    value={form.email_heading}
                    onChange={e => updateField('email_heading', e.target.value)}
                    className="w-full px-4 py-2.5 bg-white border border-neutral-300 text-sm focus:outline-none focus:bg-brutal-yellow/10 placeholder:text-brutal-muted"
                    placeholder="Thanks for your interest."
                  />
                  <p className="text-xs text-neutral-600 mt-1">
                    The large type at the top of the email
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-1.5">
                    Message
                  </label>
                  <textarea
                    value={form.email_body}
                    onChange={e => updateField('email_body', e.target.value)}
                    rows={5}
                    className="w-full px-4 py-2.5 bg-white border border-neutral-300 text-sm focus:outline-none focus:bg-brutal-yellow/10 placeholder:text-brutal-muted"
                    placeholder={"Thanks for asking! Here is the file I promised.\n\n{{download_link}}"}
                  />
                  <p className="text-xs text-neutral-600 mt-1">
                    Put <code className="bg-brutal-surface px-1 normal-case">{'{{download_link}}'}</code> where the download button should go. Leave it out and the button is added at the end.
                  </p>
                </div>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1.5">Fields to Collect</label>                <p className="text-[9px] text-brutal-muted font-bold uppercase tracking-wider mb-2">Choose what info to collect from visitors</p>              <div className="flex flex-wrap gap-2">
                {[
                  { key: 'email', label: 'Email', required: true },
                  { key: 'first_name', label: 'First Name' },
                  { key: 'last_name', label: 'Last Name' },
                  { key: 'phone', label: 'Phone' },
                  { key: 'postal_code', label: 'ZIP Code' },
                  { key: 'collect_location', label: 'IP enrichment', toggle: true },
                ].map((f) => {
                  const isLocationToggle = f.key === 'collect_location'
                  const enabled = isLocationToggle
                    ? form.collect_location
                    : form.fields?.[f.key]?.required === true || (f.key !== 'email' && form.fields?.[f.key]?.required !== undefined)
                  return (
                    <button
                      key={f.key}
                      type="button"
                      disabled={f.required}
                      aria-pressed={Boolean(f.required || enabled)}
                      // Email is not a preference. A contact is identified by
                      // address (subscribers.email is NOT NULL and unique per
                      // workspace), so this stays on for every type - said out
                      // loud here because a permanently greyed-out button with
                      // no explanation reads as broken.
                      title={f.required ? 'Every contact is identified by email address, so this cannot be turned off' : undefined}
                      onClick={() => {
                        if (isLocationToggle) {
                          updateField('collect_location', !form.collect_location)
                        } else {
                          const newFields = { ...form.fields }
                          if (newFields[f.key]?.required) {
                            delete newFields[f.key]
                          } else {
                            newFields[f.key] = { required: true }
                          }
                          updateField('fields', newFields)
                        }
                      }}
                      className={`px-3 py-1.5 border-2 text-xs font-bold uppercase tracking-wider transition ${f.required || enabled ? 'border-brutal-fg bg-brutal-green text-white' : 'border-brutal-fg/20 bg-white text-brutal-muted hover:border-brutal-fg'}`}
                    >
                      {f.label}{f.required ? ' *' : ''}
                    </button>
                  )
                })}
              </div>
              <p className="mt-2 text-sm text-neutral-600">IP enrichment saves the visitor’s IP address and an approximate location when available. Turn it off to disable both IP and device location collection.</p>
              {form.collect_location && (
                <label className="flex items-start gap-3 mt-3 py-2 text-sm">
                  <input type="checkbox" className="mt-0.5 size-5 shrink-0"
                    checked={form.fields?.device_location?.enabled !== false}
                    onChange={event => updateField('fields', { ...form.fields, device_location: { enabled: event.target.checked } })} />
                  <span>Offer precise location sharing
                    <span className="block text-xs text-neutral-600">Visitors choose whether to share. Uncheck this to keep the IP estimate without a location button.</span>
                  </span>
                </label>
              )}
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <Btn onClick={nextStep}>Next: design</Btn>
              <Btn variant="secondary" onClick={() => setStep(1)}>Back</Btn>
              <Btn variant="ghost" onClick={() => { if (isDirty) setConfirmDiscard('cancel'); else resetForm() }}>Cancel</Btn>
            </div>
          </div>
        </div>
      )}

      {/* ======== WIZARD: Step 2 // Form Content + Preview ======== */}
      {(step === 3 || step === 4) && (
        <fieldset disabled={saving} className="border border-neutral-200 bg-white min-w-0">
          <BuilderProgress step={step} />
          <div className="p-4 sm:p-7">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Left: Content fields */}
              {step === 3 ? <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1.5">Form Size</label>
              <div className="grid grid-cols-2 sm:grid-cols-4 border border-neutral-300">
                {[
                  { value: 'slim', label: 'Slim', desc: 'Email and button inline when space allows; additional fields stack.' },
                  { value: 'small', label: 'Compact', desc: 'No headline. Fits tight spaces.' },
                  { value: 'medium', label: 'Standard', desc: 'Full form with headline and description.' },
                  { value: 'large', label: 'Large', desc: 'Bigger text and padding. Great for landing pages.' },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={form.size === opt.value}
                    onClick={() => updateField('size', opt.value)}
                    className={`min-w-0 px-3 py-2.5 text-xs font-bold uppercase tracking-wider border-r border-brutal-fg last:border-r-0 transition leading-tight ${form.size === opt.value ? 'bg-brutal-yellow text-brutal-fg' : 'bg-white text-brutal-muted hover:text-brutal-fg'}`}
                  >
                    {opt.label}
                    <p className="text-xs font-normal normal-case mt-0.5 opacity-70">{opt.desc}</p>
                  </button>
                ))}
              </div>
            </div>


                <div>
                  <label htmlFor="capture-headline" className="block text-sm font-medium text-neutral-700 mb-1.5">Headline</label>
                  <input id="capture-headline"
                    value={form.headline}
                    onChange={e => updateField('headline', e.target.value)}
                    className="w-full px-4 py-2.5 bg-white border border-neutral-300 text-sm focus:outline-none focus:bg-brutal-yellow/10"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-1.5">Description</label>
                  <textarea
                    value={form.description}
                    onChange={e => updateField('description', e.target.value)}
                    rows={2}
                    className="w-full px-4 py-2.5 bg-white border border-neutral-300 text-sm focus:outline-none focus:bg-brutal-yellow/10 resize-y"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-neutral-700 mb-1.5">Button Text</label>
                    <input
                      value={form.button_text}
                      onChange={e => updateField('button_text', e.target.value)}
                      className="w-full px-4 py-2.5 bg-white border border-neutral-300 text-sm focus:outline-none focus:bg-brutal-yellow/10"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-neutral-700 mb-1.5">Placeholder</label>
                    <input
                      value={form.placeholder}
                      onChange={e => updateField('placeholder', e.target.value)}
                      className="w-full px-4 py-2.5 bg-white border border-neutral-300 text-sm focus:outline-none focus:bg-brutal-yellow/10"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-1.5">Success Message</label>
                  <input
                    value={form.success_message}
                    onChange={e => updateField('success_message', e.target.value)}
                    className="w-full px-4 py-2.5 bg-white border border-neutral-300 text-sm focus:outline-none focus:bg-brutal-yellow/10"
                  />
                </div>

                <label className="flex min-h-11 items-start gap-3 py-2 text-sm">
                  <input type="checkbox" className="mt-0.5 size-5 shrink-0"
                    checked={form.styles?.borderless === true}
                    onChange={event => updateField('styles', { ...form.styles, borderless: event.target.checked })} />
                  <span><strong>Borderless form</strong>
                    <span className="block text-xs text-neutral-600">Remove the outer frame, shadow and colored margin. The form stays white with outlined fields and buttons.</span>
                  </span>
                </label>

                <div className="grid gap-4 sm:grid-cols-2">
                  {Object.entries(spacingChoices).map(([key, choices]) => (
                    <label key={key} className="min-w-0 text-sm font-medium">
                      {key === 'form_padding' ? 'Form padding' : 'Space between fields'}
                      <select className="mt-1 block min-h-11 w-full border border-neutral-300 bg-white px-2 text-base"
                        value={form.styles?.[key] ?? ''}
                        onChange={event => {
                          const styles = { ...form.styles }
                          if (event.target.value) styles[key] = Number(event.target.value)
                          else delete styles[key]
                          updateField('styles', styles)
                        }}>
                        <option value="">Layout default</option>
                        {choices.map(px => <option key={px} value={px}>{px} px</option>)}
                      </select>
                    </label>
                  ))}
                </div>
                <CaptureColors styles={form.styles} defaults={DEFAULT_FORM.styles}
                  onChange={styles=>updateField('styles', styles)} />
                {errors.styles && <p role="alert" className="text-sm text-brutal-red">{errors.styles}</p>}

                {/* Theme Presets */}
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-1.5">Quick Themes</label>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { label: 'Veloce', s: { primary_color: '#f5e642', bg_color: '#f5f5f0', text_color: '#0a0a0a', border_color: '#0a0a0a', button_text_color: '#0a0a0a' } },
                      { label: 'Clean', s: { primary_color: '#2563eb', bg_color: '#ffffff', text_color: '#1a1a1a', border_color: '#e5e7eb', button_text_color: '#ffffff' } },
                      { label: 'Midnight', s: { primary_color: '#6366f1', bg_color: '#1a1a1a', text_color: '#171717', border_color: '#333333', button_text_color: '#ffffff' } },
                    ].map(t => (
                      <button key={t.label} type="button"
                        onClick={() => updateField('styles', { ...form.styles, ...t.s })}
                        className="px-3 py-1.5 border border-neutral-300 text-[10px] font-bold uppercase tracking-wider bg-white hover:bg-brutal-yellow/20 transition">
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>

                {Object.keys(errors).length > 0 && <div role="alert" className="text-sm text-brutal-red space-y-1">{Object.values(errors).filter(Boolean).map(message => <p key={message}>{message}</p>)}</div>}
                <div className="flex flex-wrap gap-3 pt-2">
                  <Btn onClick={nextStep}>Next: review</Btn>
                  <Btn variant="secondary" onClick={() => setStep(2)}>Back</Btn>
                  <Btn variant="ghost" onClick={() => { if (isDirty) setConfirmDiscard('cancel'); else resetForm() }}>Cancel</Btn>
                </div>
              </div> : <div className="space-y-4">
                <h3 className="text-lg font-semibold">Review before publishing</h3>
                <dl className="divide-y divide-neutral-200 border-y border-neutral-200 text-sm">
                  {[
                    ['Form name', form.name],
                    ['Type', WIDGET_TYPES.find(t => t.value === form.type)?.label || form.type],
                    ['Target list', lists.find(l => l.id === form.list_id)?.name || 'Unavailable'],
                    ['Add contacts to list', form.subscribe_to_list ? 'On' : 'Off'],
                    ['Location collection', !form.collect_location ? 'Off' : form.fields?.device_location?.enabled === false ? 'IP estimate only' : 'On: automatic IP enrichment; device location optional'],
                    ['Fields', Object.keys(form.fields || {}).filter(key => form.fields[key]?.required).join(', ')],
                    ['Layout', form.size],
                    ['Form padding', form.styles?.form_padding ? form.styles.form_padding + ' px' : 'Layout default'],
                    ['Space between fields', form.styles?.field_gap ? form.styles.field_gap + ' px' : 'Layout default'],
                    ['Outer frame', form.styles?.borderless === true ? 'Borderless' : 'Framed'],
                  ].map(([label, value]) => <div key={label} className="py-3 space-y-1"><dt className="text-xs text-neutral-600">{label}</dt><dd className="font-medium break-words">{value}</dd></div>)}
                </dl>
                <p className="text-sm text-neutral-600">{editingId ? 'Saving updates the existing public form.' : 'Publishing creates a public form you can embed.'} Check both preview widths and the success state. No preview submission is made.</p>
                <div className="flex flex-wrap gap-3">
                  <Btn onClick={saveWidget} loading={saving}>{editingId ? 'Save changes' : 'Publish form'}</Btn>
                  <Btn variant="secondary" onClick={() => setStep(3)}>Back</Btn>
                  <Btn variant="ghost" onClick={() => { if (isDirty) setConfirmDiscard('cancel'); else resetForm() }}>Cancel</Btn>
                </div>
              </div>}

              {/* Right: the published renderer, at the selected container width */}
              <div className="min-w-0 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold">Live preview</p>
                  <div className="flex gap-1" role="group" aria-label="Preview width">
                    {['desktop', 'mobile'].map(width => (
                      <button key={width} type="button" aria-pressed={previewWidth === width}
                        onClick={() => setPreviewWidth(width)}
                        className={`border border-neutral-200 px-3 py-1.5 text-xs font-medium capitalize ${previewWidth === width ? 'bg-brutal-yellow' : 'bg-white'}`}>
                        {width}
                      </button>
                    ))}
                  </div>
                </div>
                <CapturePreview key={form.type} form={form} previewWidth={previewWidth} />
                <p className="text-xs text-neutral-600">Preview only. No contacts are created, emails sent or location requested. Desktop uses the available editor width; mobile is capped at 375 pixels.</p>
              </div>
            </div>
          </div>
        </fieldset>
      )}

      {/* ======== WIDGET LIST ======== */}
      {step === 0 && (
        <>
          {loadError ? (
            <EmptyState
              title="Couldn't load capture forms"
              description={loadError}
              action={{ label: 'Retry', onClick: loadWidgets }}
            />
          ) : widgets.length === 0 ? (
            <EmptyState
              title="No capture forms yet"
              description="Create a signup form, then share its link or embed it on your site."
              action={canEdit ? { label: 'Create form', onClick: openNew } : undefined}
            />
          ) : (
            <div className="space-y-4">
              <section className="border border-neutral-200 p-4 space-y-2" aria-label="Form performance">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="text-base font-semibold">Form performance</h3>
                  <div className="flex items-center gap-2">
                    <label htmlFor="form-report-days" className="text-xs text-neutral-600">Date range</label>
                    <select id="form-report-days" value={reportDays} onChange={e => setReportDays(Number(e.target.value))} className="border border-neutral-200 bg-white px-2 py-1.5 text-sm">
                      {[7, 14, 30, 90].map(days => <option key={days} value={days}>Last {days} days</option>)}
                    </select>
                    <button type="button" onClick={() => setReportVersion(v => v + 1)} className="text-xs font-medium text-brutal-green underline">Refresh</button>
                  </div>
                </div>
                <p className="text-xs text-neutral-600">Recorded form loads and submissions, not unique visitors. The submission-to-load ratio is not an attributed conversion funnel and may exceed 100%.</p>
                {!currentReport && <p role="status" className="text-xs text-neutral-600">Loading performance…</p>}
                {currentReport?.error && <p role="status" className="text-xs text-brutal-red">Performance is unavailable. Form editing remains available.</p>}
              </section>
              {widgets.map(w => (
                <div key={w.id} className="border border-neutral-200 bg-white transition">
                  <div className="p-4 sm:p-5">
                    {/*
                      Stacks on mobile. The action row is four buttons at
                      roughly 380px and was `shrink-0`, so on a phone it held
                      its width, squeezed this column to almost nothing - the
                      name wrapped one word per line - and still ran off the
                      right edge. Side by side only once there is room for it.
                    */}
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center flex-wrap gap-2 mb-2">
                          <h3 className="text-lg font-semibold tracking-tight break-words min-w-0">{w.name}</h3>
                          {/* The slug names the widget within the workspace; it is not
                              the public address, which is /w/{id}. Showing the slug as
                              a path implied a URL that does not resolve. */}
                          <span className="max-w-full break-all px-2 py-0.5 border border-neutral-200 bg-neutral-50 text-xs text-neutral-600">
                            {w.slug}
                          </span>
                        </div>
                        <p className="text-sm text-brutal-fg/60 mb-1">{w.headline}</p>
                        <p className="text-xs text-brutal-muted uppercase tracking-wider">
                          List: {listName(w.list_id)} · All-time submissions: {w.submission_count ?? 'Unavailable'} · {WIDGET_TYPES.find(t => t.value === w.type)?.label || w.type}
                        </p>
                        {w.collect_location !== false && (
                          <p className="text-[10px] font-bold text-brutal-green uppercase tracking-wider mt-1">
                            {w.fields?.device_location?.enabled === false ? 'IP estimate only' : 'Approximate location from IP; device location optional'}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-2 flex-wrap sm:shrink-0">
                        <a href={`/w/${w.id}`} target="_blank" rel="noopener noreferrer"
                          className="min-h-11 inline-flex items-center px-3 border border-neutral-300 bg-white text-sm font-medium hover:border-brutal-green">View live</a>
                        {canEdit && <>
                          {w.is_active !== false && <PublicFormLink id={w.id} />}
                          <button type="button" onClick={() => { setLabelWebsite(true); setCopiedId(null); setShowEmbed(w.id) }} className="min-h-11 px-3 border border-neutral-300 bg-white text-sm font-medium hover:border-brutal-green">Embed</button>
                          <button type="button" onClick={() => openEdit(w)} className="min-h-11 px-3 border border-brutal-fg bg-brutal-yellow text-sm font-semibold">Edit</button>
                        </>}

                      </div>
                    </div>
                  </div>

                  {canEdit && w.type === 'lead_magnet' && <FormEmailActivity workspaceId={workspaceId} widgetId={w.id} />}
                  <FormPerformance canCopy={canEdit && w.is_active !== false} row={currentReport?.rows.find(row => row.id === w.id)} />
                  {canEdit && <div className="border-t border-neutral-200 px-4 py-2 flex justify-end"><button type="button" disabled={removingId !== null} onClick={()=>setConfirmDelete(w)} className="min-h-11 text-sm text-neutral-600 underline underline-offset-2 hover:text-brutal-red disabled:opacity-50">{removingId===w.id?'Deleting…':'Delete form'}</button></div>}
                  {(role === "owner" || role === "editor") && <div className="border-t border-neutral-200 px-4 py-2"><button type="button" aria-expanded={intelligenceId === w.id} onClick={()=>setIntelligenceId(prev=>prev===w.id?null:w.id)} className="min-h-10 text-sm font-semibold text-brutal-green underline underline-offset-2">{intelligenceId===w.id?"Hide signup details":"See where your signups came from"}</button></div>}
                  {(role === "owner" || role === "editor") && intelligenceId===w.id && <CaptureIntelligence key={JSON.stringify([workspaceId,w.id,reportDays,reportVersion])} workspaceId={workspaceId} widgetId={w.id} days={reportDays} widgetName={w.name}/>}

                  {/* Embed code panel (inline expand) */}
                  {showEmbed === w.id && (
                    <div className="border-t-3 border-brutal-fg bg-brutal-surface p-6 space-y-3">
                      <div className="flex flex-wrap gap-2 items-center justify-between">
                        <p className="text-xs font-bold uppercase tracking-wider">Embed Code</p>
                        <div className="flex gap-2">
                          <button
                            onClick={() => {
                              const fields = w.fields || { email: { required: true } }
                              const count = Object.keys(fields).filter(key => key !== 'device_location').length
                              copyEmbed(w.id, w.size, count)
                            }}
                            className="px-3 py-1 border-3 border-brutal-fg bg-brutal-green text-white font-bold text-xs uppercase tracking-wider hover:shadow-brutal transition"
                          >
                            {copiedId === embedUrl(w.id) ? 'Copied!' : 'Copy Code'}
                          </button>
                          <button
                            onClick={() => setShowEmbed(null)}
                            className="px-3 py-1 border-3 border-brutal-fg bg-white text-brutal-fg font-bold text-xs uppercase tracking-wider hover:opacity-80 transition"
                          >
                            Close
                          </button>
                        </div>
                      </div>
                      <label className="flex items-center gap-2 min-h-11 text-sm font-semibold">
                        <input type="checkbox" className="size-5 shrink-0" checked={labelWebsite}
                          onChange={event => { setLabelWebsite(event.target.checked); setCopiedId(null) }} />
                        Label submissions as Website
                      </label>
                      <p className="text-sm text-neutral-700">This choice applies to the code and both platform links below. Replace older links and embeds to change future reports. A forwarded link keeps its label.</p>
                      <WordPressInstall url={w.is_active === false ? null : embedUrl(w.id)} />
                      {w.is_active !== false && <SquarespaceInstall guided={guided} url={embedUrl(w.id)} />}
                      <pre className="bg-brutal-fg text-brutal-yellow p-4 text-xs font-mono overflow-x-auto whitespace-pre select-all">
{buildEmbedCode(w.id, w.size, Object.keys(w.fields || { email: {} }).filter(key => key !== 'device_location').length)}
                      </pre>
                      <p className="text-[10px] font-bold text-brutal-muted uppercase">
                        Automatic resizing requires the script. Check the published page after saving.
                      </p>
                      {w.collect_location !== false && <p className="text-[10px] font-bold text-brutal-green uppercase">
                        Approximate location is collected from IP.{w.fields?.device_location?.enabled !== false && ' Sharing device location is optional.'}
                      </p>}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      )}

      <ConfirmModal open={confirmDelete !== null} title="Delete capture form?" message={confirmDelete ? `Delete ${confirmDelete.name}? Its public form and associated submission records will be removed.` : ''} confirmLabel="Delete form" cancelLabel="Keep form" danger onConfirm={()=>{if(confirmDelete)removeWidget(confirmDelete.id)}} onCancel={()=>setConfirmDelete(null)}/>

      {/* Confirm discard when dirty */}
      <ConfirmModal
        open={confirmDiscard !== null}
        title="Discard changes?"
        message="You have unsaved changes. Are you sure you want to discard them?"
        confirmLabel="Discard"
        cancelLabel="Keep Editing"
        onConfirm={() => {
          resetForm()
          setConfirmDiscard(null)
        }}
        onCancel={() => setConfirmDiscard(null)}
        danger
      />
    </div>
  )
}

// Validate the whole breakdown before using it as a summary. Older responses and
// truncated or inconsistent reports must not look like measured zeroes.
function linkReport(row) {
  const sources = row?.linkSources
  if (!Number.isSafeInteger(row?.submissions) || row.submissions <= 0 ||
      !sources || typeof sources !== 'object' || Array.isArray(sources)) return null
  const entries = Object.entries(sources)
  let tagged = 0
  let untagged = 0
  let other = 0
  for (const [key, count] of entries) {
    if (!Number.isSafeInteger(count) || count < 0) return null
    if (Object.hasOwn(formSources, key)) tagged += count
    else if (key === 'untagged') untagged += count
    else other += count
  }
  if (tagged + untagged + other !== row.submissions) return null
  return { entries, tagged, untagged, other }
}

function formOutcomeSummary(row, entries) {
  const isCount = value => Number.isSafeInteger(value) && value >= 0
  if (!row.contactBreakdown || typeof row.contactBreakdown !== 'object' || Array.isArray(row.contactBreakdown)) return null
  const sum = { new: 0, existing: 0, unknown: 0 }
  for (const [key, count] of entries) {
    const outcome = row.contactBreakdown[key]
    if (!outcome || !Object.hasOwn(row.contactBreakdown, key) ||
        ![outcome.new, outcome.existing, outcome.unknown].every(isCount) ||
        outcome.new + outcome.existing + outcome.unknown !== count) return null
    sum.new += outcome.new
    sum.existing += outcome.existing
    sum.unknown += outcome.unknown
  }
  return Object.keys(row.contactBreakdown).length === entries.length ? sum : null
}

function FormPerformance({ row, canCopy }) {
  const formatCount = (value) => Number.isSafeInteger(value) && value >= 0 ? value.toLocaleString() : 'Unavailable'
  const rate = row?.conversionRatePercent
  const links = linkReport(row)
  const outcomes = links && formOutcomeSummary(row, links.entries)
  const values = [
    ['Recorded loads', formatCount(row?.impressions)],
    ['Recorded submissions', formatCount(row?.submissions)],
    ['Submissions / loads', typeof rate === 'number' && Number.isFinite(rate) && rate >= 0 ? `${rate.toFixed(1)}%` : 'Unavailable'],
  ]
  return (
    <>
    <dl className="grid grid-cols-2 sm:grid-cols-3 gap-3 border-t border-neutral-200 px-4 py-3">
      {values.map(([label, value]) => (
        <div key={label}>
          <dt className="text-xs text-neutral-600">{label}</dt>
          <dd className="mt-1 text-lg font-semibold tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
    {row?.submissions > 0 && (
      <div className="border-t border-neutral-200 px-4 py-3 text-sm">
        {outcomes ? <>
          <dl aria-label="Contact outcomes" className="grid grid-cols-3 gap-2 tabular-nums">
            <div><dt className="text-xs text-neutral-600">New records</dt><dd className="font-semibold text-brutal-green">{formatCount(outcomes.new)}</dd></div>
            <div><dt className="text-xs text-neutral-600">Existing contacts</dt><dd className="font-semibold">{formatCount(outcomes.existing)}</dd></div>
            <div><dt className="text-xs text-neutral-600">Unknown outcomes</dt><dd className="font-semibold">{formatCount(outcomes.unknown)}</dd></div>
          </dl>
          <p className="text-xs text-neutral-600 mt-2">New records are submissions that created a contact. Existing includes repeats. These counts do not measure email consent.</p>
        </> : <p className="text-xs text-neutral-600">Contact outcomes unavailable.</p>}
      </div>
    )}
    {row?.submissions > 0 && (
      <>
      {links && (
        <div className="px-4 pb-3 text-sm space-y-1">
          <p className="font-medium tabular-nums">{formatCount(links.tagged)} of {formatCount(row.submissions)} submissions with a recognized link tag</p>
          <p className="text-xs text-neutral-600">{formatCount(links.untagged)} untagged · {formatCount(links.other)} unrecognized. A forwarded link keeps its tag, so the label can’t tell you where someone clicked.</p>
          {canCopy && links.untagged > 0 && <p className="text-xs text-neutral-600">Next time, choose Instagram Story for your story and QR code for the merch table. Use <strong>Copy link</strong> after each choice. For a website, choose <strong>Embed</strong> and copy the labeled code.</p>}
        </div>
      )}
      <details className="px-4 pb-4 text-sm">
        <summary className="cursor-pointer font-medium">Submissions by link</summary>
        {links ? <>
          <dl className="mt-2 space-y-1">
            {links.entries.sort(([left, a], [right, b]) => (outcomes ? row.contactBreakdown[right].new - row.contactBreakdown[left].new : 0) || b - a).map(([key,count]) => (
              <div key={key} className="border-t border-neutral-200 py-2">
                <dt className="font-medium">{Object.hasOwn(formSources, key) ? formSources[key] : key === 'untagged' ? 'Untagged' : 'Unrecognized tag'}</dt>
                <dd className="flex flex-wrap gap-x-4 gap-y-1 tabular-nums text-neutral-600">
                  <span>{count.toLocaleString()} total</span>
                  <ContactOutcome counts={row.contactBreakdown?.[key]} total={count} />
                </dd>
              </div>
            ))}
          </dl>
          <p className="text-xs mt-2 text-neutral-600">New means the submission created a contact. Existing includes repeat submissions. Unknown means the outcome wasn’t recorded. Counts include forwarded links and do not indicate marketing consent.</p>
          <p className="text-xs mt-2 text-neutral-600">Up to three cities per link with at least five new contacts each. Current locations may be approximate, missing or different from where people signed up.</p>
          <a href="/dashboard/subscribers?view=geography" className="inline-flex items-center min-h-11 text-sm underline text-brutal-green">Explore all contacts in Audience Atlas</a>
        </> : <p>Link breakdown unavailable.</p>}
      </details>
      </>
    )}
    </>
  )
}

function PublicFormLink({ id }) {
  const [result, setResult] = useState('')
  const [source, setSource] = useState('')
  const url = `${EMBED_BASE}/${encodeURIComponent(id)}${source ? '?source=' + source : ''}`
  async function copy() {
    setResult('pending')
    try {
      await navigator.clipboard.writeText(url)
      setResult('copied')
    } catch {
      setResult('manual')
    }
  }
  return (
    <div className="min-w-0">
      <select aria-label="Link placement" value={source} disabled={result === 'pending'}
        className="min-h-11 px-2 border border-neutral-300 bg-white text-sm"
        onChange={event => { setSource(event.target.value); setResult('') }}>
        <option value="">Standard link</option>
        {Object.entries(formSources).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
      </select>
      <button type="button" onClick={copy} disabled={result === 'pending'}
        className="min-h-11 px-3 border border-neutral-300 bg-white text-sm font-medium hover:border-brutal-green">
        {result === 'pending' ? 'Copying…' : 'Copy link'}
      </button>
      {(result === 'manual' || result === 'copied') && (
        <div className="max-w-64 mt-2 text-xs text-neutral-600 space-y-2">
          <p role="status">{result === 'copied' ? 'Public form link copied.' : 'Select and copy the public link below.'}</p>
          {result === 'manual' && <input aria-label="Public form link" readOnly value={url}
            onFocus={event => event.target.select()} className="w-full p-2 border border-neutral-300 text-base" />}
          <p>Use a different label for each placement. Counts include forwarded links.</p>
          <button type="button" className="underline min-h-9" onClick={() => setResult('')}>Dismiss</button>
        </div>
      )}
    </div>
  )
}

function ContactOutcome({ counts, total }) {
  if (!counts || ![counts.new, counts.existing, counts.unknown].every(value => Number.isSafeInteger(value) && value >= 0)
    || counts.new + counts.existing + counts.unknown !== total) {
    return <span>Contact breakdown unavailable</span>
  }
  return <>
    <span className="font-semibold text-brutal-green">{counts.new.toLocaleString()} new</span>
    <span>{counts.existing.toLocaleString()} existing</span>
    {Array.isArray(counts.cities) && counts.new > 0 && (
      <span className="order-last basis-full text-xs mt-1">
        {counts.cities.length ? <>Top current cities · {counts.cities.map(city =>
          city.name + ' (' + city.count.toLocaleString() + ')').join(' · ')}</>
          : 'No current city has five or more new contacts.'}
      </span>
    )}
    {counts.unknown > 0 && <span>{counts.unknown.toLocaleString()} unknown</span>}
  </>
}

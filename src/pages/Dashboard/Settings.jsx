import { useState, useEffect, useMemo, useRef } from 'react'
import { useAuthStore } from '../../stores/authStore'
import { brandingAPI, automationsAPI, usersAPI, getAuthToken } from '../../lib/api'
import { useToast } from '../../components/Toast'
import { Eye, EyeOff, ShieldCheck, Copy, Check } from 'lucide-react'
import Btn from '../../components/ui/Button'
import LoadingState from '../../components/ux/LoadingState'
import { describeAudit, SENSITIVE_ACTIONS } from '../../lib/audit'
import { toQrDataUrl } from '../../lib/qr'
import { SMS_ENABLED } from '../../lib/features'
import { buildBrandingPatch, settingsError } from './settings-safety'

/**
 * An API key input that knows the difference between "not set" and "set, but the
 * server will never show it to you".
 *
 * The branding endpoint returns secrets as has_* booleans and never as values, so
 * a stored key renders as an empty box. Left alone, that reads as "no key saved"
 * and invites the user to paste one again every visit. It also makes clearing a
 * key impossible to express: blank means "leave unchanged" on write, precisely so
 * that opening Settings and pressing Save cannot wipe live sending credentials.
 *
 * So: `null` is the clear signal, `''` is untouched, a string is a replacement.
 */
function ProviderKeyField({ label, hint, placeholder, value, saved, onChange }) {
  const [reveal, setReveal] = useState(false)
  const cleared = value === null
  // A saved key is only "held" while the user has not started replacing or
  // clearing it. Typing anything hands control back to the input.
  const holding = saved && !cleared && !value

  return (
    <div className="mb-5">
      <label className="block text-xs font-bold uppercase tracking-wider text-brutal-fg/60 mb-1.5">
        {label}
      </label>
      <div className="flex gap-2">
        {/*
          min-w-0 and size={1}: the placeholder ("Saved. Paste a new key to
          replace it.") sets the input's intrinsic width, a flex item will not
          go below that, and the Reveal and Remove buttons were pushed off the
          right edge of the phone. Same fix as the embed form's email field.
        */}
        <input
          type={reveal ? 'text' : 'password'}
          size={1}
          value={cleared ? '' : value || ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder={holding ? 'Saved. Paste a new key to replace it.' : placeholder}
          aria-label={label}
          className={`flex-1 min-w-0 px-4 py-2.5 border-3 border-brutal-fg text-sm font-mono focus:outline-none focus:bg-brutal-yellow/10 placeholder:text-brutal-muted ${
            holding ? 'bg-brutal-green/5' : 'bg-brutal-bg'
          }`}
        />
        <button
          type="button"
          onClick={() => setReveal(!reveal)}
          className="px-3 border-3 border-brutal-fg bg-white hover:bg-brutal-yellow transition"
          aria-label={reveal ? 'Hide key' : 'Show key'}
        >
          {reveal ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
        {saved && !cleared && (
          <button
            type="button"
            onClick={() => onChange(null)}
            className="px-3 border-3 border-brutal-fg bg-white hover:bg-brutal-red hover:text-white transition text-xs font-bold uppercase tracking-wider"
          >
            Remove
          </button>
        )}
      </div>
      {cleared ? (
        <p className="text-xs font-bold text-brutal-red mt-1.5 uppercase tracking-wider">
          Will be removed when you save.
        </p>
      ) : (
        hint && (
          <p className="text-xs font-bold text-brutal-muted mt-1.5 uppercase tracking-wider">{hint}</p>
        )
      )}
    </div>
  )
}

export default function SettingsPage() {
  const { workspaceId, email, role } = useAuthStore()
  return <WorkspaceSettings key={JSON.stringify([workspaceId, email, role])} workspaceId={workspaceId} role={role} />
}

function WorkspaceSettings({ workspaceId, role }) {
  const canManage = role === 'owner'
  const saveLock = useRef(false)
  const baseline = useRef(null)
  const toast = useToast()
  const [activeTab, setActiveTab] = useState('branding')
  const [team, setTeam] = useState([])
  const [teamLoading, setTeamLoading] = useState(false)
  const [inviteEmail, setInviteEmail] = useState('')
  const [invitePassword, setInvitePassword] = useState('')
  const [inviteRole, setInviteRole] = useState('editor')
  const [inviting, setInviting] = useState(false)
  const [loading, setLoading] = useState(false)
  const [pageLoading, setPageLoading] = useState(true)
  // A failed branding load used to be invisible: `branding` kept its hardcoded
  // defaults below, the form rendered as though those were the workspace's real
  // values, and one press of Save PUT them over the live sending config.
  const [brandingError, setBrandingError] = useState(null)
  // The form renders only once a load has genuinely succeeded. Inferring that
  // from "not loading and no error" would show the defaults-filled form to a
  // session with no workspace, which is the case that caused the data loss.
  const [brandingLoaded, setBrandingLoaded] = useState(false)
  const [branding, setBranding] = useState({
    logo_url: '',
    brand_colors: { primary: '#f59e0b', secondary: '#18181b' },
    // custom_domain is deliberately absent. The input is gone, but the field is
    // still returned by GET and PUT back on save, so seeding it to '' here would
    // overwrite a stored value with an empty string the first time anyone
    // pressed Save. Left undefined, the backend allowlist skips it entirely
    // unless loadBranding has supplied the real value.
    sender_name: '',
    sender_email: '',
    email_provider: 'sendgrid',
    sendgrid_api_key: '',
    ses_region: 'us-east-1',
    ses_access_key: '',
    ses_secret_key: '',
    ses_from_email: '',
    resend_api_key: '',
    twilio_account_sid: '',
    twilio_auth_token: '',
    twilio_phone_number: '',
  })
  const [automations, setAutomations] = useState([])
  const [showNewAutomation, setShowNewAutomation] = useState(false)
  const [newAutomation, setNewAutomation] = useState({
    name: '',
    trigger_type: 'subscriber_joined',
    action_type: 'send_email',
  })
  const [showAccessKey, setShowAccessKey] = useState(false)
  const [showSecretKey, setShowSecretKey] = useState(false)
  const [testSending, setTestSending] = useState(false)
  const [providerStatus, setProviderStatus] = useState(null)
  const [providerStatusLoading, setProviderStatusLoading] = useState(false)

  // Smart tag history
  const [smartTags, setSmartTags] = useState([])
  const [smartTagsLoading, setSmartTagsLoading] = useState(false)
  const [smartTagsRunning, setSmartTagsRunning] = useState(false)

  // Auto-clean activity log
  const [activityLog, setActivityLog] = useState([])
  const [activityLogLoading, setActivityLogLoading] = useState(false)

  // 2FA
  const [totpSecret, setTotpSecret] = useState('')
  const [totpQrUri, setTotpQrUri] = useState('')
  // Encoded here rather than fetched from an image service, so the TOTP secret
  // inside this URI never leaves the browser.
  const totpQrDataUrl = useMemo(() => toQrDataUrl(totpQrUri), [totpQrUri])
  const [totpSettingUp, setTotpSettingUp] = useState(false)
  const [totpEnabled, setTotpEnabled] = useState(null)
  const [totpStatusLoading, setTotpStatusLoading] = useState(false)
  const [totpStatusError, setTotpStatusError] = useState('')
  const [totpCode, setTotpCode] = useState('')
  const [totpEnabling, setTotpEnabling] = useState(false)
  const [totpRecoveryCodes, setTotpRecoveryCodes] = useState([])
  const [totpCopied, setTotpCopied] = useState(false)

  // Audit logs
  const [auditLogs, setAuditLogs] = useState([])
  const [auditLogLoading, setAuditLogLoading] = useState(false)

  useEffect(() => {
    if (workspaceId) {
      document.title = 'Settings | Veloce'
      loadBranding()
      loadProviderStatus()
      loadAutomations()
      loadSmartTagHistory()
      loadActivityLog()
      if (canManage) {
        loadAuditLogs()
        loadTeam()
      }
    }
  }, [workspaceId])

  async function loadTotpStatus() {
    setTotpStatusLoading(true)
    setTotpStatusError('')
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL || 'https://newsletter-core.vercel.app'}/api/auth/totp/setup`, {
        headers: { Authorization: `Bearer ${getAuthToken()}` },
        cache: 'no-store',
      })
      const data = await res.json()
      if (!res.ok || typeof data.enabled !== 'boolean') throw new Error('Could not verify account security status.')
      setTotpEnabled(data.enabled)
    } catch {
      setTotpEnabled(null)
      setTotpStatusError('Could not verify account security status. Try again.')
    } finally { setTotpStatusLoading(false) }
  }

  useEffect(() => {
    if (activeTab === 'security' && workspaceId) loadTotpStatus()
  }, [activeTab, workspaceId])

  async function loadSmartTagHistory() {
    setSmartTagsLoading(true)
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL || 'https://newsletter-core.vercel.app'}/api/clients/${workspaceId}/automations/smart-tags/history`, {
        headers: { Authorization: `Bearer ${getAuthToken()}` }
      })
      const data = await res.json()
      setSmartTags(data.tags || [])
    } catch { setSmartTags([]) }
    finally { setSmartTagsLoading(false) }
  }

  async function runSmartTagsNow() {
    setSmartTagsRunning(true)
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL || 'https://newsletter-core.vercel.app'}/api/clients/${workspaceId}/automations/smart-tags/run`, {
        headers: { Authorization: `Bearer ${getAuthToken()}` }
      })
      const data = await res.json()
      if (data.error) {
        toast.addToast(data.error, 'error')
      } else {
        toast.addToast(`Smart tags evaluated: ${data.evaluated || 0} subscribers, ${data.tagged || 0} tagged`, 'success')
        loadSmartTagHistory()
      }
    } catch { toast.addToast('Failed to run smart tags', 'error') }
    finally { setSmartTagsRunning(false) }
  }

  async function loadActivityLog() {
    setActivityLogLoading(true)
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL || 'https://newsletter-core.vercel.app'}/api/clients/${workspaceId}/automations/activity-log`, {
        headers: { Authorization: `Bearer ${getAuthToken()}` }
      })
      const data = await res.json()
      setActivityLog(data.runs || [])
    } catch { setActivityLog([]) }
    finally { setActivityLogLoading(false) }
  }

  const [smsStatus, setSmsStatus] = useState(null)
  const [smsStatusLoading, setSmsStatusLoading] = useState(false)

  async function checkSmsStatus() {
    setSmsStatusLoading(true)
    try {
      const token = getAuthToken()
      const base = import.meta.env.VITE_API_URL || 'https://newsletter-core.vercel.app'
      const res = await fetch(base + '/api/clients/' + workspaceId + '/sms-status', {
        headers: { Authorization: 'Bearer ' + token },
      })
      const data = await res.json()
      if (!res.ok) {
        // Shown rather than swallowed. A check that fails silently and leaves the
        // previous result on screen is worse than no check at all.
        toast.addToast(data.error || 'Could not check the connection', 'error')
        setSmsStatus(null)
      } else {
        setSmsStatus(data)
      }
    } catch {
      toast.addToast('Could not check the connection', 'error')
      setSmsStatus(null)
    } finally {
      setSmsStatusLoading(false)
    }
  }

  async function loadTeam() {
    setTeamLoading(true)
    try {
      const { data } = await usersAPI.list(workspaceId)
      setTeam(data.users || [])
    } catch {
      toast.addToast('Could not load team members', 'error')
    }
    setTeamLoading(false)
  }

  async function loadAuditLogs() {
    setAuditLogLoading(true)
    try {
      const token = getAuthToken()
      const base = import.meta.env.VITE_API_URL || 'https://newsletter-core.vercel.app'
      const res = await fetch(base + '/api/clients/' + workspaceId + '/audit-logs?limit=10', {
        headers: { Authorization: 'Bearer ' + token },
      })
      // Wrapped as { data: { logs, total, ... } }, unlike the automation endpoints
      // above, which return their payload bare. Reading data.logs here always
      // produced an empty list.
      const body = await res.json()
      if (!res.ok || !Array.isArray(body.data?.logs)) throw new Error('Could not load audit logs')
      setAuditLogs(body.data.logs)
    } catch {
      toast.addToast('Could not load audit logs', 'error')
    }
    setAuditLogLoading(false)
  }

  /**
   * The branding endpoint wraps its payload as { data: ... } and returns only the
   * columns it reads back: secrets come back as has_* booleans rather than values,
   * and the two provider-key columns do not exist server-side at all. Replacing
   * state with the response therefore dropped the shape this form renders against,
   * and brand_colors going undefined threw on every render of the color inputs.
   * Merging onto current state keeps the defaults for whatever the API omits.
   */
  function mergeBranding(payload) {
    if (!payload) return
    setBranding((prev) => ({
      ...prev,
      ...payload,
      brand_colors: { ...prev.brand_colors, ...(payload.brand_colors ?? {}) },
    }))
  }

  async function loadBranding() {
    try {
      const { data } = await brandingAPI.get(workspaceId)
      if (!data?.data || typeof data.data !== 'object' || Array.isArray(data.data) ||
          typeof data.data.email_provider !== 'string') {
        throw new Error('Settings response was incomplete.')
      }
      baseline.current = data.data
      mergeBranding(data.data)
      setBrandingError(null)
      setBrandingLoaded(true)
      return true
    } catch (error) {
      console.error('Failed to load branding:', error)
      setBrandingLoaded(false)
      setBrandingError(settingsError(error, 'Could not reach the server.'))
      return false
    } finally {
      setPageLoading(false)
    }
  }

  async function loadProviderStatus() {
    setProviderStatusLoading(true)
    try {
      const { data } = await brandingAPI.providerStatus(workspaceId)
      setProviderStatus(data)
    } catch { setProviderStatus(null) }
    finally { setProviderStatusLoading(false) }
  }

  async function loadAutomations() {
    try {
      const { data } = await automationsAPI.list(workspaceId)
      setAutomations(data.automations || [])
    } catch (error) {
      console.error('Failed to load automations:', error)
    }
  }

  async function saveBranding() {
    // Belt as well as braces: the form is hidden while this is set, but a stale
    // render must not be able to PUT the defaults over the stored config.
    if (!canManage || saveLock.current || !workspaceId || testSending) return
    if (!brandingLoaded) {
      toast.addToast('Settings never loaded, so saving would overwrite them. Reload first.', 'error')
      return
    }
    saveLock.current = true
    setLoading(true)
    try {
      // Only send fields explicitly edited in this form. Never write read-only
      // fields, server-supplied flags or untouched defaults back to the API.
      const changes = buildBrandingPatch(branding, baseline.current)
      if (!Object.keys(changes).length) {
        toast.addToast('No changes to save.', 'info')
        return
      }
      await brandingAPI.update(workspaceId, changes)
      // Refetch rather than merge the PUT response: PUT selects READABLE_FIELDS,
      // which deliberately excludes secrets, so it carries no has_* flags at all.
      // Only GET reports whether a key is now stored.
      const refreshed = await loadBranding()
      // Secrets are write-only, so the inputs must not keep showing what was just
      // typed - otherwise a saved key looks unsaved, and a cleared field goes on
      // warning that it is about to be removed after it already has been.
      // Blanking them lets the freshly-loaded has_* flags render "saved" state.
      setBranding((prev) => ({
        ...prev,
        sendgrid_api_key: '',
        resend_api_key: '',
        ses_access_key: '',
        ses_secret_key: '',
        twilio_auth_token: '',
      }))
      loadProviderStatus()
      toast.addToast(refreshed ? 'Settings saved.' : 'Settings saved, but could not reload. Retry loading before editing.', refreshed ? 'success' : 'warning')
    } catch (error) {
      console.error('Failed to update branding:', error)
      // Every other page unwraps this; Settings flattened "sender domain not
      // verified" - the most actionable failure on this form - into a generic.
      toast.addToast(settingsError(error, 'Failed to update branding'), 'error')
    } finally {
      saveLock.current = false
      setLoading(false)
    }
  }

  async function testProvider() {
    if (!canManage || saveLock.current || testSending) return
    setTestSending(true)
    try {
      const { data } = await brandingAPI.testProvider(workspaceId)
      toast.addToast(data.message || 'Test email sent!', 'success')
    } catch (err) {
      const msg = settingsError(err, 'Provider test failed')
      toast.addToast(msg, 'error')
    } finally {
      setTestSending(false)
    }
  }

  async function createAutomation() {
    if (!newAutomation.name.trim()) {
      toast.addToast('Please enter automation name', 'warning')
      return
    }
    setLoading(true)
    try {
      await automationsAPI.create(workspaceId, {
        ...newAutomation,
        trigger_config: {},
        action_config: {},
      })
      setNewAutomation({
        name: '',
        trigger_type: 'subscriber_joined',
        action_type: 'send_email',
      })
      setShowNewAutomation(false)
      await loadAutomations()
      toast.addToast('Automation created successfully!', 'success')
    } catch (error) {
      console.error('Failed to create automation:', error)
      toast.addToast('Failed to create automation', 'error')
    } finally {
      setLoading(false)
    }
  }

  const brandingTab = activeTab === 'branding' || (SMS_ENABLED && activeTab === 'sms')

  return (
    <div className="max-w-6xl mx-auto">
      <header className="mb-7 border-b border-neutral-200 pb-5">
        <p className="text-xs font-semibold uppercase tracking-widest text-brutal-muted mb-2">Workspace</p>
        <h2 className="text-4xl font-heading tracking-tight leading-none">Settings</h2>
        <p className="text-sm text-brutal-muted mt-2">Manage your identity, sending providers, security and team.</p>
      </header>

      {/* Tabs */}
      <nav aria-label="Settings sections" className="flex gap-2 border-b border-neutral-200 overflow-x-auto mb-7">
        {['branding', ...(SMS_ENABLED ? ['sms'] : []), 'automations', 'security', ...(canManage ? ['team'] : [])].map(function(tab) {
          return <button key={tab} type="button" aria-current={activeTab === tab ? 'page' : undefined}
            disabled={loading || testSending} onClick={function() { setActiveTab(tab) }}
            className={'shrink-0 px-3 sm:px-5 py-3 font-semibold text-sm border-b-2 transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-brutal-green ' + (activeTab === tab ? 'border-brutal-green text-brutal-fg' : 'border-transparent text-brutal-muted hover:text-brutal-fg')}>
            {tab === 'branding' ? 'Branding' : tab === 'sms' ? 'SMS' : tab === 'automations' ? 'Automations' : tab === 'security' ? 'Security' : 'Team'}
          </button>
        })}
      </nav>

      {/* Only Branding and SMS render out of `branding`; the other tabs load
          independently, so a branding failure must not blank them. */}
      {brandingTab && workspaceId && pageLoading && <LoadingState label="Loading settings" />}

      {brandingTab && !brandingLoaded && !(workspaceId && pageLoading) && (
        <div className="border-3 border-brutal-fg bg-brutal-red/10 p-6 space-y-3">
          <p className="text-sm font-bold">Could not load your settings</p>
          <p className="text-xs text-brutal-muted">{brandingError || 'No workspace is selected for this session.'}</p>
          <p className="text-xs text-brutal-muted">
            The form stays hidden on purpose. It would show defaults rather than your
            saved values, and saving those would overwrite your sending configuration.
          </p>
          <Btn variant="primary" size="md" disabled={!workspaceId || pageLoading} onClick={() => { setPageLoading(true); loadBranding() }}>
            Try again
          </Btn>
        </div>
      )}

      {!canManage && brandingTab && brandingLoaded && <p className="text-sm text-brutal-muted mb-4">Only workspace owners can change sending settings.</p>}

      {/* Branding Tab */}
      {activeTab === 'branding' && brandingLoaded && (
        <fieldset disabled={!canManage || loading || testSending} className="space-y-6 min-w-0">
          <div className="border border-neutral-200 bg-white p-4 sm:p-7">
            <h3 className="font-heading text-2xl uppercase tracking-wide mb-6">Workspace Branding</h3>

            {/* Logo URL */}
            <div className="mb-5">
              <label className="block text-xs font-bold uppercase tracking-wider text-brutal-fg/60 mb-1.5">
                Logo URL
              </label>
              <input
                type="url"
                value={branding.logo_url || ''}
                onChange={(e) =>
                  setBranding({ ...branding, logo_url: e.target.value })
                }
                placeholder="https://..."
                className="w-full px-4 py-2.5 bg-brutal-bg border-3 border-brutal-fg text-sm focus:outline-none focus:bg-brutal-yellow/10 placeholder:text-brutal-muted"
              />
              {branding.logo_url && (
                <img
                  src={branding.logo_url}
                  alt="Logo preview"
                  className="mt-2 h-16 border border-brutal-fg"
                  onError={() => console.error('Logo failed to load')}
                />
              )}
            </div>

            {/* Sender Name */}
            <div className="mb-5">
              <label className="block text-xs font-bold uppercase tracking-wider text-brutal-fg/60 mb-1.5">
                Sender Name (for emails)
              </label>
              <input
                type="text"
                value={branding.sender_name || ''}
                onChange={(e) =>
                  setBranding({ ...branding, sender_name: e.target.value })
                }
                placeholder="e.g., My Newsletter"
                className="w-full px-4 py-2.5 bg-brutal-bg border-3 border-brutal-fg text-sm focus:outline-none focus:bg-brutal-yellow/10 placeholder:text-brutal-muted"
              />
            </div>

            {/* Sender Email */}
            <div className="mb-5">
              <label className="block text-xs font-bold uppercase tracking-wider text-brutal-fg/60 mb-1.5">
                Sender Email (from address)
              </label>
              <input
                type="email"
                value={branding.sender_email || ''}
                onChange={(e) =>
                  setBranding({ ...branding, sender_email: e.target.value })
                }
                placeholder="noreply@example.com"
                className="w-full px-4 py-2.5 bg-brutal-bg border-3 border-brutal-fg text-sm focus:outline-none focus:bg-brutal-yellow/10 placeholder:text-brutal-muted"
              />
            </div>

            {/*
              The Custom Domain input was here. Removed because nothing read the
              value: it did not affect sending, tracking links, or the public
              archive, and the hint underneath told people to configure a DNS
              CNAME that would have gone nowhere.

              The column and the branding allowlist entry are deliberately kept,
              so anything already saved survives if custom domains are built.
              See newsletter-core migration 060.
            */}

            {/* Email Provider */}
            <div className="mb-6 border-t border-brutal-fg pt-6">
              <h4 className="font-heading text-lg uppercase tracking-wide mb-4">Email Provider</h4>

              <div className="mb-5">
                <label className="block text-xs font-bold uppercase tracking-wider text-brutal-fg/60 mb-1.5">
                  Provider
                </label>
                <select
                  value={branding.email_provider || 'sendgrid'}
                  onChange={(e) =>
                    setBranding({ ...branding, email_provider: e.target.value })
                  }
                  className="w-full sm:w-64 px-4 py-2.5 bg-brutal-bg border-3 border-brutal-fg text-sm font-bold focus:outline-none"
                >
                  <option value="sendgrid">SendGrid (bring your own API key)</option>
                  <option value="ses">Amazon SES ($1/10K emails)</option>
                  <option value="resend">Resend (free tier: 3K/month)</option>
                </select>
                <p className="text-xs font-bold text-brutal-muted mt-1.5 uppercase tracking-wider">
                  {branding.email_provider === 'ses'
                    ? 'Amazon SES costs ~$1 per 10,000 emails sent // requires AWS credentials below'
                    : branding.email_provider === 'resend'
                    ? 'Resend free tier: 3,000 emails/month // then $0.001/email. Sign up at resend.com.'
                    : 'SendGrid free tier: 100 emails/day // requires a SendGrid API key below. Sign up at sendgrid.com.'}
                </p>
              </div>

              {/* Provider Status */}
              {providerStatusLoading ? (
                <div className="mb-5 border-2 border-brutal-fg/20 p-3 animate-pulse">
                  <div className="h-4 bg-brutal-fg/10 w-24 mb-2" />
                  <div className="h-3 bg-brutal-fg/10 w-48" />
                </div>
              ) : providerStatus && (
                <div className={`mb-5 border-2 p-3 ${providerStatus.configured && providerStatus.key_valid !== false ? 'border-brutal-green bg-brutal-green/5' : 'border-brutal-red bg-brutal-red/5'}`}>
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className={`text-xs font-bold uppercase tracking-wider ${providerStatus.configured && providerStatus.key_valid !== false ? 'text-brutal-green' : 'text-brutal-red'}`}>
                      {providerStatus.configured && providerStatus.key_valid !== false ? '✓ Connected' : '✗ Not Connected'}
                    </span>
                    <button
                      onClick={loadProviderStatus}
                      className="ml-auto text-[8px] font-bold uppercase tracking-wider text-brutal-muted hover:text-brutal-fg transition"
                      title="Refresh status"
                    >
                      ↻ Refresh
                    </button>
                  </div>
                  <p className="text-[10px] text-brutal-fg/70">{providerStatus.details}</p>
                  {providerStatus.missing_fields?.length > 0 && (
                    <p className="text-[9px] text-brutal-red font-bold mt-1 uppercase tracking-wider">
                      Missing: {providerStatus.missing_fields.join(', ')}
                    </p>
                  )}
                  {providerStatus.key_valid === true && (
                    <div className="flex items-center gap-2 mt-1.5">
                      <span className="text-[9px] text-brutal-green font-bold uppercase tracking-wider">🔑 Key Valid</span>
                    </div>
                  )}
                </div>
              )}

              {branding.email_provider === 'sendgrid' && (
                <ProviderKeyField
                  label="SendGrid API Key"
                  placeholder="SG.xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                  hint="Create a SendGrid account at sendgrid.com, then generate a Restricted Access key with only the Mail Send permission enabled. Free tier: 100 emails/day."
                  value={branding.sendgrid_api_key}
                  saved={branding.has_sendgrid_api_key}
                  onChange={(v) => setBranding({ ...branding, sendgrid_api_key: v })}
                />
              )}

              {branding.email_provider === 'resend' && (
                <div className="border border-brutal-fg bg-brutal-yellow/20 p-4 mb-5">
                  <p className="text-xs font-bold uppercase tracking-wider mb-2">📋 Resend Setup (takes ~5 minutes)</p>
                  <ol className="text-sm text-brutal-fg/80 space-y-1 list-decimal list-inside">
                    <li>Create an account at <a href="https://resend.com" target="_blank" rel="noopener" className="underline font-bold">resend.com</a> (free tier: 3,000 emails/month)</li>
                    <li>Add and verify your domain in the Resend dashboard</li>
                    <li>Create an API key with <strong>Sending access</strong> only (starts with <strong>re_</strong>)</li>
                    <li>Paste the API key below and click <strong>Save Branding</strong></li>
                  </ol>
                </div>
              )}

              {branding.email_provider === 'sendgrid' && (
                <div className="border border-brutal-fg bg-brutal-yellow/20 p-4 mb-5">
                  <p className="text-xs font-bold uppercase tracking-wider mb-2">📋 SendGrid Setup (takes ~5 minutes)</p>
                  <ol className="text-sm text-brutal-fg/80 space-y-1 list-decimal list-inside">
                    <li>Sign up at <a href="https://sendgrid.com" target="_blank" rel="noopener" className="underline font-bold">sendgrid.com</a> (free tier: 100 emails/day)</li>
                    <li>Go to Settings → API Keys → Create API Key</li>
                    <li>Choose <strong>Restricted Access</strong>, enable only <strong>Mail Send</strong>, and copy the key (starts with <strong>SG.</strong>)</li>
                    <li>Verify a sender email in SendGrid → Settings → Sender Authentication</li>
                    <li>Paste the API key above and click <strong>Save Branding</strong></li>
                  </ol>
                </div>
              )}

              {branding.email_provider === 'ses' && (
                <>
                  {/* AWS Setup Instructions */}
                  <div className="border border-brutal-fg bg-brutal-yellow/20 p-4 mb-5">
                    <p className="text-xs font-bold uppercase tracking-wider mb-2">
                      📋 AWS Setup Instructions (takes ~10 minutes)
                    </p>
                    <ol className="text-sm text-brutal-fg/80 space-y-1 list-decimal list-inside">
                      <li>Create an AWS account at <a href="https://aws.amazon.com" target="_blank" rel="noopener" className="underline font-bold">aws.amazon.com</a></li>
                      <li>Go to IAM → Users → Create a new user with <strong>Programmatic access</strong></li>
                      <li>Attach an inline policy allowing only <strong>ses:SendEmail</strong> and <strong>ses:SendRawEmail</strong>, not <strong>AmazonSESFullAccess</strong></li>
                      <li>Copy the <strong>Access Key ID</strong> and <strong>Secret Access Key</strong></li>
                      <li>Go to SES → Verified Identities → verify your sending email</li>
                      <li>Paste the keys below and save</li>
                    </ol>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-5 mb-5">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-brutal-fg/60 mb-1.5">
                        AWS Access Key ID
                      </label>
                      <div className="flex gap-2">
                        <input
                          type={showAccessKey ? 'text' : 'password'}
                          value={branding.ses_access_key || ''}
                          onChange={(e) =>
                            setBranding({ ...branding, ses_access_key: e.target.value })
                          }
                          placeholder="AKIA..."
                          className="flex-1 px-4 py-2.5 bg-brutal-bg border-3 border-brutal-fg text-sm font-mono focus:outline-none focus:bg-brutal-yellow/10 placeholder:text-brutal-muted"
                        />
                        <button
                          type="button"
                          onClick={() => setShowAccessKey(!showAccessKey)}
                          className="px-3 border-3 border-brutal-fg bg-white hover:bg-brutal-yellow transition"
                          aria-label={showAccessKey ? 'Hide key' : 'Show key'}
                        >
                          {showAccessKey ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-brutal-fg/60 mb-1.5">
                        AWS Secret Access Key
                      </label>
                      <div className="flex gap-2">
                        <input
                          type={showSecretKey ? 'text' : 'password'}
                          value={branding.ses_secret_key || ''}
                          onChange={(e) =>
                            setBranding({ ...branding, ses_secret_key: e.target.value })
                          }
                          placeholder="••••••••"
                          className="flex-1 px-4 py-2.5 bg-brutal-bg border-3 border-brutal-fg text-sm font-mono focus:outline-none focus:bg-brutal-yellow/10 placeholder:text-brutal-muted"
                        />
                        <button
                          type="button"
                          onClick={() => setShowSecretKey(!showSecretKey)}
                          className="px-3 border-3 border-brutal-fg bg-white hover:bg-brutal-yellow transition"
                          aria-label={showSecretKey ? 'Hide key' : 'Show key'}
                        >
                          {showSecretKey ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-5 mb-5">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-brutal-fg/60 mb-1.5">
                        SES Region
                      </label>
                      <select
                        value={branding.ses_region || 'us-east-1'}
                        onChange={(e) =>
                          setBranding({ ...branding, ses_region: e.target.value })
                        }
                        className="w-full px-4 py-2.5 bg-brutal-bg border-3 border-brutal-fg text-sm font-bold focus:outline-none"
                      >
                        <option value="us-east-1">US East (N. Virginia)</option>
                        <option value="us-west-2">US West (Oregon)</option>
                        <option value="eu-west-1">EU (Ireland)</option>
                        <option value="eu-central-1">EU (Frankfurt)</option>
                        <option value="ap-southeast-1">Asia Pacific (Singapore)</option>
                        <option value="ap-northeast-1">Asia Pacific (Tokyo)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-brutal-fg/60 mb-1.5">
                        SES Verified From Email
                      </label>
                      <input
                        type="email"
                        value={branding.ses_from_email || ''}
                        onChange={(e) =>
                          setBranding({ ...branding, ses_from_email: e.target.value })
                        }
                        placeholder="noreply@yourdomain.com"
                        className="w-full px-4 py-2.5 bg-brutal-bg border-3 border-brutal-fg text-sm focus:outline-none focus:bg-brutal-yellow/10 placeholder:text-brutal-muted"
                      />
                      <p className="text-xs font-bold text-brutal-muted mt-1">
                        Must be verified in AWS SES console
                      </p>
                    </div>
                  </div>
                </>
              )}

              {/* Resend API key field */}
              {branding.email_provider === 'resend' && (
                <ProviderKeyField
                  label="Resend API Key"
                  placeholder="re_..."
                  hint="A Sending access key is enough, and is the safer choice. Leave this empty to send through the shared platform account."
                  value={branding.resend_api_key}
                  saved={branding.has_resend_api_key}
                  onChange={(v) => setBranding({ ...branding, resend_api_key: v })}
                />
              )}
            </div>

            {/* Brand Colors */}
            {/* One column on a phone: two side by side left each swatch plus its
                hex field about 150px, which the 12-unit swatch and the hex text
                do not fit into, so the secondary field ran off the edge. */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-6">
              {['primary', 'secondary'].map((color) => (
                <div key={color}>
                  <label className="block text-xs font-bold uppercase tracking-wider text-brutal-fg/60 mb-1.5">
                    {color === 'primary' ? 'Primary Color' : 'Secondary Color'}
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="color"
                      value={branding.brand_colors[color]}
                      onChange={(e) =>
                        setBranding({
                          ...branding,
                          brand_colors: {
                            ...branding.brand_colors,
                            [color]: e.target.value,
                          },
                        })
                      }
                      className="w-12 h-10 shrink-0 border-3 border-brutal-fg cursor-pointer"
                    />
                    <input
                      type="text"
                      value={branding.brand_colors[color]}
                      onChange={(e) =>
                        setBranding({
                          ...branding,
                          brand_colors: {
                            ...branding.brand_colors,
                            [color]: e.target.value,
                          },
                        })
                      }
                      size={1}
                      className="flex-1 min-w-0 px-4 py-2.5 bg-brutal-bg border-3 border-brutal-fg font-mono text-sm focus:outline-none focus:bg-brutal-yellow/10"
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Btn
                variant="primary"
                size="lg"
                onClick={saveBranding}
                disabled={loading}
                loading={loading}
              >
                {loading ? 'Saving...' : 'Save Branding'}
              </Btn>
              <Btn
                variant="secondary"
                size="lg"
                onClick={testProvider}
                disabled={testSending}
                loading={testSending}
              >
                {testSending ? 'Testing...' : 'Test Provider'}
              </Btn>
            </div>
          </div>
        </fieldset>
      )}

      {/* SMS Tab */}
      {SMS_ENABLED && activeTab === 'sms' && brandingLoaded && (
        <div className="space-y-8">
          <div className="border border-neutral-200 bg-white p-4 sm:p-7">
            <h3 className="font-heading text-2xl uppercase tracking-wide mb-6">SMS Provider</h3>
            <p className="text-xs font-bold text-brutal-muted uppercase tracking-wider mb-6">
              Connect a Twilio account to send SMS campaigns. Sending also requires 10DLC
              registration with the carriers, which is done through Twilio.
            </p>

            {/*
              Checked, not assumed.
              The Resend equivalent reported green three times while every send
              was being rejected: the key was present, then the key was valid,
              then the sender address was set - and the domain was unverified all
              along. So this asks Twilio whether this specific number can actually
              send a text, and says plainly what it did not check.
            */}
            <div className="mb-6">
              <Btn variant="secondary" size="sm" onClick={checkSmsStatus} loading={smsStatusLoading}>
                {smsStatus ? 'Re-check connection' : 'Check connection'}
              </Btn>
              {smsStatus && (
                <div
                  className={`mt-3 border-3 border-brutal-fg p-3 text-xs font-bold ${
                    smsStatus.sender_usable ? 'bg-brutal-green text-white' : 'bg-brutal-yellow text-brutal-fg'
                  }`}
                >
                  <p className="uppercase tracking-wider mb-1">
                    {smsStatus.sender_usable ? 'Connected' : 'Not ready'}
                  </p>
                  <p className="font-normal normal-case">{smsStatus.details}</p>
                  {smsStatus.missing_fields?.length > 0 && (
                    <p className="font-normal normal-case mt-1">
                      Missing: {smsStatus.missing_fields.join(', ')}
                    </p>
                  )}
                  {!smsStatus.feature_enabled && (
                    <p className="font-normal normal-case mt-1">
                      SMS sending is switched off platform-wide, so nothing will send yet even once this is green.
                    </p>
                  )}
                </div>
              )}
            </div>

            <div className="space-y-5 max-w-md">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-brutal-fg/60 mb-1.5">Twilio Account SID</label>
                <input
                  type="text"
                  value={branding.twilio_account_sid || ''}
                  onChange={e => setBranding({ ...branding, twilio_account_sid: e.target.value })}
                  placeholder="ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                  className="w-full px-4 py-2.5 bg-brutal-bg border-3 border-brutal-fg text-sm font-mono focus:outline-none focus:bg-brutal-yellow/10"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-brutal-fg/60 mb-1.5">Twilio Auth Token</label>
                <div className="relative">
                  <input
                    type={showSecretKey ? 'text' : 'password'}
                    value={branding.twilio_auth_token || ''}
                    onChange={e => setBranding({ ...branding, twilio_auth_token: e.target.value })}
                    placeholder="xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                    className="w-full px-4 py-2.5 bg-brutal-bg border-3 border-brutal-fg text-sm font-mono pr-10 focus:outline-none focus:bg-brutal-yellow/10"
                  />
                  <button onClick={() => setShowSecretKey(!showSecretKey)} className="absolute right-2 top-1/2 -translate-y-1/2 p-1 hover:opacity-60" aria-label={showSecretKey ? 'Hide' : 'Show'}>
                    {showSecretKey ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-brutal-fg/60 mb-1.5">Twilio Phone Number</label>
                <input
                  type="text"
                  value={branding.twilio_phone_number || ''}
                  onChange={e => setBranding({ ...branding, twilio_phone_number: e.target.value })}
                  placeholder="+15125550199"
                  className="w-full px-4 py-2.5 bg-brutal-bg border-3 border-brutal-fg text-sm font-mono focus:outline-none focus:bg-brutal-yellow/10"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <Btn variant="primary" size="md" onClick={saveBranding} loading={loading}>
                  Save SMS Settings
                </Btn>
                {branding.twilio_account_sid && branding.twilio_auth_token && branding.twilio_phone_number && (
                  <Btn variant="secondary" size="md" onClick={async () => {
                    const token = getAuthToken()
                    setTestSending(true)
                    try {
                      const res = await fetch(
                        `${import.meta.env.VITE_API_URL || 'https://newsletter-core.vercel.app'}/api/clients/${workspaceId}/sms/test`,
                        {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                          body: JSON.stringify({ to: branding.twilio_phone_number }),
                        }
                      )
                      const data = await res.json()
                      if (res.ok) toast.addToast('Test SMS sent! Check your phone.', 'success')
                      else toast.addToast(data.error || 'Failed to send test', 'error')
                    } catch { toast.addToast('Failed to send test', 'error') }
                    finally { setTestSending(false) }
                  }} loading={testSending}>
                    Send Test SMS
                  </Btn>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Automations Tab */}
      {activeTab === 'automations' && <div className="space-y-8">
          <div>
            <h3 className="font-heading text-2xl uppercase tracking-wide mb-1">Smart Automations</h3>
            <p className="text-xs font-bold text-brutal-muted uppercase tracking-wider">Toggle on. They just work. Toggle off anytime.</p>
          </div>

          {/* Pre-built automation toggle cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {[
              {
                id: 'confirm-remind',
                icon: '📬',
                title: 'Confirm & Remind',
                desc: 'Reminds unconfirmed subscribers after 48 hours. Removes them after 7 days.',
                status: 'Keeps your list clean automatically.',
              },
              {
                id: 'auto-clean',
                icon: '🧹',
                title: 'Auto-Clean Cold Subs',
                desc: 'Moves cold subscribers (60+ days) to a Cold Leads list. Removes after 90 days.',
                status: 'Improves deliverability by removing dead addresses.',
              },
              {
                id: 'smart-tags',
                icon: '🏷️',
                title: 'Smart Auto-Tagging',
                desc: 'Labels subscribers as engaged, clicker, slipping, mobile, weekend-reader.',
                status: 'Builds segments without lifting a finger.',
              },
              {
                id: 'welcome-drip',
                icon: '👋',
                title: 'Welcome Drip',
                desc: 'Sends 3 emails over 7 days to new subscribers. Pre-written, ready to go.',
                status: '3× higher open rates than regular campaigns.',
              },
              {
                id: 'weekly-report',
                icon: '📊',
                title: 'Weekly List Health Report',
                desc: 'Every Monday at 8am, get a summary of list health + actionable tips.',
                status: 'Catch problems before they hurt your deliverability.',
              },
              {
                id: 're-engagement',
                icon: '🔄',
                title: 'Re-Engagement Rescue',
                desc: 'When subscribers go quiet, sends win-back emails to bring them back.',
                status: 'Coming soon.',
                disabled: true,
              },
            ].map((auto) => (
              <div key={auto.id} className={`border-3 border-brutal-fg bg-white p-5 flex flex-col ${auto.disabled ? 'opacity-50' : 'hover:shadow-brutal transition'}`}>
                <div className="flex items-start gap-3 mb-3">
                  <span className="text-2xl shrink-0">{auto.icon}</span>
                  <div>
                    <h4 className="font-heading text-lg uppercase tracking-wide leading-none">{auto.title}</h4>
                    <p className="text-xs text-brutal-muted mt-1 leading-relaxed">{auto.desc}</p>
                  </div>
                </div>
                <p className="text-[10px] font-bold text-brutal-fg/60 uppercase tracking-wider mb-3">{auto.status}</p>
                <div className="mt-auto pt-3 border-t border-brutal-fg/20 flex items-center justify-between">
                  <span className={`text-xs font-bold uppercase tracking-wider ${auto.disabled ? 'text-brutal-muted' : 'text-brutal-green'}`}>
                    {auto.disabled ? '⏳ Coming Soon' : '✅ Active, runs daily'}
                  </span>
                  {auto.id === 'smart-tags' && (
                    <button
                      onClick={runSmartTagsNow}
                      disabled={smartTagsRunning}
                      className="px-2 py-1 border-2 border-brutal-fg bg-brutal-yellow text-[10px] font-bold uppercase tracking-wider hover:shadow-brutal transition disabled:opacity-50"
                    >
                      {smartTagsRunning ? 'Running...' : 'Run Now'}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Smart Tags History */}
          <div className="border-3 border-brutal-fg bg-white p-5">
            <h4 className="font-heading text-lg uppercase tracking-wide mb-3">🏷️ Auto-Tags Applied</h4>
            {smartTagsLoading ? (
              <p className="text-xs text-brutal-muted font-bold">Loading tags...</p>
            ) : smartTags.length === 0 ? (
              <p className="text-xs text-brutal-muted font-bold">No auto-tags applied yet. Tags appear after smart tagging runs.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {smartTags.map((t) => (
                  <div key={t.tag} className="px-3 py-1.5 border-2 border-brutal-fg bg-brutal-yellow/20 text-xs font-bold flex items-center gap-2">
                    <span>{t.tag}</span>
                    <span className="text-brutal-muted text-[10px]">×{t.count}</span>
                    {t.lastApplied && <span className="text-brutal-muted text-[9px]">last {new Date(t.lastApplied).toLocaleDateString()}</span>}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Auto-Clean Activity Log */}
          <div className="border-3 border-brutal-fg bg-white p-5">
            <h4 className="font-heading text-lg uppercase tracking-wide mb-3">🧹 Auto-Clean Activity</h4>
            {activityLogLoading ? (
              <p className="text-xs text-brutal-muted font-bold">Loading activity...</p>
            ) : activityLog.length === 0 ? (
              <p className="text-xs text-brutal-muted font-bold">No auto-clean activity yet. Runs daily at 2am.</p>
            ) : (
              <div className="space-y-3">
                {activityLog.map((run, i) => (
                  <div key={i} className="border-l-3 border-brutal-fg pl-3 py-1">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-bold">{new Date(run.timestamp).toLocaleDateString()} {new Date(run.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      <span className="text-brutal-green font-bold">🗑️ {run.deleted} deleted</span>
                    </div>
                    {run.details?.length > 0 && (
                      <p className="text-[10px] text-brutal-muted mt-0.5">{run.details.join(', ')}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="border-t-3 border-brutal-fg pt-8">
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-heading text-2xl uppercase tracking-wide">Custom Automations</h3>
              <Btn
                variant="primary"
                size="md"
                onClick={() => setShowNewAutomation(!showNewAutomation)}
              >
                + New Automation
              </Btn>
            </div>

          {/* New Automation Form */}
          {showNewAutomation && (
            <div className="border border-neutral-200 bg-white p-4 sm:p-7 mb-8">
              <h4 className="font-heading text-xl uppercase tracking-wide mb-6">Create New Automation</h4>
              <div className="space-y-5">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-brutal-fg/60 mb-1.5">
                    Automation Name
                  </label>
                  <input
                    type="text"
                    value={newAutomation.name}
                    onChange={(e) =>
                      setNewAutomation({ ...newAutomation, name: e.target.value })
                    }
                    placeholder="e.g., Welcome Email"
                    className="w-full px-4 py-2.5 bg-brutal-bg border-3 border-brutal-fg text-sm focus:outline-none focus:bg-brutal-yellow/10 placeholder:text-brutal-muted"
                  />
                </div>

                <div className="grid grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-brutal-fg/60 mb-1.5">
                      When should this run?
                    </label>
                    <select
                      value={newAutomation.trigger_type}
                      onChange={(e) =>
                        setNewAutomation({
                          ...newAutomation,
                          trigger_type: e.target.value,
                        })
                      }
                      className="w-full px-4 py-2.5 bg-brutal-bg border-3 border-brutal-fg text-sm font-bold focus:outline-none"
                    >
                      <option value="subscriber_joined">When someone subscribes</option>
                      <option value="lead_magnet_claimed">When a lead magnet is downloaded</option>
                      <option value="location_change">When a subscriber moves locations</option>
                      <option value="custom_webhook">When an external app notifies us</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-brutal-fg/60 mb-1.5">
                      What should happen?
                    </label>
                    <select
                      value={newAutomation.action_type}
                      onChange={(e) =>
                        setNewAutomation({
                          ...newAutomation,
                          action_type: e.target.value,
                        })
                      }
                      className="w-full px-4 py-2.5 bg-brutal-bg border-3 border-brutal-fg text-sm font-bold focus:outline-none"
                    >
                      <option value="send_email">Send an email</option>
                      <option value="add_to_list">Add to a list</option>
                      <option value="send_notification">Send a notification</option>
                    </select>
                  </div>
                </div>

                <div className="flex gap-3">
                  <Btn
                    variant="primary"
                    size="md"
                    onClick={createAutomation}
                    disabled={loading}
                    loading={loading}
                  >
                    {loading ? 'Creating...' : 'Create Automation'}
                  </Btn>
                  <Btn
                    variant="secondary"
                    size="md"
                    onClick={() => setShowNewAutomation(false)}
                  >
                    Cancel
                  </Btn>
                </div>
              </div>
            </div>
          )}

          {/* Automations List */}
          <div className="space-y-4">
            {automations.length === 0 ? (
              <div className="border border-neutral-200 bg-white p-4 sm:p-7 text-center">
                <p className="font-bold text-brutal-muted uppercase tracking-wider text-sm">No automations yet. Create one to get started!</p>
              </div>
            ) : (
              automations.map((auto) => (
                <div
                  key={auto.id}
                  className="border-3 border-brutal-fg bg-white p-5"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="font-heading text-lg uppercase tracking-wide">{auto.name}</h4>
                      <p className="text-sm text-brutal-muted mt-1">
                        {auto.trigger_type} → {auto.action_type}
                      </p>
                      {auto.description && (
                        <p className="text-sm text-brutal-muted mt-1">
                          {auto.description}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-xs font-bold px-2 py-1 border border-brutal-fg ${
                          auto.is_active
                            ? 'bg-brutal-green text-white'
                            : 'bg-brutal-bg text-brutal-muted'
                        }`}
                      >
                        {auto.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>}

      {/* Security Tab */}
      {activeTab === 'security' && <div className="space-y-8">

        {/* Two-Factor Authentication */}
        <div className="border border-neutral-200 bg-white p-4 sm:p-6">
          <div className="flex items-center gap-3 mb-4">
            <ShieldCheck size={20} className="text-brutal-green" />
            <h3 className="font-heading text-xl uppercase tracking-wide">Two-Factor Authentication</h3>
          </div>

          {totpEnabled === null && <div role="status" className="text-sm text-brutal-muted">
            {totpStatusLoading ? 'Checking account security…' : totpStatusError || 'Account security status not yet loaded.'}
            {!totpStatusLoading && <Btn variant="secondary" size="sm" className="ml-3" onClick={loadTotpStatus}>Check status</Btn>}
          </div>}
          {!totpSettingUp && totpEnabled === false && <div>
            <p className="text-xs text-brutal-fg/70 leading-relaxed mb-4">
              Add an extra layer of security to your account. Once enabled, you will need a code from your authenticator app to sign in.
            </p>
            <Btn variant="primary" size="sm" onClick={async function() {
              setTotpSettingUp(true)
              try {
                var token = getAuthToken()
                var base = import.meta.env.VITE_API_URL || 'https://newsletter-core.vercel.app'
                var res = await fetch(base + '/api/auth/totp/setup', {
                  method: 'POST',
                  headers: { Authorization: 'Bearer ' + token },
                })
                var data = await res.json()
                if (!res.ok || !data.secret || !data.uri) {
                  if (res.status === 409) await loadTotpStatus()
                  throw new Error('Setup failed')
                }
                setTotpSecret(data.secret)
                setTotpQrUri(data.uri)
              } catch(e) {
                toast.addToast('Failed to start 2FA setup', 'error')
                setTotpSettingUp(false)
              }
            }}>Set Up Two-Factor Auth</Btn>
          </div>}

          {totpSettingUp && totpEnabled === false && <div>
            <p className="text-xs text-brutal-fg/70 leading-relaxed mb-4">
              Scan this QR code with your authenticator app (Google Authenticator, 1Password, Authy, etc.):
            </p>
            {/*
              Generated in this browser. This was an <img> pointing at
              api.qrserver.com with the otpauth URI in the query string - which
              means the shared TOTP secret was sent to a third party and written to
              their logs every time anyone enabled 2FA. Whoever holds that secret
              can produce the user's codes forever.
            */}
            <div className="border-3 border-brutal-fg bg-white p-4 inline-block mb-4">
              <div className="w-48 h-48 bg-brutal-surface flex items-center justify-center">
                {totpQrDataUrl
                  ? <img src={totpQrDataUrl} alt="QR code for authenticator app" className="w-48 h-48" />
                  : <p className="text-[10px] text-brutal-muted font-bold uppercase tracking-wider text-center px-3">
                      Could not draw the QR code. Use the manual entry key below.
                    </p>}
              </div>
            </div>
            <p className="text-[10px] text-brutal-muted font-bold mb-4">
              Can not scan? Manual entry key: <code className="bg-brutal-surface px-1">{totpSecret}</code>
            </p>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-brutal-fg/60 mb-1.5">Enter the 6-digit code from your app</label>
              <div className="flex gap-3">
                <input type="text" value={totpCode} onChange={function(e) { setTotpCode(e.target.value) }}
                  className="w-32 bg-white border-3 border-brutal-fg px-4 py-2.5 text-lg font-mono tracking-widest text-center focus:outline-none focus:bg-brutal-yellow/10 transition"
                  placeholder="000000" maxLength={6} />
                <Btn variant="primary" size="md" loading={totpEnabling}
                  disabled={!totpSecret || !/^\d{6}$/.test(totpCode)}
                  onClick={async function() {
                    setTotpEnabling(true)
                    try {
                      var token = getAuthToken()
                      var base = import.meta.env.VITE_API_URL || 'https://newsletter-core.vercel.app'
                      var res = await fetch(base + '/api/auth/totp/enable', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
                        body: JSON.stringify({ secret: totpSecret, code: totpCode }),
                      })
                      var data = await res.json()
                      if (!res.ok) {
                        if (res.status === 409) await loadTotpStatus()
                        toast.addToast(data.error && data.error.message || 'Invalid code', 'error')
                        return
                      }
                      setTotpEnabled(true)
                      setTotpSettingUp(false)
                      setTotpSecret('')
                      setTotpQrUri('')
                      setTotpCode('')
                      setTotpRecoveryCodes(data.recovery_codes || [])
                      toast.addToast('Two-factor authentication enabled', 'success')
                    } catch(e) {
                      toast.addToast('Failed to enable 2FA', 'error')
                    } finally {
                      setTotpEnabling(false)
                    }
                  }}>Verify and Enable</Btn>
              </div>
            </div>
          </div>}

          {totpEnabled && <div>
            <div className="flex items-center gap-2 text-brutal-green mb-3">
              <ShieldCheck size={18} />
              <span className="text-xs font-bold uppercase tracking-wider">Two-factor authentication is active</span>
            </div>
            {totpRecoveryCodes.length > 0 && <div className="border-3 border-brutal-fg bg-brutal-yellow p-4">
              <p className="text-xs font-bold uppercase tracking-wider mb-2">Recovery Codes</p>
              <p className="text-[10px] text-brutal-fg/70 mb-3">Save these in a secure place. Each code can be used once if you lose access to your authenticator app.</p>
              <div className="font-mono text-sm space-y-1">
                {totpRecoveryCodes.map(function(code, i) {
                  return <div key={i} className="flex items-center gap-2">
                    <span className="w-6 text-right text-[10px] text-brutal-muted">{i + 1}.</span>
                    <code className="bg-white px-2 py-0.5 border border-brutal-fg">{code}</code>
                  </div>
                })}
              </div>
              <Btn variant="secondary" size="sm" className="mt-3"
                icon={totpCopied ? <Check size={12} /> : <Copy size={12} />}
                onClick={function() {
                  navigator.clipboard.writeText(totpRecoveryCodes.join('\n'))
                  setTotpCopied(true)
                  setTimeout(function() { setTotpCopied(false) }, 2000)
                  toast.addToast('Recovery codes copied', 'success')
                }}>{totpCopied ? 'Copied!' : 'Copy Codes'}</Btn>
            </div>}
          </div>}
        </div>

        {/* Security Activity */}
        {canManage && <div className="border border-neutral-200 bg-white p-4 sm:p-6">
          <div className="flex items-center gap-3 mb-4">
            <ShieldCheck size={20} className="text-brutal-green" />
            <h3 className="font-heading text-xl uppercase tracking-wide">Security Activity</h3>
          </div>
          <p className="text-[10px] text-brutal-muted mb-4 uppercase tracking-wider font-bold">
            Sign-ins, exports, imports, deletions, credential and team changes.
          </p>
          {auditLogLoading && <p className="text-xs text-brutal-muted">Loading...</p>}
          {!auditLogLoading && auditLogs.length === 0 && <p className="text-xs text-brutal-muted">No activity recorded yet.</p>}
          {!auditLogLoading && auditLogs.length > 0 && <div className="space-y-2">
            {auditLogs.slice(0, 10).map(function(log) {
              const sensitive = SENSITIVE_ACTIONS.has(log.action)
              return <div key={log.id} className={`border-3 border-brutal-fg p-3 flex items-start justify-between ${sensitive ? 'bg-brutal-yellow/15' : 'bg-brutal-bg'}`}>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider">{describeAudit(log)}</p>
                  <p className="text-[10px] text-brutal-muted mt-0.5">
                    {new Date(log.created_at).toLocaleString()} {'·'} {log.ip_address || 'unknown IP'}
                  </p>
                </div>
              </div>
            })}
          </div>}
        </div>}

      </div>}

      {/* Team Tab */}
      {activeTab === 'team' && canManage && (
        <div className="space-y-8">
          <div className="border border-neutral-200 bg-white p-4 sm:p-7">
            <h3 className="font-heading text-2xl uppercase tracking-wide mb-6">Team Members</h3>
            <p className="text-xs text-brutal-muted mb-6">Invite people to manage this workspace. Each member gets their own login.</p>

            {teamLoading ? (
              <LoadingState label="Loading team" />
            ) : (
              <div className="space-y-4 mb-8">
                {team.length === 0 ? (
                  <p className="text-sm text-brutal-muted font-bold uppercase tracking-wider">No team members yet.</p>
                ) : team.map(function(m) {
                  // gap-3 + min-w-0 + truncate: a long address
                  // (benrod1+testteam@gmail.com) has no break opportunity, so
                  // the name column would not shrink and pushed the role badge
                  // out through the right edge of the card.
                  return <div key={m.id} className="flex items-center justify-between gap-3 border-3 border-brutal-fg p-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 shrink-0 border-2 border-brutal-fg bg-brutal-surface flex items-center justify-center text-xs font-bold uppercase">{m.email[0]}</div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold truncate" title={m.email}>{m.email}</p>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-brutal-muted">
                          {m.role} {!m.is_active ? '(inactive)' : ''} · {m.last_login_at ? `Last login ${new Date(m.last_login_at).toLocaleDateString()}` : 'Never logged in'}
                        </p>
                      </div>
                    </div>
                    <span className={`text-[10px] font-bold px-2 py-0.5 shrink-0 uppercase tracking-wider border-2 ${m.is_active ? 'border-brutal-green text-brutal-green bg-brutal-green/10' : 'border-brutal-fg/30 text-brutal-muted'}`}>{m.role}</span>
                  </div>
                })}
              </div>
            )}

            <div className="border-t-3 border-brutal-fg pt-6">
              <h4 className="font-heading text-lg uppercase tracking-wide mb-4">Invite Member</h4>
              <div className="grid sm:grid-cols-3 gap-4 mb-4">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-brutal-muted mb-1">Email</label>
                  <input type="email" value={inviteEmail} onChange={function(e) { setInviteEmail(e.target.value) }}
                    placeholder="colleague@example.com"
                    className="w-full px-3 py-2 bg-white border-3 border-brutal-fg text-sm focus:outline-none focus:bg-brutal-yellow/10" />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-brutal-muted mb-1">Password</label>
                  <input type="password" autoComplete="new-password" value={invitePassword} onChange={function(e) { setInvitePassword(e.target.value) }}
                    placeholder="Set a temporary password"
                    className="w-full px-3 py-2 bg-white border-3 border-brutal-fg text-sm focus:outline-none focus:bg-brutal-yellow/10" />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-brutal-muted mb-1">Role</label>
                  <select value={inviteRole} onChange={function(e) { setInviteRole(e.target.value) }}
                    className="w-full px-3 py-2 bg-white border-3 border-brutal-fg text-sm focus:outline-none">
                    <option value="editor">Editor</option>
                    <option value="viewer">Viewer</option>
                  </select>
                </div>
              </div>
              <Btn variant="primary" size="md" loading={inviting} disabled={!inviteEmail.trim() || !invitePassword.trim()}
                onClick={async function() {
                  setInviting(true)
                  try {
                    await usersAPI.create(workspaceId, { email: inviteEmail.trim(), password: invitePassword, role: inviteRole })
                    toast.addToast('Team member added!', 'success')
                    setInviteEmail(''); setInvitePassword(''); setInviteRole('editor')
                    const { data } = await usersAPI.list(workspaceId)
                    setTeam(data.users || [])
                  } catch (err) {
                    const apiErr = err?.response?.data?.error
                    toast.addToast(apiErr || 'Failed to add member', 'error')
                  } finally { setInviting(false) }
                }}>
                Add Member
              </Btn>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
import { brandAppearance } from '../lib/brand-profile'
import { useId } from 'react'
import { MapPin, Check, X } from 'lucide-react'

const noop = () => {}

/** The same presentation is used by embedded forms and the editor. The editor
 * passes preview=true and no submission handler; it never sends a request.
 */
export default function CaptureFormView({
  widget, placementStyle = null, preview = false, email = '', firstName = '', lastName = '', phone = '',
  analyticsConsent = false, setAnalyticsConsent = noop,
  allowTexts = false, smsConsent = false, postal = '', message = '', geoCoords = null,
  geoLoading = false, geoRequested = false, submitting = false, submitted = false,
  downloadUrl = null, emailSent = false, error = '',
  setEmail = noop, setFirstName = noop, setLastName = noop, setPhone = noop,
  setSmsConsent = noop, setPostal = noop, setMessage = noop, setError = noop,
  requestGeolocation = noop, clearGeolocation = noop, handleSubmit = (event) => event.preventDefault(),
}) {
  const prefix = useId()
  const fields = widget.fields || { email: { required: true } }
  const styles = placementStyle ? {
    ...widget.styles, bg_color: placementStyle.surface, primary_color: placementStyle.fill,
    button_text_color: placementStyle.label, border_color: '#222222', text_color: '#222222',
  } : widget.styles || {}
  const appearance = placementStyle ?? brandAppearance(styles)
  const widgetType = widget.type || 'lead_magnet'
  if (widgetType === 'sms_list' && (!allowTexts || !fields.phone?.required)) {
    return <p role="status" className="p-4 bg-brutal-bg text-sm font-bold text-brutal-fg">Text signups are currently unavailable.</p>
  }
  const collectLocation = widget.collect_location !== false

  // 'slim' is a single strip: field and button on one row, no header,
  // description, chrome or footer. 'small' still renders as a card, just
  // without the headline block.
  const isSlim = widget.size === 'slim'
  const isSmall = widget.size === 'small'
  const isLarge = widget.size === 'large'
  const isCompact = isSlim || isSmall
  const subscribes = widget.subscribe_to_list === true
  const inline = isSlim && !subscribes && !fields.first_name?.required && !fields.last_name?.required && !fields.phone?.required && !fields.postal_code?.required && widgetType !== 'feedback'
  const locationNotice = collectLocation && !submitted
  /*
   * No max-width. The host page decides how wide this is.
   *
   * Each size used to cap the widget - slim at 512px, small at 320px - which made
   * sense when this looked like a page. It is not one: it renders inside an iframe
   * the embed sets to `width:100%`, so the cap fought whatever the host had
   * allocated. A full-width embed drew a 512px widget with dead space beside it and
   * an email field far narrower than the room available, which is what "not
   * resizing correctly" looked like.
   *
   * `size` still does real work below - padding, type scale, whether the header
   * shows - it just no longer overrides the container. Someone who wants a narrow
   * widget sets the iframe narrow, which is the one place that decision belongs.
   */
  const sizeCls = 'w-full'
  const headerPad = isLarge ? 'px-8 py-6' : isCompact ? 'px-3 py-2' : 'px-6 py-4'
  const bodyPad = isSlim ? 'p-2' : isLarge ? 'p-8' : isSmall ? 'p-3' : 'p-6'
  const headlineSize = isLarge ? 'text-3xl @min-[36rem]:text-4xl' : isCompact ? 'text-sm' : 'text-2xl @min-[36rem]:text-3xl'
  const inputPad = isLarge ? 'px-4 py-3.5' : isCompact ? 'px-3 py-2' : 'px-4 py-3'
  const buttonPad = isLarge ? 'py-3.5 text-sm' : isCompact ? 'py-2 text-[11px]' : 'py-3 text-sm'
  const inputCls = `w-full ${isSlim ? 'px-3 py-2' : 'px-4 py-3'} bg-white border-3 border-brutal-fg text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brutal-green focus:bg-brutal-yellow/10 placeholder:text-brutal-muted transition`

  // No min-h-screen, at any size.
  //
  // Inside an iframe 100vh resolves to the iframe's own height, so the content
  // always filled whatever box the host reserved. That produced dead space above
  // and below the form, and it made the page impossible to measure: scrollHeight
  // would equal the frame height no matter how little was rendered, so the
  // auto-resize could never shrink a frame, only grow it.
  //
  // This route exists only to be embedded, so sizing to content is right at
  // every size, not just for the slim strip that already did it.
  const pageCls = isSlim
    ? 'flex items-center justify-center p-1'
    : `flex items-center justify-center ${isSmall ? 'p-2' : 'p-3 @min-[36rem]:p-6'}`

  return (
    <div className={`${pageCls} @container motion-safe:animate-fade-up`} style={{ fontFamily: appearance?.font, backgroundColor: styles.bg_color || '#f5f5f0' }}>
      <div className={`w-full ${sizeCls}`}>
        <div className={isSlim ? 'border-3' : 'border-3 shadow-brutal'} style={{ borderColor: styles.border_color || '#0a0a0a', backgroundColor: '#fff' }}>
          {/* Header - hidden in compact mode */}
          {!isCompact && (
            <div className={`border-b-3 ${headerPad}`} style={{ backgroundColor: styles.primary_color || '#f5e642', borderColor: styles.border_color || '#0a0a0a' }}>
              <h1 className={`font-heading ${headlineSize} uppercase tracking-tight leading-none`} style={{ fontFamily: appearance?.font, color: styles.button_text_color || '#0a0a0a' }}>
                {widget.headline}
              </h1>
            </div>
          )}

          {/* Body */}
          <div className={`${bodyPad} ${isSlim ? '' : isSmall ? 'space-y-2' : 'space-y-5'}`}>
            {submitted ? (
              <div className="space-y-3" role="status" aria-live="polite">
                <div className="h-1 w-12" style={{ backgroundColor: widgetType === 'coupon' ? '#f5e642' : '#2b7657' }} />
                {/*
                  The operator's own copy usually promises an inbox ("Check your
                  inbox! The download link is on its way."). Showing it when the
                  send failed would repeat the exact lie this screen had before,
                  in the operator's voice, so it is replaced rather than
                  supplemented in that case.
                */}
                <p className="text-sm font-bold uppercase tracking-wider" style={{ color: widgetType === 'coupon' ? '#b8860b' : '#2b7657' }}>
                  {widgetType === 'lead_magnet' && !emailSent && downloadUrl
                    ? "You're in. Your download is ready below."
                    : widget.success_message}
                </p>
                {widgetType === 'coupon' && downloadUrl && (
                  <div className="border-3 border-brutal-fg bg-brutal-yellow p-4 text-center">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-brutal-muted mb-1">Your Coupon Code</p>
                    <p className="font-heading text-2xl uppercase tracking-wide text-brutal-fg">{downloadUrl}</p>
                  </div>
                )}
                {/*
                  A lead magnet is withheld on purpose when the email went out.
                  Requiring the visitor to open their inbox is the point of the
                  exchange: it confirms the address is real and gives them a reason
                  to open the first email you ever send them. Handing the file over
                  here would make the address optional in practice.

                  The link appears only when the send failed. That is the case an
                  earlier version of this screen got wrong in the other direction -
                  it removed the button while no email was being sent at all, so
                  visitors were told to check an inbox that would never receive
                  anything. Withholding is right; withholding with no fallback is
                  how someone ends up with nothing.
                */}
                {widgetType === 'lead_magnet' && !emailSent && downloadUrl && (
                  <a
                    href={downloadUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block border-3 border-brutal-fg bg-brutal-yellow px-4 py-3 text-center font-heading text-lg uppercase tracking-wide text-brutal-fg hover:shadow-brutal hover:-translate-y-0.5 transition"
                  >
                    Open your download
                  </a>
                )}
                <p className="text-[10px] text-brutal-muted font-bold uppercase tracking-wider">
                  {widgetType === 'feedback'
                    ? 'Thanks for your feedback!'
                    : emailSent
                      ? "Didn't get it? Check your spam folder."
                      : widgetType === 'lead_magnet' && downloadUrl
                        ? 'We could not send the email, so use the link above.'
                        : 'Your submission has been received.'}
                </p>
              </div>
            ) : (
              <>
                {/* Description - hidden in compact mode */}
                {!isCompact && (
                  <p className="text-sm leading-relaxed" style={{ color: styles.text_color || 'inherit' }}>
                    {widget.description}
                  </p>
                )}

                <form onSubmit={handleSubmit} className={inline ? 'flex flex-col @min-[24rem]:flex-row items-stretch gap-2' : isCompact ? 'space-y-2' : 'space-y-4'}>
                  {fields.first_name?.required && (
                    <div>
                      <label htmlFor={`${prefix}-first-name`} className="sr-only">First name</label>
                      <input
                        id={`${prefix}-first-name`}
                        type="text"
                        name="given-name"
                        autoComplete="given-name"
                        value={firstName}
                        onChange={e => setFirstName(e.target.value)}
                        placeholder="First name"
                        required
                        className={inputCls}
                      />
                    </div>
                  )}
                  {fields.last_name?.required && (
                    <div>
                      <label htmlFor={`${prefix}-last-name`} className="sr-only">Last name</label>
                      <input
                        id={`${prefix}-last-name`}
                        type="text"
                        name="family-name"
                        autoComplete="family-name"
                        value={lastName}
                        onChange={e => setLastName(e.target.value)}
                        placeholder="Last name"
                        required
                        className={inputCls}
                      />
                    </div>
                  )}
                  {/*
                    `min-w-0` and `size={1}` are what let this shrink.

                    In the slim layout this sits in a flex row next to a `shrink-0`
                    button. A flex item defaults to `min-width:auto`, which refuses
                    to go below its content's intrinsic width, and an <input>'s
                    intrinsic width comes from its `size` attribute - 20 characters
                    by default. So the row could not fit its container and the field
                    was clipped mid-placeholder ("you@examp") on a real embed.

                    Both are needed: `min-w-0` frees the flex item, `size={1}` drops
                    the intrinsic floor the attribute imposes. `w-full` then fills
                    whatever space is actually left.
                  */}
                  <div className={inline ? 'flex-1 min-w-0' : ''}>
                    <label htmlFor={`${prefix}-email`} className="sr-only">Email address</label>
                    <input
                      id={`${prefix}-email`}
                      type="email"
                      name="email"
                      size={1}
                      autoComplete="email"
                      value={email}
                      onChange={e => { setEmail(e.target.value); setAnalyticsConsent(false); setError('') }}
                      placeholder={widget.placeholder || 'you@example.com'}
                      className={`w-full ${inputPad} bg-white border-3 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brutal-green focus:bg-brutal-yellow/10 placeholder:text-brutal-muted transition ${error ? 'border-brutal-red' : 'border-brutal-fg'}`}
                      required
                      aria-invalid={error ? 'true' : undefined}
                      aria-describedby={error ? `${prefix}-error` : undefined}
                    />
                  </div>
                  {fields.phone?.required && (
                    <div className="space-y-2">
                      <label htmlFor={`${prefix}-phone`} className="sr-only">Phone number</label>
                      <input
                        id={`${prefix}-phone`}
                        type="tel"
                        name="tel"
                        autoComplete="tel"
                        value={phone}
                        onChange={e => { setPhone(e.target.value); setSmsConsent(false) }}
                        placeholder="Phone number"
                        required
                        className={inputCls}
                      />
                      {phone.length > 0 && phone.length < 10 && (
                        <p className="text-[9px] text-brutal-muted font-bold">Enter 10-digit number e.g. 5125550199</p>
                      )}
                      {allowTexts && (
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            required={widgetType === 'sms_list'}
                            checked={smsConsent}
                            onChange={e => setSmsConsent(e.target.checked)}
                            className="w-4 h-4 border-3 border-brutal-fg accent-brutal-green"
                          />
                          <span className="text-[10px] font-bold text-brutal-fg/70 uppercase tracking-wider">Text me about events &amp; offers at this number. Existing text preferences stay unchanged.</span>
                        </label>
                      )}
                    </div>
                  )}
                  {fields.postal_code?.required && (
                    <div>
                      <label htmlFor={`${prefix}-postal`} className="sr-only">ZIP or postal code</label>
                      <input
                        id={`${prefix}-postal`}
                        type="text"
                        name="postal-code"
                        autoComplete="postal-code"
                        value={postal}
                        onChange={e => setPostal(e.target.value)}
                        placeholder="ZIP code"
                        required
                        className={inputCls}
                      />
                    </div>
                  )}
                  {widgetType === 'feedback' && (
                    <div>
                      <label htmlFor={`${prefix}-message`} className="sr-only">Your feedback</label>
                      <textarea
                        id={`${prefix}-message`}
                        value={message}
                        onChange={e => setMessage(e.target.value)}
                        placeholder="Your feedback..."
                        rows={3}
                        maxLength={2000}
                        className="w-full px-4 py-3 bg-white border-3 border-brutal-fg text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brutal-green focus:bg-brutal-yellow/10 placeholder:text-brutal-muted transition resize-y"
                      />
                    </div>
                  )}
                  {subscribes && (
                    <div className="space-y-2 text-left text-xs leading-relaxed text-neutral-800">
                      <p className="font-semibold">By submitting, you agree to receive emails from this sender.</p>
                      <label className="flex items-start gap-2 py-1">
                        <input
                          type="checkbox"
                          checked={analyticsConsent}
                          onChange={e => setAnalyticsConsent(e.target.checked)}
                          disabled={preview || submitting}
                          aria-describedby={`${prefix}-analytics-help`}
                          className="mt-0.5 size-4 shrink-0 accent-brutal-green"
                        />
                        <span>Allow this sender to measure my email opens, link clicks and download clicks. (Optional)</span>
                      </label>
                      <p id={`${prefix}-analytics-help`} className="text-neutral-600">
                        This choice applies to new contacts only. To turn tracking off later, use the unsubscribe link in an email.
                        {!collectLocation && <> <a href="/privacy" target="_blank" rel="noopener noreferrer" className="underline">Privacy notice</a></>}
                      </p>
                    </div>
                  )}
                  {error && !isSlim && (
                    <p id={`${prefix}-error`} role="alert" className="text-[10px] font-bold text-brutal-red uppercase tracking-wider">{error}</p>
                  )}

                  <button
                    type="submit"
                    data-matched-button={placementStyle ? "true" : undefined}
                    disabled={submitting || preview}
                    className={`${inline ? 'shrink-0 px-4' : 'w-full'} border-3 text-white font-bold ${buttonPad} uppercase tracking-wider hover:shadow-brutal disabled:opacity-50 transition active:translate-y-0.5`}
                    style={{ fontFamily: appearance?.font, borderRadius: appearance?.radius, backgroundColor: styles.primary_color || '#0a0a0a', borderColor: styles.border_color || '#0a0a0a', color: styles.button_text_color || '#ffffff' }}
                  >
                    {submitting ? 'Sending...' : widget.button_text}
                  </button>
                </form>
                {locationNotice && (
                  <div className="mt-2 space-y-1 text-xs leading-relaxed text-neutral-700">
                    <p>On submission, we collect your IP address and available approximate location. Precise device location is optional. <a href="/privacy" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 font-medium">Privacy notice</a></p>
                    {geoCoords || geoLoading ? (
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span role="status" className="inline-flex items-center gap-1.5 font-medium text-brutal-green">{geoCoords ? <Check size={14} aria-hidden="true"/> : <MapPin size={14} aria-hidden="true"/>}{geoCoords ? 'Device location ready to share' : 'Finding device location…'}</span>
                        <button type="button" onClick={clearGeolocation} disabled={preview || submitting} className="inline-flex items-center gap-1 min-h-9 font-medium underline underline-offset-2 disabled:opacity-60"><X size={13} aria-hidden="true"/>{geoCoords ? 'Remove device location' : 'Cancel location request'}</button>
                      </div>
                    ) : (
                      <button type="button" onClick={requestGeolocation} disabled={preview || submitting} className="inline-flex items-center gap-1.5 min-h-9 font-medium text-brutal-green underline underline-offset-2 disabled:opacity-60"><MapPin size={14} aria-hidden="true"/>Use my precise location</button>
                    )}
                    {geoRequested && !geoLoading && !geoCoords && <p role="status">Device location unavailable. You can still submit this form.</p>}
                  </div>
                )}
                {/* Slim has no room inline, so errors sit under the strip. */}
                {error && isSlim && (
                  <p id={`${prefix}-error`} role="alert" className="mt-1 text-[10px] font-bold text-brutal-red uppercase tracking-wider">{error}</p>
                )}
              </>
            )}
          </div>

          {/* Slim omits the footer to keep the embed compact. */}
          {!isSlim && (
            <div className="px-6 py-3 border-t-3" style={{ borderColor: styles.border_color || '#0a0a0a' }}>
              <p className="text-[10px] font-bold text-brutal-muted uppercase tracking-wider text-center">
                No spam. Unsubscribe anytime.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

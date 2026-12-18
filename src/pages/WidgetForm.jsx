import { listenForStyle } from '../lib/placement-style.mjs'
import { useState, useEffect, useCallback, useRef } from 'react'
import { useEmbedHeight } from '../hooks/use-embed-height'
import { useParams } from 'react-router-dom'
import axios from 'axios'
import { SMS_ENABLED } from '../lib/features'
import CaptureFormView from '../components/CaptureFormView'

const API_URL = import.meta.env.VITE_API_URL || 'https://newsletter-core.vercel.app'

export default function WidgetFormPage() {
  const { id } = useParams()
  return <PublicCaptureForm key={id} id={id} />
}

function PublicCaptureForm({ id }) {
  useEffect(() => { document.title = 'Subscribe | Veloce' }, [])

  // Keyed by widget id, not slug: slug is only unique within a workspace, so
  // two customers naming a form the same thing would otherwise resolve to
  // whichever was created most recently.
  const submitLock = useRef(false)
  // Keep retries local to this mounted form. Never put answers in browser storage.
  const attempt = useRef(null)
  const [deliveryUnknown, setDeliveryUnknown] = useState(false)
  const [widget, setWidget] = useState(null)
  const [email, setEmail] = useState('')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [phone, setPhone] = useState('')
  const [analyticsConsent, setAnalyticsConsent] = useState(false)
  const [smsConsent, setSmsConsent] = useState(false)
  const [postal, setPostal] = useState('')
  const [message, setMessage] = useState('')
  const [geoCoords, setGeoCoords] = useState(null)
  const [geoLoading, setGeoLoading] = useState(false)
  // Invalidate pending callbacks when a visitor cancels or leaves.
  const geoRequest = useRef(0)
  useEffect(() => () => { geoRequest.current++ }, [])
  const [geoRequested, setGeoRequested] = useState(false)
  const [placementStyle, setPlacementStyle] = useState(null)
  useEffect(() => {
    const config = widget?.verified_placement
    if (!config || config.enabled !== true || window.parent === window) return
    try {
      return listenForStyle(config.origin, config.id, config.button_color, setPlacementStyle)
    } catch {
      // Leave saved form styles intact on malformed placement configuration.
      return
    }
  }, [widget])
  const [checkTicket, setCheckTicket] = useState(null)
  useEffect(() => {
    const config = widget?.verified_placement
    if (config?.enabled !== true || window.parent === window) return
    function check(event) {
      const msg = event.data
      if (event.source === window.parent && event.origin === config.origin && msg?.id === config.id &&
          msg.type === 'veloce.check.v1' && typeof msg.ticket === 'string' && /^[a-f0-9-]{36}$/.test(msg.ticket)) {
        setCheckTicket(msg.ticket)
      }
    }
    window.addEventListener('message',check)
    return () => window.removeEventListener('message',check)
  }, [widget])
  useEffect(() => {
    if (!checkTicket || !placementStyle) return
    const config = widget?.verified_placement
    if (config?.enabled !== true) return
    const timer = setTimeout(() => {
      const button = document.querySelector('form button[type="submit"]')
      const css = button && getComputedStyle(button)
      const expected = placementStyle.fill.slice(1).match(/../g).map(pair => parseInt(pair,16)).join(', ')
      const matched = Boolean(button && button.offsetWidth && button.offsetHeight && css.visibility === 'visible' &&
        css.backgroundColor === 'rgb(' + expected + ')' && css.borderRadius === placementStyle.radius + 'px')
      window.parent.postMessage({type:'veloce.result.v1',id:config.id,ticket:checkTicket,matched},config.origin)
      setCheckTicket(null)
    },350)
    return () => clearTimeout(timer)
  }, [checkTicket,placementStyle,widget])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  // The reward only exists after a successful submission. The config endpoint
  // withholds it on purpose, so it cannot be read without signing up - which is
  // also why the previous version rendered nothing here: it read download_url
  // off the config, where it is never present.
  const [downloadUrl, setDownloadUrl] = useState(null)
  const [emailSent, setEmailSent] = useState(false)
  const [error, setError] = useState('')
  const [notFound, setNotFound] = useState(false)

  // Tells the embedding page how tall this render actually is, so the iframe can
  // stop relying on a height guessed when the snippet was copied.
  //
  // Reported only once the real form is on screen. Reporting during load sized the
  // host to the loading placeholder, so the frame moved twice - out to the
  // placeholder, then back to the widget. Held until the widget renders, the frame
  // keeps the accurate starting height the snippet chose and moves exactly once.
  //
  // Must stay below the useState calls: it reads `loading`, and calling it above
  // the declaration is a temporal dead zone error that throws at runtime while the
  // build stays green.
  useEmbedHeight(!loading)

  const widgetType = widget?.type || 'lead_magnet'
  const collectLocation = widget?.collect_location !== false

  const allowTexts = SMS_ENABLED && widget?.sms_enabled === true
  const loadWidget = useCallback(async () => {
    try {
      const { data } = await axios.get(`${API_URL}/api/public/forms/${id}`)
      setWidget(data.widget)
    } catch {
      setNotFound(true)
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => { loadWidget() }, [loadWidget])

  // Request precise coordinates only when the visitor chooses to share them.
  const requestGeolocation = useCallback(() => {
    if (!collectLocation || geoCoords || geoLoading || submitLock.current) return
    const request = ++geoRequest.current
    if (!navigator.geolocation) { setGeoRequested(true); return }
    setGeoRequested(true)
    setGeoLoading(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (request !== geoRequest.current) return
        setGeoCoords({ latitude: pos.coords.latitude, longitude: pos.coords.longitude })
        setGeoLoading(false)
      },
      () => { if (request === geoRequest.current) setGeoLoading(false) },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 300000 }
    )
  }, [collectLocation, geoCoords, geoLoading])

  function clearGeolocation() {
    if (submitLock.current) return
    geoRequest.current++
    setGeoCoords(null)
    setGeoLoading(false)
    setGeoRequested(false)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!widget || submitLock.current || submitted) return
    setError('')
    if (!email.trim()) {
      setError('Please enter your email.')
      return
    }
    submitLock.current = true
    // Submitting without a completed device fix must not silently attach one later.
    geoRequest.current++
    setGeoLoading(false)
    setSubmitting(true)
    try {
      const payload = {
        email: email.trim(),
        permission_version: 'capture-analytics-v1',
        displayed_subscription: widget.subscribe_to_list === true,
        analytics_consent: widget.subscribe_to_list === true && analyticsConsent === true,
      };
      if (firstName.trim()) payload.first_name = firstName.trim();
      if (lastName.trim()) payload.last_name = lastName.trim();
      if (phone.trim()) payload.phone = phone.trim()
      if (allowTexts && smsConsent && widget.fields?.phone?.required === true) {
        payload.sms_consent = true
        payload.sms_notice = 'sms-checkbox-v1'
      }
      if (postal.trim()) payload.postal_code = postal.trim();
      if (message.trim()) payload.message = message.trim();
      if (collectLocation && geoCoords) {
        payload.browser_latitude = geoCoords.latitude;
        payload.browser_longitude = geoCoords.longitude;
      }
      const answers = JSON.stringify(payload)
      if (attempt.current?.answers !== answers) {
        attempt.current = { answers, id: crypto.randomUUID() }
      }
      payload.attempt_id = attempt.current.id
      const { data } = await axios.post(`${API_URL}/api/public/forms/${id}/submit`, payload)
      if (data?.ok !== true) {
        setError('We could not confirm your submission. Please try again.')
        return
      }
      attempt.current = null
      setDeliveryUnknown(data.replayed === true && widgetType === 'lead_magnet')
      setDownloadUrl(data?.download_url || null)
      // Whether the delivery email actually went out. Used to decide what the
      // success screen may claim - it used to say "check your inbox"
      // unconditionally, including when nothing had been sent.
      setEmailSent(data?.email_sent === true)
      setSubmitted(true)
    } catch (err) {
      const apiErr = err?.response?.data?.error
      setError(typeof apiErr === 'object' ? apiErr?.message : apiErr || 'Something went wrong. Try again.')
    } finally {
      submitLock.current = false
      setSubmitting(false)
    }
  }

  if (loading) {
    /*
     * A placeholder the size of a widget, not the size of a dashboard panel.
     *
     * This used to render the shared `LoadingState`, which is built for a full
     * page: a bordered card, `p-8`, and six skeleton bars, about 400px tall,
     * inside another `py-10`. The embed snippet starts a slim frame at 64px -
     * correct - but `useEmbedHeight` then measured the skeleton and told the host
     * to grow to roughly 500px, so the frame ballooned into a large grey form and
     * snapped back down once the config arrived. The load looked broken on a phone,
     * where the round trip is slow enough to watch.
     *
     * One muted strip instead. It is smaller than any real widget, so the frame
     * only ever grows into its final size rather than collapsing into it - and
     * growth is far less noticeable than collapse.
     */
    return (
      <div className="p-1" role="status" aria-live="polite" aria-busy="true">
        <div className="border-3 border-brutal-fg/20 bg-white p-2 flex items-center gap-2">
          <div className="skeleton h-9 flex-1" />
          <div className="skeleton h-9 w-32 shrink-0" />
        </div>
        <span className="sr-only">Loading form</span>
      </div>
    )
  }

  if (notFound || !widget) {
    return (
      <div className="py-10 bg-brutal-bg flex items-center justify-center p-6">
        <div className="border-3 border-brutal-fg bg-white shadow-brutal p-8 text-center max-w-sm space-y-3">
          <div className="h-1 w-12 bg-brutal-red mx-auto" />
          <p className="font-heading text-2xl uppercase tracking-wide">Not Found</p>
          <p className="text-xs text-brutal-muted font-bold uppercase tracking-wider">
            This form doesn't exist or has been removed.
          </p>
        </div>
      </div>
    )
  }

  if (deliveryUnknown) {
    return (
      <p role="status" className="p-4 text-sm font-bold text-brutal-fg bg-brutal-bg">
        Your request was saved. We couldn’t confirm email delivery. Check your inbox and spam folder before requesting another copy.
      </p>
    )
  }

  return (
    <CaptureFormView
      widget={widget}
      placementStyle={placementStyle}
      allowTexts={allowTexts}
      {...{ email, firstName, lastName, phone, smsConsent, analyticsConsent, setAnalyticsConsent, postal, message,
        geoCoords, geoLoading, geoRequested, submitting, submitted, downloadUrl, emailSent, error,
        setEmail, setFirstName, setLastName, setPhone, setSmsConsent, setPostal,
        setMessage, setError, requestGeolocation, clearGeolocation, handleSubmit }}
    />
  )
}

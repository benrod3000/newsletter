import { useState, useRef, useEffect, useCallback, useImperativeHandle } from 'react'
import { sourceRangeLabel } from '../lib/location-source'
import AtlasEvidence from './AtlasEvidence'
import { MapPin, Loader2, X, Search, LocateFixed, Users, ChevronDown, ChevronUp } from 'lucide-react'
import { resolveZip, searchPlaces } from '../lib/geo'
import { milesBetween, pointInAnyRadius, resolveInRange } from '../lib/geo-count'
import gsap from 'gsap'
import { geoSelectionKey, isMappablePoint } from '../lib/geo-selection'
import L from 'leaflet'

/*
 * Basemap tiles.
 *
 * CARTO began requiring a key for their basemaps and now stamps
 * "API KEY REQUIRED" diagonally across every unauthenticated tile. The tiles
 * still return 200, so nothing errors - the map just renders with a watermark
 * through it.
 *
 * The key is a URL parameter on a public tile request, so it is public by
 * nature; CARTO restricts it by referring domain rather than by secrecy. It
 * still comes from the environment rather than the source so it can differ
 * between preview and production, and so rotating it is a config change.
 *
 * Without a key this falls back to the unauthenticated URL, which works and is
 * watermarked. That is deliberate: a missing key should degrade the map's looks,
 * not break radius filtering, which is the part that does the work.
 */
const CARTO_KEY = import.meta.env.VITE_CARTO_BASEMAP_KEY || ''
const TILE_URL = `https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png${CARTO_KEY ? `?key=${encodeURIComponent(CARTO_KEY)}` : ''}`

const PRESETS = [1, 5, 10, 25, 50, 100]
const CIRCLE_COLORS = ['#2b7657', '#f5e642', '#e03131', '#4a9e7a', '#d4c82e']
const MAX_LOCATIONS = 5
// Stable local identity, never serialized to the Contacts page or API.
const DRAFT_ID = Symbol('draft-area')
const publicLocations = (locs) => locs.map(loc => Object.fromEntries(Object.entries(loc)))

async function reversePlace(lat, lng) {
  const res = await fetch(
    `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=10`,
    { headers: { Accept: 'application/json' } }
  )
  if (!res.ok) return null
  const data = await res.json()
  const city = data.address?.city || data.address?.town || data.address?.village || ''
  const state = data.address?.state || ''
  return { city, state, zip: data.address?.postcode || '', label: [city, state].filter(Boolean).join(', ') }
}

/**
 * Animated integer - tweens from its previous value to the new one whenever
 * `value` changes, so the in-range count rolls as you drag the radius.
 */
function AnimatedStat({ value }) {
  const ref = useRef(null)
  const prev = useRef(0)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const proxy = { n: prev.current }
    const tw = gsap.to(proxy, {
      n: value, duration: 0.5, ease: 'power2.out',
      onUpdate: () => { el.textContent = Math.round(proxy.n).toLocaleString() },
      onComplete: () => { prev.current = value },
    })
    return () => { tw.kill(); prev.current = value }
  }, [value])
  return <span ref={ref}>{value.toLocaleString()}</span>
}

/**
 * GeoFilter // multi-location radius filter with a live map.
 *
 * Entry is by city/place search, ZIP, "use my location", or clicking the map.
 * Props:
 *   onChange({ locations: [{lat,lng,city,state,zip,radius}] }): called on apply
 *   onClear(): called when the filter is cleared
 *   loading?: boolean // spinner on the apply button
 *   active?: boolean  // highlights the toggle when a filter is active
 *   subscribers?: [{ id, latitude, longitude, health_score }] // plotted + counted
 *   total?: number // workspace-wide count, so the preview can say when it is
 *                  // counting a sample rather than everyone
 *   clusters?: [{ lat, lng, total, active, at_risk, cold }] // server-aggregated
 *                  // pins. Supplied, these replace `contacts` on the map.
 *   inRange?: number|null // exact server count inside the radius. A number here
 *                  // replaces the local Haversine estimate and drops the tilde.
 *   summaryLoading?: boolean // the exact count is in flight
 *   onPreview?: ({ open, locations }) => void // the draft selection, on every
 *                  // change. `onChange` only fires on apply, so without this the
 *                  // parent cannot fetch a count for a radius still being dragged.
 *   defaultOpen?: boolean // start expanded. For places whose job is to show the
 *                  // map rather than to offer it, like the demo page.
 */
export default function GeoFilter({
  onChange, onClear, loading = false, active = false, subscribers = [], total = null,
  clusters = null, inRange = null, summaryLoading = false, onPreview = null,
  searchRef = null, defaultOpen = false, initialLocations = [], emailEligibleInRange = null, coverage = null, sourceFiltered = false, atlas = false,
}) {
  // The Contacts page owns applied radius persistence; the demo has no storage.
  const [open, setOpen] = useState(() => defaultOpen || initialLocations.length > 0)
  const searchInput = useRef(null)
  const [reviewCity, setReviewCity] = useState(false)
  const [query, setQuery] = useState('')
  const [suggestions, setSuggestions] = useState([])
  const [searching, setSearching] = useState(false)
  const [searchFailed, setSearchFailed] = useState(false)
  const [geoLocating, setGeoLocating] = useState(false)
  const [selectedLocIdx, setSelectedLocIdx] = useState(0)
  const panelRef = useRef(null)
  const searchTimer = useRef(null)
  const searchVersion = useRef(0)
  const mapRef = useRef(null)
  const markersRef = useRef([])
  const circlesRef = useRef([])
  const subscriberLayerRef = useRef(null)
  const chipsRef = useRef([])
  const gsapTweens = useRef([])
  const addLocationRef = useRef(() => {})
  const placementVersion = useRef(0)
  const locationLabels = useRef(new Map())
  const nextDraftId = useRef(initialLocations.length)

  const [locations, setLocations] = useState(() => initialLocations.map((loc, i) => ({ ...loc, [DRAFT_ID]: i })))
  const locationsRef = useRef(locations)
  // All event writers share the current draft, including before React commits.
  const commitLocations = useCallback((next) => {
    locationsRef.current = next
    setLocations(next)
  }, [])
  const [appliedLocations, setAppliedLocations] = useState(() => initialLocations)
  const applied = appliedLocations.length > 0
  const draftChanged = geoSelectionKey(locations) !== geoSelectionKey(appliedLocations)
  const mapElementRef = useRef(null)

  // The map can be remounted when a saved filter or workspace changes.
  useEffect(() => {
    const labels = locationLabels.current
    return () => {
      searchVersion.current += 1
      placementVersion.current += 1
      labels.clear()
      clearTimeout(searchTimer.current)
      gsapTweens.current.forEach(t => t.kill())
      mapRef.current?.remove()
      mapRef.current = null
    }
  }, [])

  // Keep the animation scoped to the mounted panel. A pending callback must
  // not touch a detached ref after navigating away or changing workspaces.
  useEffect(() => {
    const panel = panelRef.current
    if (!panel) return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) {
      panel.style.height = open ? 'auto' : '0px'
      panel.style.overflow = open ? 'visible' : 'hidden'
      return
    }
    panel.style.overflow = 'hidden'
    if (open) {
      panel.style.height = 'auto'
      const height = panel.offsetHeight
      panel.style.height = '0px'
      const tween = gsap.to(panel, { height, duration: 0.3, ease: 'power3.out',
        onComplete: () => {
          panel.style.height = 'auto'
          panel.style.overflow = 'visible'
        }
      })
      return () => tween.kill()
    }
    const tween = gsap.to(panel, { height: 0, duration: 0.25, ease: 'power2.in' })
    return () => tween.kill()
  }, [open])

  // Clearing/collapsing discards outstanding placement and label requests.
  function cancelPlacement() {
    placementVersion.current += 1
    locationLabels.current.clear()
    setGeoLocating(false)
  }

  const labelLocation = useCallback(async (id, lat, lng) => {
    const ticket = Symbol()
    locationLabels.current.set(id, ticket)
    try {
      const label = await reversePlace(lat, lng)
      if (!label || locationLabels.current.get(id) !== ticket) return
      const current = locationsRef.current
      const index = current.findIndex(loc => loc[DRAFT_ID] === id && loc.lat === lat && loc.lng === lng)
      if (index < 0) return
      const next = [...current]
      next[index] = { ...next[index], ...label }
      commitLocations(next)
    } catch { /* Coordinates remain the source of truth if reverse geocoding fails. */ }
    finally {
      if (locationLabels.current.get(id) === ticket) locationLabels.current.delete(id)
    }
  }, [commitLocations])

  /*
   * Report the draft selection upward on every edit.
   *
   * `onChange` fires on apply, which is the right moment to refilter a table and
   * the wrong one to count with: the count is what tells you whether to apply at
   * all. The parent debounces - this fires on each tick of a slider drag.
   */
  const previewRef = useRef(onPreview)
  useEffect(() => { previewRef.current = onPreview }, [onPreview])
  useEffect(() => {
    previewRef.current?.({ open, locations: publicLocations(locations) })
  }, [open, locations])

  // ─── Debounced search: ZIP → resolveZip, otherwise forward-geocode ───
  const resetSearch = useCallback(() => {
    searchVersion.current += 1
    clearTimeout(searchTimer.current)
    setReviewCity(false)
    setQuery('')
    setSuggestions([])
    setSearching(false)
    setSearchFailed(false)
  }, [])

  // Imported labels are untrusted text. Keep them local until the operator searches.
  useImperativeHandle(searchRef, () => ({
    openCity(label) {
      resetSearch()
      placementVersion.current += 1
      setGeoLocating(false)
      setQuery(label)
      setReviewCity(true)
      setOpen(true)
      requestAnimationFrame(() => {
        const input = searchInput.current
        if (!input) return
        input.focus({ preventScroll: true })
        input.scrollIntoView({ block: 'center' })
      })
    },
  }), [resetSearch])

  const handleQueryChange = useCallback((value) => {
    setReviewCity(false)
    const version = ++searchVersion.current
    clearTimeout(searchTimer.current)
    setQuery(value)
    // Suggestions belong to the previous query until a new lookup succeeds.
    // Hide them immediately, including during the debounce interval.
    setSuggestions([])
    setSearchFailed(false)
    const clean = value.trim()
    setSearching(clean.length >= 3)
    if (clean.length < 3) return

    searchTimer.current = setTimeout(async () => {
      if (version !== searchVersion.current) return
      try {
        let results = []
        if (/^\d{5}(-\d{4})?$/.test(clean)) {
          const r = await resolveZip(clean)
          if (r) results = [{ ...r, zip: clean, label: [r.city, r.state].filter(Boolean).join(', ') || `ZIP ${clean}` }]
        } else {
          results = await searchPlaces(clean)
        }
        if (version === searchVersion.current) setSuggestions(results)
      } catch (err) {
        if (version !== searchVersion.current) return
        // Do not let an obsolete failure overwrite the current query.
        console.error('[GeoFilter] search failed:', err)
        setSuggestions([])
        setSearchFailed(true)
      } finally {
        if (version === searchVersion.current) setSearching(false)
      }
    }, 450)
  }, [])

  // ─── Add a location (dedupes by ZIP or proximity; caps at MAX_LOCATIONS) ───
  const addLocation = useCallback((loc) => {
    if (!loc || !isMappablePoint(loc.lat, loc.lng)) return null
    const prev = locationsRef.current
    resetSearch()
    if (prev.length >= MAX_LOCATIONS) return null

    const dupIdx = prev.findIndex((l) =>
      (loc.zip && l.zip && l.zip === loc.zip) ||
      (Math.abs(l.lat - loc.lat) < 0.01 && Math.abs(l.lng - loc.lng) < 0.01)
    )
    if (dupIdx >= 0) {
      const el = chipsRef.current[dupIdx]
      if (el) gsap.fromTo(el, { scale: 1 }, { scale: 1.12, duration: 0.12, yoyo: true, repeat: 1 })
      setSelectedLocIdx(dupIdx)
      return null
    }

    const id = nextDraftId.current++
    const next = [...prev, { ...loc, radius: loc.radius ?? 10, [DRAFT_ID]: id }]
    commitLocations(next)
    setSelectedLocIdx(next.length - 1) // focus the one just added
    return id
  }, [resetSearch, commitLocations])

  // Keep a live ref so the once-bound map click handler always adds correctly
  useEffect(() => { addLocationRef.current = addLocation }, [addLocation])

  // Press Enter to add the top suggestion
  function handleKeyDown(e) {
    if (reviewCity && e.key === 'Enter') {
      e.preventDefault()
      if (!e.nativeEvent.isComposing && query.trim().length >= 3) handleQueryChange(query)
      return
    }
    if (e.key === 'Enter' && !searching && suggestions.length) {
      e.preventDefault()
      addLocation(suggestions[0])
    }
  }

  // ─── "Use my location" via the browser geolocation API ───
  function useMyLocation() {
    if (!navigator.geolocation) return
    const version = ++placementVersion.current
    setGeoLocating(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (version !== placementVersion.current) return
        const { latitude, longitude } = pos.coords
        setGeoLocating(false)
        const id = addLocation({ lat: latitude, lng: longitude, city: '', state: '', zip: '' })
        if (id !== null) void labelLocation(id, latitude, longitude)
      },
      () => { if (version === placementVersion.current) setGeoLocating(false) },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 600000 }
    )
  }

  // Removing an area invalidates its label lookup, regardless of its index.
  function removeLocation(id) {
    const current = locationsRef.current
    const index = current.findIndex(loc => loc[DRAFT_ID] === id)
    if (index < 0) return
    locationLabels.current.delete(id)
    commitLocations(current.filter(loc => loc[DRAFT_ID] !== id))
    setSelectedLocIdx(prev => prev > index ? prev - 1 : prev)
  }

  // ─── GSAP-animated circle grow (radius tween → Leaflet) ───
  function animateCircleGrow(circle, targetMeters, duration = 0.5) {
    const proxy = { r: 0 }
    const tw = gsap.to(proxy, {
      r: targetMeters, duration, ease: 'power3.out',
      onUpdate: () => { try { circle.setRadius(proxy.r) } catch { /* circle may be detached */ } },
    })
    gsapTweens.current.push(tw)
  }

  /*
   * The ids inside any location's radius (Haversine).
   *
   * The set itself is what the map needs, not just its size: every contact
   * rendered identically whether it was inside the circle or not, so a cleared
   * filter and an applied one drew the same green dots and the map looked like
   * it was still holding a selection. The pins below dim anything outside.
   */
  const inRangeIds = (() => {
    const set = new Set()
    if (locations.length === 0) return set
    locations.forEach(loc => {
      const locRadius = loc.radius ?? 10
      subscribers.forEach(s => {
        if (!s.id || !Number.isFinite(s.latitude) || !Number.isFinite(s.longitude)) return
        if (milesBetween(loc.lat, loc.lng, s.latitude, s.longitude) <= locRadius) set.add(s.id)
      })
    })
    return set
  })()

  /** Which clusters fall inside some radius, so the map can dim the rest. */
  const clusterInRange = (c) => pointInAnyRadius(c.lat, c.lng, locations)

  const plottedClusters = Array.isArray(clusters) ? clusters.filter(c => Number.isFinite(c.lat) && Number.isFinite(c.lng)) : null

  /*
   * How many contacts the selection catches, and whether that is an estimate.
   * The ranking lives in lib/geo-count.js, where it is unit tested - it is the
   * part of this component most likely to be got wrong later.
   */
  const { count: totalInRange, sampling, source: countSource } = resolveInRange({
    exact: inRange,
    clusters: plottedClusters,
    locations,
    sampleCount: inRangeIds.size,
    loadedCount: subscribers.length,
    total,
  })

  const hasPlottable = countSource === 'server' || (plottedClusters
    ? plottedClusters.length > 0
    : subscribers.some(s => isMappablePoint(s.latitude, s.longitude)))

  /*
   * What the closed teaser can claim about this workspace, for free.
   *
   * `clusters` only arrives once the panel has been opened, by design - the
   * summary query is the thing the closed state exists to avoid. So the mapped
   * figure is used when it happens to be known, and otherwise this falls back to
   * the table's own total, which the page has already fetched. It says
   * "contacts" rather than "contacts mapped" in that case, because a contact
   * without coordinates is not on the map and promising otherwise would be the
   * same overstatement the in-range count used to make.
   */
  const validCoverage = Number.isSafeInteger(coverage?.total) && Number.isSafeInteger(coverage?.located) && coverage.located >= 0 && coverage.total >= coverage.located
  const mappedLabel = (() => {
    if (validCoverage) return `${coverage.located.toLocaleString()} of ${coverage.total.toLocaleString()} contacts have coordinates`
    if (plottedClusters?.length) {
      const plotted = plottedClusters.reduce((sum, c) => sum + (c.total ?? 0), 0)
      return `${plotted.toLocaleString()} contact${plotted === 1 ? '' : 's'} mapped`
    }
    if (typeof total === 'number' && total > 0) {
      return `${total.toLocaleString()} contact${total === 1 ? '' : 's'} to filter`
    }
    return null
  })()

  const maxRadius = locations.length ? Math.max(...locations.map(l => l.radius ?? 10)) : 0
  // Derived (not synced) so removing a location can never leave a stale index.
  const safeIdx = locations.length ? Math.min(selectedLocIdx, locations.length - 1) : 0

  const HEALTH_COLORS = { active: '#2b7657', at_risk: '#f5e642', cold: '#e03131' }

  // ─── Helper: add contact pins to a Leaflet layer ───
  //
  // With a radius drawn, contacts outside it are context rather than content:
  // dimmed and small, so the ones the filter has actually caught are the only
  // thing reading as selected. With no radius, every contact is drawn normally -
  // the map's other job is showing where an audience is.
  function addSubscriberPins(layer) {
    if (plottedClusters) { addClusterPins(layer); return }

    const filtering = locations.length > 0
    subscribers.forEach(s => {
      if (!isMappablePoint(s.latitude, s.longitude)) return
      const sizes = { active: 7, at_risk: 5, cold: 3 }
      const inRange = !filtering || inRangeIds.has(s.id)
      L.circleMarker([s.latitude, s.longitude], {
        radius: inRange ? (sizes[s.health_score] || 4) : 3,
        color: inRange ? '#0a0a0a' : '#a8a49a',
        fillColor: inRange ? (HEALTH_COLORS[s.health_score] || '#a8a49a') : '#d4d0c8',
        fillOpacity: inRange ? 1 : 0.45,
        weight: inRange ? 2 : 1,
      }).addTo(layer)
    })
  }

  /*
   * Server-aggregated pins, sized by how many contacts they stand for.
   *
   * One marker per contact is the wrong drawing for this data: city-level
   * coordinates put 500 people on one point, so 500 identical dots painted the
   * same pixel 500 times and a city of 500 looked exactly like a city of 4.
   * Area scales with the count - radius by square root, so the circle's area
   * rather than its width carries the number - and the tooltip gives the figure
   * for anyone who needs it exactly.
   */
  function addClusterPins(layer) {
    const maxTotal = plottedClusters.reduce((m, c) => Math.max(m, c.total ?? 0), 0) || 1
    const filtering = locations.length > 0

    plottedClusters.forEach(c => {
      const inRange = !filtering || clusterInRange(c)
      // The largest cluster sits at 20px, the smallest stays at least 5px so a
      // single contact is still clickable rather than a hairline.
      const scaled = 5 + 15 * Math.sqrt((c.total ?? 0) / maxTotal)

      // Coloured by whichever health band dominates the cluster. A mixed cluster
      // has no single honest colour, so the tooltip carries the split.
      const bands = [['active', c.active ?? 0], ['at_risk', c.at_risk ?? 0], ['cold', c.cold ?? 0]]
      const [dominant] = bands.sort((a, b) => b[1] - a[1])[0]

      const marker = L.circleMarker([c.lat, c.lng], {
        radius: inRange ? scaled : Math.max(4, scaled * 0.55),
        color: inRange ? '#0a0a0a' : '#a8a49a',
        fillColor: inRange ? (HEALTH_COLORS[dominant] || '#a8a49a') : '#d4d0c8',
        fillOpacity: inRange ? 0.85 : 0.4,
        weight: inRange ? 2 : 1,
      }).addTo(layer)

      const parts = bands.filter(([, n]) => n > 0).map(([k, n]) => `${n.toLocaleString()} ${k.replace('_', ' ')}`)
      marker.bindTooltip(
        `<strong>${(c.total ?? 0).toLocaleString()} contact${c.total === 1 ? '' : 's'}</strong>${parts.length ? `<br>${parts.join(' · ')}` : ''}`,
        { direction: 'top', offset: [0, -4] }
      )
    })
  }

  // ─── Rebuild all circles on the map ───
  function rebuildCircles(map) {
    gsapTweens.current.forEach(t => t.kill())
    gsapTweens.current = []

    circlesRef.current.forEach(c => { try { map.removeLayer(c) } catch { /* already removed */ } })
    circlesRef.current = []

    if (locations.length === 0) return

    const lats = locations.map(l => l.lat)
    const lngs = locations.map(l => l.lng)
    const maxDegOffset = Math.max(...locations.map(l => ((l.radius ?? 10) * 1609.34) / 111320))
    const bounds = L.latLngBounds(
      [Math.min(...lats) - maxDegOffset, Math.min(...lngs) - maxDegOffset],
      [Math.max(...lats) + maxDegOffset, Math.max(...lngs) + maxDegOffset]
    )

    locations.forEach((loc, i) => {
      const locRadius = loc.radius ?? 10
      const color = CIRCLE_COLORS[i % CIRCLE_COLORS.length]
      const center = [loc.lat, loc.lng]
      const circle = L.circle(center, {
        radius: 0, color, weight: 3, fillOpacity: 0.08, fillColor: color, dashArray: '6, 8',
      }).addTo(map)
      circlesRef.current.push(circle)
      animateCircleGrow(circle, locRadius * 1609.34, 0.5 + i * 0.1)
    })

    map.invalidateSize()
    try { map.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 }) } catch { /* bounds may be empty */ }
  }

  // ─── Helper: create a draggable marker at a location ───
  function createMarker(map, loc, index) {
    const color = CIRCLE_COLORS[index % CIRCLE_COLORS.length]
    const marker = L.marker([loc.lat, loc.lng], {
      draggable: true,
      icon: L.divIcon({
        className: '',
        html: `<div style="width:16px;height:16px;background:${color};border:3px solid #0a0a0a;border-radius:50%;cursor:grab;box-shadow:0 0 0 3px rgba(255,255,255,0.6);"></div>`,
        iconSize: [16, 16], iconAnchor: [8, 8],
      }),
    }).addTo(map)
    marker.on('dragend', (e) => {
      if (mapRef.current !== map || !markersRef.current.includes(marker)) return
      const { lat, lng } = e.target.getLatLng()
      if (!isMappablePoint(lat, lng)) return
      const id = loc[DRAFT_ID]
      const current = locationsRef.current
      const idx = current.findIndex(area => area[DRAFT_ID] === id)
      if (idx < 0) return
      // Move the actual audience area now; never wait for a descriptive label.
      const next = [...current]
      next[idx] = { ...current[idx], lat, lng, city: '', state: '', zip: '', label: '' }
      commitLocations(next)
      void labelLocation(id, lat, lng)
    })
    return marker
  }

  // ─── Rebuild all markers on the map ───
  function rebuildMarkers(map, locs) {
    markersRef.current.forEach(m => { try { map.removeLayer(m) } catch { /* already removed */ } })
    markersRef.current = []

    locs.forEach((loc, i) => {
      const m = createMarker(map, loc, i)
      markersRef.current.push(m)
    })
  }

  // ─── Map init & update ───
  useEffect(() => {
    if (!open) {
      if (mapRef.current) {
        gsapTweens.current.forEach(t => t.kill())
        gsapTweens.current = []
        mapRef.current.remove()
        mapRef.current = null
        markersRef.current = []
        circlesRef.current = []
        subscriberLayerRef.current = null
      }
      return
    }

    const mapEl = mapElementRef.current
    if (!mapEl) return

    if (!mapRef.current) {
      const timer = setTimeout(() => {
        const el = mapElementRef.current
        if (!el || mapRef.current) return

        const center = locations.length > 0 ? [locations[0].lat, locations[0].lng] : [39.8283, -98.5795]
        const map = L.map(el, {
          center, zoom: locations.length > 0 ? 10 : 4, zoomControl: true, attributionControl: true, scrollWheelZoom: false,
        })
        L.tileLayer(TILE_URL, {
          maxZoom: 18,
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a> &copy; <a href="https://carto.com/">CARTO</a>',
        }).addTo(map)
        mapRef.current = map
        map.invalidateSize()

        // Click-to-place commits coordinates immediately. Reverse lookup is
        // only a label, and can never add a point after a reset.
        map.on('click', (e) => {
          if (mapRef.current !== map) return
          const { lat, lng } = e.latlng
          const id = addLocationRef.current({ lat, lng, city: '', state: '', zip: '' })
          if (id !== null) void labelLocation(id, lat, lng)
        })

        rebuildCircles(map)
        rebuildMarkers(map, locations)

        const g = L.layerGroup()
        addSubscriberPins(g)
        g.addTo(map)
        subscriberLayerRef.current = g
      }, 150)
      return () => clearTimeout(timer)
    }

    const map = mapRef.current
    rebuildCircles(map)
    rebuildMarkers(map, locations)

    if (subscriberLayerRef.current) map.removeLayer(subscriberLayerRef.current)
    const g = L.layerGroup()
    addSubscriberPins(g)
    g.addTo(map)
    subscriberLayerRef.current = g
  /*
   * `clusters` is in the deps because it arrives after the panel opens - the
   * request starts on open, so the first paint has no pins and without this the
   * map stayed empty until the next radius change.
   */
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, locations, clusters])

  // ─── Location radius change: update a single circle ───
  function updateLocationRadius(index, newRadius) {
    const next = [...locationsRef.current]
    if (!next[index]) return
    next[index] = { ...next[index], radius: newRadius }
    commitLocations(next)
    if (mapRef.current && circlesRef.current[index]) {
      const circle = circlesRef.current[index]
      const proxy = { r: 0 }
      const tw = gsap.to(proxy, {
        r: newRadius * 1609.34, duration: 0.35, ease: 'power3.out',
        onUpdate: () => { try { circle.setRadius(proxy.r) } catch { /* circle may be gone */ } },
      })
      gsapTweens.current.push(tw)
    }
  }

  // ─── Actions ───
  function applyFilter() {
    const selection = publicLocations(locationsRef.current)
    if (selection.length === 0) return
    setAppliedLocations(selection)
    onChange({ locations: selection })
  }

  function clearFilter() {
    resetSearch()
    cancelPlacement()
    commitLocations([])
    setAppliedLocations([]); setOpen(false)
    onClear?.()
  }

  const selRadius = locations[safeIdx]?.radius ?? 10
  const fillPct = ((selRadius - 1) / 99) * 100

  // ─── Render ───
  return (
    <section aria-label={atlas ? "Audience Atlas" : "Geographic targeting"} className="border border-neutral-200 bg-white">
      {/*
        Closed with nothing applied, this is a pitch rather than a control.

        It used to be a white bar reading "Radius filter" with a small triangle,
        which is the same shape as every other form control on the page - so the
        most distinctive thing in the product looked like an advanced-options
        disclosure and went unopened. Nothing about it suggested a map.

        It stays closed by default even so, because open costs about 600px above
        the contacts table plus Leaflet, tiles and a summary query on every
        visit, and most sessions came here to find one person. The fix for
        discoverability is to say what is behind the door, not to remove it.
      */}
      {!open && !applied && !active && !draftChanged ? (
        <button
          aria-expanded={false}
          onClick={() => setOpen(true)}
          className="w-full text-left px-4 py-4 bg-white hover:bg-brutal-yellow/10 transition group"
        >
          <div className="flex items-start gap-3">
            <span className="shrink-0 border-3 border-brutal-fg bg-brutal-green text-white p-1.5">
              <MapPin size={16} />
            </span>
            <div className="min-w-0 flex-1">
              <p className={atlas ? "font-heading text-xl uppercase leading-tight" : "text-xs font-bold uppercase tracking-wider text-brutal-fg"}>{atlas ? "Audience Atlas" : "Filter by location"}</p>
              <p className="text-[11px] text-brutal-muted mt-0.5 normal-case">
                {atlas ? 'Know where your people are. Explore a city, compare markets or build a local audience.' : 'Draw a radius around any city and see who is inside it.'}
              </p>
              {mappedLabel && (
                <p className="text-[10px] font-bold uppercase tracking-wider text-brutal-green mt-1.5">{mappedLabel}</p>
              )}
            </div>
            <span className="shrink-0 self-center px-3 py-2 border-3 border-brutal-fg bg-brutal-yellow text-brutal-fg text-[10px] font-bold uppercase tracking-wider group-hover:shadow-brutal transition">
              Open the map
            </span>
          </div>
        </button>
      ) : (
        <button
          aria-expanded={open}
          onClick={() => {
            if (open) {
              resetSearch()
              cancelPlacement()
            }
            setOpen(!open)
          }}
          className={`w-full flex items-center gap-2.5 px-4 py-3 text-xs font-bold uppercase tracking-wider transition ${
            active || applied
              ? 'bg-brutal-green text-white border-brutal-fg'
              : 'bg-white text-brutal-fg hover:bg-brutal-yellow/20'
          }`}
        >
          <MapPin size={14} />
          {applied
            ? `${appliedLocations[0].city || 'Selected point'}${appliedLocations[0].state ? ', '+appliedLocations[0].state : ''}${appliedLocations.length > 1 ? ` +${appliedLocations.length - 1} more` : ''} · ${appliedLocations[0]?.radius ?? 10} mi`
            : atlas ? 'Audience Atlas' : 'Filter by location'}
          {draftChanged && <span className="normal-case text-xs font-medium">Unapplied edits</span>}
          <span className="ml-auto shrink-0">{open ? <ChevronUp size={16} aria-hidden="true"/> : <ChevronDown size={16} aria-hidden="true"/>}</span>
        </button>
      )}

      <div ref={panelRef} inert={!open} style={{ height: '0px', overflow: 'hidden' }} className="border-t border-neutral-200">
        <div className="p-3 sm:p-5 space-y-3">
          {atlas && <div className="bg-brutal-fg text-white border-l-4 border-brutal-yellow px-4 py-3">
            <p className="text-xs font-semibold uppercase tracking-widest text-brutal-yellow">02 / Audience Atlas</p>
            <h3 className="font-heading text-3xl leading-tight uppercase">Know where your people are.</h3>
            <p className="text-xs text-white/80 mt-1">Explore up to five areas. Preview first, then apply to Contacts.</p>
          </div>}
          <p className="text-xs text-neutral-600" aria-live="polite">{draftChanged ? (applied ? "Map preview changed. The contact list still uses the last applied areas." : "Preview your areas, then apply to filter contacts.") : applied ? "These areas are applied to the contact list." : "Choose a city, ZIP or map point to begin."}</p>
          {/* Search: city / place / ZIP + use my location */}
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-brutal-fg/60 mb-1.5">
              Add a city, place, or ZIP
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1 min-w-0">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-brutal-muted">
                  {searching ? <Loader2 size={15} className="animate-spin" /> : <Search size={15} />}
                </span>
                <input
                  type="text"
                  ref={searchInput}
                  aria-label="Search city, place or ZIP"
                  value={query}
                  onChange={e => reviewCity ? setQuery(e.target.value) : handleQueryChange(e.target.value)}
                  onKeyDown={handleKeyDown}
                  disabled={locations.length >= MAX_LOCATIONS}
                  placeholder={locations.length >= MAX_LOCATIONS ? `Max ${MAX_LOCATIONS} locations` : 'e.g. Los Angeles, CA or 90012'}
                  className="w-full pl-9 pr-3 py-2.5 bg-brutal-bg border-3 border-brutal-fg text-sm focus:outline-none focus:bg-brutal-yellow/10 placeholder:text-brutal-muted transition disabled:opacity-50"
                />
              </div>
              <button
                onClick={useMyLocation}
                disabled={locations.length >= MAX_LOCATIONS || geoLocating}
                className="shrink-0 px-3 py-2.5 border-3 border-brutal-fg bg-white text-brutal-fg font-bold text-[10px] uppercase tracking-wider hover:bg-brutal-yellow/20 disabled:opacity-40 disabled:cursor-not-allowed transition active:translate-y-0.5 flex items-center gap-1.5"
                title="Use my location"
                aria-label="Use my location"
              >
                {geoLocating ? <Loader2 size={14} className="animate-spin" /> : <LocateFixed size={14} />}
                <span className="hidden sm:inline">Near me</span>
              </button>
            </div>

            {reviewCity && (
              <div className="mt-2 space-y-2">
                {locations.length >= MAX_LOCATIONS ? <p role="status">Remove an area before adding another city.</p> : <>
                  <p className="text-sm">Check the city from your CSV or enter a U.S. venue ZIP. Pick a result, then set the radius.</p>
                  {locations.length > 0 && <p className="text-sm">This will add an area alongside the ones already on your map.</p>}
                  <button type="button" disabled={query.trim().length < 3} onClick={() => handleQueryChange(query)}
                    className="min-h-11 px-4 py-2 border-3 border-brutal-fg bg-brutal-yellow font-bold text-sm disabled:opacity-50">
                    Search U.S. map
                  </button>
                </>}
                <button type="button" onClick={resetSearch} className="min-h-11 px-3 text-sm underline">Cancel search</button>
              </div>
            )}
            {/* Suggestions */}
            {suggestions.length > 0 && (
              <ul className="mt-2 border-3 border-brutal-fg divide-y divide-brutal-fg/15 bg-white animate-fade-in">
                {suggestions.map((s, i) => (
                  <li key={`${s.lat},${s.lng},${i}`}>
                    <button
                      onClick={() => addLocation(s)}
                      className="w-full text-left px-3 py-2 flex items-center gap-2 hover:bg-brutal-yellow/20 transition"
                    >
                      <MapPin size={13} className="text-brutal-green shrink-0" />
                      <span className="text-xs font-bold">{s.label || `${s.city}, ${s.state}`}</span>
                      {s.zip && <span className="text-[10px] text-brutal-muted ml-auto">{s.zip}</span>}
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {searching && <p role="status" className="mt-1.5 text-xs text-brutal-muted">Looking up places…</p>}
            {!reviewCity && !searching && query.trim().length >= 3 && suggestions.length === 0 && (
              <p className="mt-1.5 text-[10px] font-bold text-brutal-red uppercase tracking-wider">
                {searchFailed
                  ? 'Lookup unavailable - check your connection and try again'
                  : 'No matches - try a city name or 5-digit ZIP'}
              </p>
            )}
          </div>

          {/* Location chips */}
          {locations.length > 0 && (
            <div className="flex flex-wrap gap-2 items-center">
              {locations.map((loc, i) => {
                const color = CIRCLE_COLORS[i % CIRCLE_COLORS.length]
                const isSelected = i === safeIdx
                const locRadius = loc.radius ?? 10
                return (
                  <div
                    key={loc[DRAFT_ID]}
                    ref={el => { chipsRef.current[i] = el }}
                    className={`flex items-center gap-1.5 px-2.5 py-1.5 border-2 text-[10px] font-bold uppercase tracking-wider transition cursor-pointer ${
                      isSelected
                        ? 'border-brutal-fg bg-brutal-yellow text-brutal-fg'
                        : 'border-brutal-fg bg-white text-brutal-fg/70 hover:bg-brutal-yellow/20'
                    }`}
                  >
                    <button type="button" aria-pressed={isSelected} onClick={() => setSelectedLocIdx(i)} className="inline-flex items-center gap-1.5 min-h-8 text-left"><span className="inline-block w-2 h-2 rounded-full border border-brutal-fg shrink-0" style={{ background: color }} /><span>{loc.city || 'Selected point'}{loc.state ? ', '+loc.state : ''}</span><span className="text-brutal-green">· {locRadius} mi</span></button>
                    <button
                      onClick={(e) => { e.stopPropagation(); removeLocation(loc[DRAFT_ID]) }}
                      className="ml-0.5 p-2 hover:bg-brutal-red/10 transition-colors"
                      aria-label={`Remove ${loc.city || 'location'}`}
                    >
                      <X size={12} />
                    </button>
                  </div>
                )
              })}
              {locations.length > 1 && (
                <button onClick={() => { cancelPlacement(); commitLocations([]); resetSearch() }}
                  className="px-2 py-1.5 border-2 border-brutal-fg text-[9px] font-bold uppercase tracking-wider text-brutal-red hover:bg-brutal-red/10 transition">
                  Clear draft areas
                </button>
              )}
            </div>
          )}

          {/* Per-location radius slider */}
          {locations.length > 0 && locations[safeIdx] && (
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-brutal-fg/60 mb-2">
                Radius {locations.length > 1 ? `· ${locations[safeIdx].city || `#${safeIdx + 1}`}` : ''}: <span className="text-brutal-green font-heading text-base">{selRadius} mi</span>
              </label>
              <input
                aria-label="Radius in miles"
                aria-valuetext={`${selRadius} miles`}
                type="range" min={1} max={100}
                value={selRadius}
                onChange={e => updateLocationRadius(safeIdx, Number(e.target.value))}
                className="w-full h-2.5 border-2 border-brutal-fg appearance-none cursor-pointer
                  [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:h-5
                  [&::-webkit-slider-thumb]:bg-brutal-green [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-brutal-fg
                  [&::-webkit-slider-thumb]:shadow-brutal [&::-webkit-slider-thumb]:cursor-pointer
                  [&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:h-5 [&::-moz-range-thumb]:bg-brutal-green
                  [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-brutal-fg [&::-moz-range-thumb]:cursor-pointer"
                style={{ background: `linear-gradient(to right, #2b7657 0%, #2b7657 ${fillPct}%, #e8e8e0 ${fillPct}%, #e8e8e0 100%)` }}
              />
            </div>
          )}

          {/* Preset chips */}
          {locations.length > 0 && locations[safeIdx] && (
            <div className="flex flex-wrap gap-2">
              <span className="text-[9px] font-bold uppercase tracking-wider text-brutal-muted self-center">Quick:</span>
              {PRESETS.map(mi => (
                <button
                  key={mi}
                  aria-pressed={selRadius === mi}
                  onClick={() => updateLocationRadius(safeIdx, mi)}
                  className={`px-3 py-1.5 border-2 text-[10px] font-bold uppercase tracking-wider transition ${
                    selRadius === mi
                      ? 'border-brutal-fg bg-brutal-green text-white'
                      : 'border-brutal-fg/30 text-brutal-muted hover:border-brutal-fg hover:text-brutal-fg'
                  }`}
                >
                  {mi} mi
                </button>
              ))}
            </div>
          )}

          {/* Live map */}
          <div className="border-3 border-brutal-fg overflow-hidden">
            <div className="bg-brutal-fg text-white px-3 py-1.5 flex flex-wrap items-center justify-between text-[10px] font-bold uppercase tracking-wider gap-x-3 gap-y-1">
              <span>{locations.length === 0 ? 'Click the map to drop a pin' : `${locations.length} location${locations.length !== 1 ? 's' : ''}`}</span>
              {/*
                Says "your contacts" explicitly. The dots are health-coloured, so
                the common case is green - and green is also this UI's selection
                colour, which made a cleared filter look like it was still
                holding a selection. Naming what they are costs two words.
              */}
              {hasPlottable && (
                <span className="flex flex-wrap items-center gap-2">
                  {/*
                    With clusters, one circle is many contacts, so the legend has
                    to say that - otherwise a big dot reads as one important
                    person rather than five hundred ordinary ones.
                  */}
                  <span className="opacity-70">{plottedClusters ? 'Circle size = contacts:' : 'Your contacts:'}</span>
                  <span className="flex items-center gap-1"><span className="inline-block w-2 h-2 rounded-full border border-white/60" style={{background:'#2b7657'}} /> Active</span>
                  <span className="flex items-center gap-1"><span className="inline-block w-2 h-2 rounded-full border border-white/60" style={{background:'#f5e642'}} /> Risk</span>
                  <span className="flex items-center gap-1"><span className="inline-block w-2 h-2 rounded-full border border-white/60" style={{background:'#e03131'}} /> Cold</span>
                  {locations.length > 0 && (
                    <span className="flex items-center gap-1 opacity-70"><span className="inline-block w-2 h-2 rounded-full border border-white/40" style={{background:'#d4d0c8'}} /> Outside</span>
                  )}
                </span>
              )}
            </div>
            {/*
              `isolation: isolate` is what keeps the map under the dashboard header.

              Leaflet assigns its own stacking: panes sit at z-index 400-700 and
              controls at 1000, all set by leaflet.css. This container previously
              had no position, z-index or isolation, so it created no stacking
              context and those values competed directly against the header's
              `z-40` (DashboardLayout.jsx) in the root context. 400 beats 40, so
              scrolling up drew the map over the nav.

              Isolating here forms a stacking context whose children cannot
              escape it, so Leaflet's internal ordering stays internal and the
              whole map composites as one layer at the container's own level.

              Deliberately not fixed by raising the header instead: the header
              would then have to outrank 1000, and the mobile drawer at z-50 and
              the modals above it would each need raising to stay above the
              header. Containing the one component that imports foreign CSS is
              the smaller and more durable change.
            */}
            <div
              ref={mapElementRef}
              className={atlas ? "h-[320px] sm:h-[420px]" : "h-[250px] sm:h-[340px]"}
              style={{ width: '100%', background: '#e8e8e0', touchAction: 'auto', isolation: 'isolate' }}
            />
          </div>
          <p className="text-[10px] text-brutal-muted -mt-2">
            Tap or click the map to add a pin. Drag a pin to adjust it. {sourceFiltered && 'Map markers show all workspace locations; counts respect the selected location source.'}
          </p>

          {/* Hero count / coverage summary */}
          {atlas && locations.length > 0 && <AtlasEvidence matched={inRange} eligible={emailEligibleInRange} loading={summaryLoading} areaCount={locations.length} maxRadius={maxRadius} draftChanged={draftChanged} sourceFiltered={sourceFiltered}/>}
          {!atlas && locations.length > 0 && sourceFiltered && <div className="border border-neutral-200 p-3 space-y-1" aria-live="polite"><p className="text-sm font-medium">Source-matched contacts in range</p><p className="text-2xl font-semibold tabular-nums">{sourceRangeLabel(inRange, summaryLoading)}</p></div>}
          {!atlas && locations.length > 0 && !sourceFiltered && (
            hasPlottable ? (
              <div className="border-3 border-brutal-fg bg-brutal-green text-white px-4 py-3 flex items-center justify-between gap-3">
                <div className="flex items-baseline gap-2 min-w-0">
                  <Users size={20} className="shrink-0 self-center" />
                  <span className="font-heading text-4xl sm:text-5xl leading-none flex items-center gap-2">
                    {sampling && '~'}<AnimatedStat value={totalInRange} />
                    {/*
                      The number keeps its last value while a new one is being
                      fetched rather than blanking, so dragging the slider reads
                      as a figure catching up rather than the panel flickering.
                    */}
                    {summaryLoading && <Loader2 size={16} className="animate-spin opacity-70" />}
                  </span>
                  <span className="text-[11px] font-bold uppercase tracking-wider opacity-90">
                    contacts<br className="hidden sm:inline" /> in range
                  </span>
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider opacity-80 text-right shrink-0">
                  {locations.length} area{locations.length !== 1 ? 's' : ''}<br />up to {maxRadius} mi
                  {/*
                    Said out loud only when it is still an estimate. Silence used
                    to mean "this is a total", which was the problem: the tilde
                    was easy to miss and nothing else admitted to the sampling.
                  */}
                  {sampling && <><br /><span className="opacity-90">{countSource === 'clusters' ? 'estimated from map clusters' : `estimated from ${subscribers.length} loaded`}</span></>}
                </span>
              </div>
            ) : (
              <div className="border-3 border-brutal-fg bg-brutal-surface px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-brutal-fg/70 flex items-center gap-2">
                <MapPin size={14} className="text-brutal-green" />
                Targeting {locations.length} area{locations.length !== 1 ? 's' : ''} · up to {maxRadius} mi radius
              </div>
            )
          )}

          {validCoverage && (
            <div className="border border-neutral-200 p-3 space-y-2 text-sm">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="font-medium">Workspace recorded coordinate pairs</span>
                <span className="font-semibold tabular-nums">{coverage.located.toLocaleString()} / {coverage.total.toLocaleString()}</span>
              </div>
              {coverage.total > 0 && <progress className="w-full h-2 accent-brutal-green" max={coverage.total} value={coverage.located} aria-label="Contacts with coordinates" />}
              <p className="text-xs text-neutral-600">{(coverage.total - coverage.located).toLocaleString()} contacts lack a recorded pair. This count does not verify coordinate accuracy or valid ranges.</p>
            </div>
          )}
          {!atlas && locations.length > 0 && (
            <div className="border border-neutral-200 p-3 space-y-1" aria-live="polite">
              <p className="text-sm font-medium">Confirmed email-eligible contacts in range</p>
              <p className="text-2xl font-semibold tabular-nums text-brutal-green">{summaryLoading ? 'Calculating…' : emailEligibleInRange == null ? 'Unavailable' : emailEligibleInRange.toLocaleString()}</p>
              <p className="text-xs text-neutral-600">Geographic matches include all contact statuses. Email eligibility uses confirmation, consent and suppression rules. Other filters may reduce your actual audience. This is not a delivery guarantee.</p>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-3 pt-2 border-t border-brutal-fg/20">
            <button
              onClick={applyFilter}
              disabled={locations.length === 0 || loading}
              className={atlas ? "flex-1 min-h-11 px-3 py-2.5 border border-brutal-fg bg-brutal-yellow text-brutal-fg text-sm font-semibold disabled:opacity-40 focus-visible:outline-2" : "flex-1 px-4 py-2.5 border-3 border-brutal-fg bg-brutal-green text-white font-bold text-xs uppercase tracking-wider hover:shadow-brutal disabled:opacity-40 disabled:cursor-not-allowed transition active:translate-y-0.5"}
            >
              {loading ? 'Loading contacts…' : atlas ? 'Apply to Contacts' : 'Apply geographic filter'}
            </button>
            {(applied || locations.length > 0) && (
              <button
                onClick={clearFilter}
                className="px-4 py-2.5 border-3 border-brutal-fg bg-white text-brutal-fg font-bold text-xs uppercase tracking-wider hover:bg-brutal-red/10 transition"
              >
                Clear filter
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

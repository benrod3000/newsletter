import { prepareCsv } from "../../utils/chunkCsv"
import { useEffect, useState, useRef, useMemo } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { contactEntry } from '../../lib/contact-entry'
import { useAuthStore } from '../../stores/authStore'
import { subscribersAPI, savedFiltersAPI, getAuthToken } from '../../lib/api'
import { EmptyState, LoadingState } from '../../components/ux'
import { useToast } from '../../components/Toast'
import SubscriberDetailPanel from '../../components/SubscriberDetailPanel'
import { useCommandAction } from '../../components/useCommandAction'
import { relativeTime } from '../../lib/time'
import GeoFilter from '../../components/GeoFilter'
import AudienceCompare from '../../components/AudienceCompare'
import ListDraftAction from '../../components/ListDraftAction'
import ImportAudienceSummary, { CsvCities } from '../../components/ImportAudienceSummary'
import { verifiedReach } from '../../lib/email-reach'
import AudienceReceipt from '../../components/AudienceReceipt'
import { validateContactPage, collectMatchingContactIds, populateNewList } from '../../lib/filtered-contact-ids'
import ContactPagination from '../../components/ContactPagination'
import { MapPin } from 'lucide-react'
import { formatDistance } from '../../lib/geo'
import { normalizeRadiusFilter, radiusStorageKey, readRadiusFilter, writeRadiusFilter } from '../../lib/radius-storage'
import Btn from '../../components/ui/Button'
import ConfirmModal from '../../components/ConfirmModal'
import PromptModal from '../../components/PromptModal'
import { STATUS_FILTERS, HEALTH_STYLES } from './Subscribers/constants'

import { LOCATION_SOURCES, isLocationSource, sourceResponseMatches } from '../../lib/location-source'

export default function SubscribersPage() {
  const { workspaceId, email, role } = useAuthStore()
  const storageKey = radiusStorageKey(workspaceId, email)
  const location = useLocation()
  const entry = contactEntry(location.search)
  if (entry.invalid) return <div role="alert" className="border border-neutral-200 p-5 space-y-3"><p>Invalid contact filter. No audience was selected.</p><Link to="/dashboard/subscribers" className="text-brutal-green underline">Open Contacts normally</Link></div>
  return <WorkspaceContacts key={JSON.stringify([storageKey, location.search, role])} workspaceId={workspaceId} storageKey={storageKey} entry={entry} role={role} openImport={new URLSearchParams(location.search).get('import') === 'csv'} />
}

function WorkspaceContacts({ workspaceId, storageKey, entry, role, openImport }) {
  const canEdit = role === 'owner' || role === 'editor'
  const toast = useToast()
  const [subscribers, setSubscribers] = useState([])
  const [total, setTotal] = useState(0)
  const [requestLoading, setLoading] = useState(true)
  const [resolvedFilterKey, setResolvedFilterKey] = useState(null)
  const [error, setError] = useState(null)
  const [statusFilter, setStatusFilter] = useState('')
  const [coordinateSource, setCoordinateSource] = useState(entry.source)
  const [search, setSearch] = useState('')
  const [showAddForm, setShowAddForm] = useState(false)
  const [newSubscriber, setNewSubscriber] = useState({ email: '', first_name: '', last_name: '' })
  const [saving, setSaving] = useState(false)
  const [removingId, setRemovingId] = useState(null)
  const [selectedSubscriber, setSelectedSubscriber] = useState(null)
  const { action, consume } = useCommandAction()

  // Listen for command palette actions
  useEffect(() => {
    if (!action) return
    const id = action.id
    consume()
    if (id === 'add-subscriber' && canEdit) setShowAddForm(true)
    // Through the same confirmation as the button. Triggering a full export of
    // personal data from a keyboard palette, with no count and no pause, is the
    // version of this that most deserves one.
    else if (id === 'export-csv' && canEdit) setConfirmExport(true)
    else if (id === 'import-csv' && canEdit) setShowImport(true)
  }, [action?.timestamp])

  // CSV import
  const [showImport, setShowImport] = useState(openImport && (role === 'owner' || role === 'editor'))
  const [importCsvText, setImportCsvText] = useState('')
  const [importConsent, setImportConsent] = useState(false)
  const [importConfirmed, setImportConfirmed] = useState(false)
  const [importing, setImporting] = useState(false)
  const [readingCsv, setReadingCsv] = useState(false)
  const csvReadVersion = useRef(0)
  const [importResult, setImportResult] = useState(null)
  const [importProgress, setImportProgress] = useState(null)
  const [dragActive, setDragActive] = useState(false)

  // Bulk selection
  const [selectedIds, setSelectedIds] = useState(new Set())
  const [bulkRemoving, setBulkRemoving] = useState(false)
  const [bulkTagging, setBulkTagging] = useState(false)
  // Destructive actions and free-text input go through in-app dialogs rather
  // than window.confirm/prompt.
  const [confirmBulkRemove, setConfirmBulkRemove] = useState(false)
  const [confirmRemoveId, setConfirmRemoveId] = useState(null)
  const [tagPromptOpen, setTagPromptOpen] = useState(false)
  const [showListPicker, setShowListPicker] = useState(false)
  const [bulkMoving, setBulkMoving] = useState(false)
  const [newListPromptOpen, setNewListPromptOpen] = useState(false)
  const [exclusions, setExclusions] = useState(null)
  const [emailReach, setEmailReach] = useState(null)
  const [savedAudience, setSavedAudience] = useState(null)
  const [filterListPromptOpen, setFilterListPromptOpen] = useState(false)
  const [confirmExport, setConfirmExport] = useState(false)
  const [subscriberLists, setSubscriberLists] = useState([])
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  // Geo-radius filter
  const [geoFilter, setGeoFilter] = useState(() => entry.explicit ? (entry.radius ?? null) : readRadiusFilter(storageKey))
  const atlasSearch = useRef(null)
  const cityRequest = useLocation().state?.atlasCity
  useEffect(() => {
    if (entry.geography && !entry.radius && cityRequest?.workspaceId === workspaceId &&
        typeof cityRequest?.label === 'string' && cityRequest.label.trim() && cityRequest.label.length <= 304) {
      atlasSearch.current?.openCity(cityRequest.label)
    }
  }, [entry.geography, entry.radius, cityRequest, workspaceId])
  const [mapVersion, setMapVersion] = useState(0)
  function updateGeoFilter(filter, resetMap = false) {
    const normalized = normalizeRadiusFilter(filter)
    setGeoFilter(normalized)
    writeRadiusFilter(storageKey, normalized)
    if (resetMap) setMapVersion(version => version + 1)
  }
  /*
   * What the radius picker draws and counts with.
   *
   * Both used to be derived in the browser from `subscribers` - the fifty rows
   * this page has loaded. On 10,312 contacts that is a 0.5% sample: the map drew
   * whoever sorted to the top of page one, and dropping a pin on Denver, where
   * 500 contacts live, reported "~2 subscribers in range". `clusters` is every
   * contact coordinate in the workspace, aggregated; `inRange` is the exact count
   * inside the current radius, both from the database.
   */
  const [listRevision, setListRevision] = useState(0)
  const [geoSummary, setGeoSummary] = useState(null)
  const [geoPreview, setGeoPreview] = useState({ open: false, locations: [] })
  const geoPreviewAreas = (geoPreview.locations ?? [])
    .filter(l => Number.isFinite(l.lat) && Number.isFinite(l.lng))
    .map(l => `${l.lat},${l.lng},${l.radius ?? 10}`)
    .join(';')
  const sameWorkspace = geoSummary !== null && geoSummary.listRevision === listRevision && geoSummary.workspaceId === workspaceId && geoSummary.coordinateSource === coordinateSource
  const matchingSummary = sameWorkspace && geoSummary?.areas === geoPreviewAreas
  const geoClusters = sameWorkspace ? geoSummary.clusters : null
  const geoInRange = matchingSummary ? geoSummary.inRange : null
  const geoEmailEligible = matchingSummary ? geoSummary.emailEligibleInRange : null
  const geoCoverage = sameWorkspace ? geoSummary.coverage : null
  const geoSummaryLoading = geoPreview.open && !!workspaceId && !matchingSummary
  // geoLoading removed: it tracked the duplicate load that no longer happens.
  // The GeoFilter spinner now reads the page's own `loading`, which is the
  // request it was always meant to be reporting on.
  /**
   * Sequence number for list requests, so a slow earlier response cannot
   * overwrite a newer one.
   *
   * Applying a radius fired two loads at once - one directly from the
   * GeoFilter's onChange and one from the effect below, which watches
   * geoFilter. The direct call read the state it was in the middle of setting,
   * so it requested the *unfiltered* list, and whichever finished last won.
   * The unfiltered query counts 10,310 rows with count:exact and is reliably
   * the slower of the two, so it usually landed second and replaced the seven
   * matches with everybody - which is exactly what "it says 7 and shows all"
   * looks like.
   *
   * The duplicate call is gone (see the GeoFilter props below), and this makes
   * the remaining ordering safe rather than relying on it.
   */
  const loadSeq = useRef(0)

  // Audience segments
  const [segments, setSegments] = useState([])
  const [segmentsLoading, setSegmentsLoading] = useState(true)
  // Which saved filter is currently applied, so the UI can show it and offer
  // a way back. Cleared by any manual filter change below.
  const [activeSegmentId, setActiveSegmentId] = useState(null)
  const [segmentName, setSegmentName] = useState('')
  const [savingSegment, setSavingSegment] = useState(false)
  const [page, setPage] = useState(1)
  const [perPage, setPerPage] = useState(25)
  function changePage(next) { setSelectedIds(new Set()); setPage(next) }
  function changePageSize(next) { setSelectedIds(new Set()); setPage(1); setPerPage(next) }
  const filterKey = JSON.stringify([listRevision, workspaceId, statusFilter, dateFrom, dateTo, geoFilter, page, perPage, search, coordinateSource])
  const loading = requestLoading || filterKey !== resolvedFilterKey

  useEffect(() => {
    const timer = setTimeout(() => { if (workspaceId) loadSubscribers() }, 250)
    document.title = 'Contacts | Veloce'
    return () => {
      clearTimeout(timer)
      // Invalidate all outstanding requests, including those started after this effect.
      // eslint-disable-next-line react-hooks/exhaustive-deps
      loadSeq.current++
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspaceId, statusFilter, dateFrom, dateTo, geoFilter, page, perPage, search, coordinateSource, listRevision])

  useEffect(() => {
    if (!workspaceId) return
    const token = getAuthToken()
    fetch(`${import.meta.env.VITE_API_URL || 'https://newsletter-core.vercel.app'}/api/clients/${workspaceId}/subscriber-lists`, {
      headers: { Authorization: `Bearer ${token}` }
    }).then(r => r.json()).then(d => setSubscriberLists(d.lists || d || []))
      // Swallowed, this left "Add to List" showing only "+ New list from
      // selection", which reads as "this workspace has no lists".
      .catch((err) => console.error('Failed to load subscriber lists:', err))
    // Through the API client so an expired session redirects to sign in rather
    // than silently rendering an empty filter bar.
    setSegmentsLoading(true)
    savedFiltersAPI.list(workspaceId)
      .then(({ data }) => setSegments(data?.segments || data?.data?.segments || []))
      .catch(() => setSegments([]))
      .finally(() => setSegmentsLoading(false))
  }, [workspaceId])

  // Debounce radius requests and associate every result with its workspace and
  // selection. A previous result can supply background map clusters but never
  // the exact count for a different selection. Cleanup ignores obsolete replies.
  useEffect(() => {
    if (!workspaceId || !geoPreview.open) return
    let cancelled = false
    const t = setTimeout(() => {
      subscribersAPI
        .geoSummary(workspaceId, { ...(geoPreviewAreas ? { areas: geoPreviewAreas } : {}), ...(coordinateSource !== 'all' ? { coordinate_source: coordinateSource } : {}) })
        .then(({ data }) => {
          if (cancelled) return
          const payload = data?.data ?? data ?? {}
          if (!sourceResponseMatches(coordinateSource, payload)) throw new Error('Location source filter unavailable')
          setGeoSummary({
            workspaceId, listRevision, coordinateSource, areas: geoPreviewAreas, clusters: payload.clusters ?? [],
            inRange: Number.isSafeInteger(payload.inRange) && payload.inRange >= 0 ? payload.inRange : null,
            emailEligibleInRange: Number.isSafeInteger(payload.emailEligibleInRange) && payload.emailEligibleInRange >= 0 ? payload.emailEligibleInRange : null,
            coverage: payload.coverage ?? null,
          })
        })
        .catch((err) => {
          if (cancelled) return
          setGeoSummary(previous => ({
            workspaceId, listRevision, coordinateSource, areas: geoPreviewAreas,
            clusters: previous?.listRevision === listRevision && previous.workspaceId === workspaceId && previous.coordinateSource === coordinateSource ? previous.clusters : null,
            inRange: null,
          }))
          console.error('Failed to load geo summary:', err)
        })
    }, 350)

    return () => {
      cancelled = true
      clearTimeout(t)
    }
  }, [workspaceId, geoPreview.open, geoPreviewAreas, coordinateSource, listRevision])

  /**
   * The filter currently on screen, as query params.
   *
   * One definition, used by the table load, the export and the build-a-list
   * action, so those three cannot disagree about what the operator is looking
   * at. They did: the table filtered by radius, the export by status only.
   */
  function activeFilterParams() {
    const params = {}
    if (coordinateSource !== 'all') params.coordinate_source = coordinateSource
    if (statusFilter) params.status = statusFilter
    if (dateFrom) params.joined_after = dateFrom
    if (dateTo) params.joined_before = dateTo
    if (search.trim()) params.search = search.trim()
    if (geoFilter?.locations?.length) {
      // Every area, as `lat,lng,radiusMiles` triples. This sent locations[0]
      // only, so a second area was drawn on the map, listed in a chip, counted
      // in "targeting 2 areas" - and excluded from the query. Picking Oceanside
      // at 10mi (nobody) alongside Encinitas at 100mi (eight people) returned
      // zero contacts and rendered the empty state over a workspace of 10,310.
      params.areas = geoFilter.locations
        .filter((l) => Number.isFinite(l.lat) && Number.isFinite(l.lng))
        .map((l) => `${l.lat},${l.lng},${l.radius ?? 10}`)
        .join(';')
    }
    return params
  }

  /** How the current geo selection reads in a sentence, for prompts and labels. */
  const appliedReach = !loading && !error ? verifiedReach(total, emailReach) : null

  function describeAreas() {
    const locs = geoFilter?.locations ?? []
    if (locs.length === 0) return ''
    if (locs.length === 1) {
      const [a] = locs
      return `within ${a.radius ?? 10} mi of ${a.city || 'the selected point'}`
    }
    return `across ${locs.length} areas`
  }

  /** True when anything is narrowing the list, so the UI can say what it will act on. */
  const filterActive = Boolean(coordinateSource !== 'all' || statusFilter || dateFrom || dateTo || search.trim() || geoFilter)

  async function loadSubscribers() {
    const seq = ++loadSeq.current
    setLoading(true)
    setError(null)
    try {
      // The radius lives on the location, not on the payload - GeoFilter emits
      // `{ locations: [{ lat, lng, radius, ... }] }` and each area carries its
      // own. Reading `geoFilter.radius` gave undefined, axios dropped the param,
      // and the API fell back to its 10-mile default: pick 25 miles and you
      // silently got 10. See activeFilterParams().
      const params = { ...activeFilterParams(), limit: perPage, offset: (page - 1) * perPage }
      if (params.areas) params.include_email_reach = 1
      const { data } = await subscribersAPI.list(workspaceId, params)
      if (seq !== loadSeq.current) return // A newer request has already answered.
      if (!sourceResponseMatches(coordinateSource, data)) throw new Error('Location source filter unavailable')
      validateContactPage(data, params.offset, params.limit)
      setSubscribers(data.subscribers)
      setExclusions(params.areas ? data.email_exclusions : null)
      setEmailReach(params.areas ? data.email_eligible : null)
      setTotal(data.total)
    } catch (err) {
      if (seq !== loadSeq.current) return
      console.error('Failed to load subscribers:', err)
      setSubscribers([])
      setTotal(0)
      setError('Could not load contacts. Try again.')
    } finally {
      if (seq === loadSeq.current) { setResolvedFilterKey(filterKey); setLoading(false) }
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / perPage))

  async function addSubscriber() {
    if (!newSubscriber.email.trim()) { toast.addToast('Please enter an email', 'warning'); return }
    setSaving(true)
    try {
      await subscribersAPI.create(workspaceId, newSubscriber)
      setNewSubscriber({ email: '', first_name: '', last_name: '' })
      setShowAddForm(false)
      setListRevision(value => value + 1)
      toast.addToast('Added to your audience.', 'success')
    } catch (err) {
      const apiErr = err?.response?.data?.error
      toast.addToast(typeof apiErr === 'object' ? apiErr?.message : apiErr || 'Could not add the contact. Try again.', 'error')
    } finally { setSaving(false) }
  }

  async function removeSubscriber(id) {
    setRemovingId(id)
    try {
      await subscribersAPI.remove(workspaceId, id)
      setListRevision(value => value + 1)
      setSubscribers((prev) => prev.filter((s) => s.id !== id))
      setTotal((prev) => Math.max(0, prev - 1))
      setSelectedSubscriber(null)
      toast.addToast('Removed from your audience.', 'success')
    } catch (err) {
      const apiErr = err?.response?.data?.error
      toast.addToast(typeof apiErr === 'object' ? apiErr?.message : apiErr || 'Could not remove the contact. Try again.', 'error')
    } finally {
      setRemovingId(null)
    }
  }

  function toggleSelect(id) {
    setSavedAudience(null)
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function selectAll() {
    setSavedAudience(null)
    if (selectedIds.size === subscribers.length) {
      setSelectedIds(new Set())
    } else {
      setSelectedIds(new Set(subscribers.map((s) => s.id)))
    }
  }

  /**
   * Create a list and put the current selection in it, in one step.
   *
   * Two calls rather than one endpoint, because the API has no
   * create-with-members route and inventing one for this is more surface than
   * the feature needs. The order matters: if the member add fails, the list
   * still exists and is visible in the picker, so a retry is "move to list"
   * rather than a duplicate-name 409.
   */
  /**
   * Every contact matching the current filter, not just the page on screen.
   *
   * Selection is per-page, so "select all" on a radius matching 400 people means
   * 50. Building a list out of a filter is the whole point of drawing a circle
   * on a map, so the filter - not the checkbox state - is the input.
   *
   * Pages through the same endpoint the table uses, so the set is exactly what
   * was on screen. 1000 is the server's per-request ceiling.
   */
  async function fetchAllMatchingIds() {
    const filters = activeFilterParams()
    return collectMatchingContactIds(total, async (offset, limit) => {
      const { data } = await subscribersAPI.list(workspaceId, { ...filters, limit, offset })
      if (!sourceResponseMatches(coordinateSource, data)) throw new Error('Location source filter unavailable')
      return data
    })
  }

  async function createListFromFilter(name) {
    setFilterListPromptOpen(false)
    if (!canEdit || loading || error || !filterActive || !total || bulkMoving) return
    setSavedAudience(null)
    setBulkMoving(true)
    try {
      const ids = await fetchAllMatchingIds()
      if (ids.length === 0) {
        toast.addToast('No contacts match this filter.', 'error')
        return
      }
      const saved = await createListWithMembers(name, ids)
      if (saved) setSavedAudience({ ...saved, filterKey })
    } catch {
      toast.addToast('Could not verify the full selection. Refresh your filters and try again (maximum 25,000 contacts).', 'error')
    } finally {
      setBulkMoving(false)
    }
  }

  async function createListWithMembers(name, ids) {
    const token = getAuthToken()
    const base = import.meta.env.VITE_API_URL || 'https://newsletter-core.vercel.app'
    const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }

    const createRes = await fetch(`${base}/api/clients/${workspaceId}/subscriber-lists`, {
      method: 'POST', headers, body: JSON.stringify({ name }),
    })
    if (!createRes.ok) {
      // 409 is the common one and is worth saying plainly - the name is taken.
      toast.addToast(
        createRes.status === 409
          ? `A list called "${name}" already exists.`
          : `Could not create the list (HTTP ${createRes.status}).`,
        'error'
      )
      return
    }
    const created = await createRes.json().catch(() => null)
    const list = created?.list ?? created?.data?.list ?? created
    if (!list?.id) {
      toast.addToast('List created, but the response had no id - add the members from the picker.', 'error')
      return
    }

    const { complete, added } = await populateNewList(ids, batch =>
      fetch(`${base}/api/clients/${workspaceId}/subscriber-lists/${list.id}/members`, {
        method: 'POST', headers, body: JSON.stringify({ subscriber_ids: batch }),
      })
    )
    setSubscriberLists((prev) => [...prev, list])
    if (!complete) {
      toast.addToast(
        `Created "${name}". Confirmed ${added.toLocaleString()} of ${ids.length.toLocaleString()} additions. Check the list before sending. Use Add to List for missing contacts.`,
        'error'
      )
      return
    }
    setSelectedIds(new Set())
    toast.addToast(`Created "${name}" with ${added} contact${added === 1 ? '' : 's'}.`, 'success')
    return { id: list.id, name: list.name || name, added }
  }

  async function createListFromSelection(name) {
    setNewListPromptOpen(false)
    if (!canEdit || loading || error || bulkMoving || !selectedIds.size) return
    const ids = Array.from(selectedIds)
    if (!ids.every(id => subscribers.some(contact => contact.id === id))) return
    setSavedAudience(null)
    setBulkMoving(true)
    try {
      const saved = await createListWithMembers(name, ids)
      if (saved && saved.added === ids.length) setSavedAudience({ ...saved, filterKey, fromSelection: true })
    } catch {
      toast.addToast('Failed to create the list.', 'error')
    } finally {
      setBulkMoving(false)
    }
  }

  async function bulkTag(tag) {
    setTagPromptOpen(false)
    setBulkTagging(true)
    try {
      const token = getAuthToken()
      const res = await fetch(`${import.meta.env.VITE_API_URL || 'https://newsletter-core.vercel.app'}/api/clients/${workspaceId}/subscribers/tags/bulk`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ subscriberIds: Array.from(selectedIds), tag }),
      })
      const data = await res.json()
      if (res.ok && data.ok) {
        toast.addToast(`Newly tagged ${data.tagged} contacts with "${tag}"`, 'success')
        setSelectedIds(new Set())
      } else {
        toast.addToast(data.partial ? `Tagged ${data.tagged} contacts before failing. Retry to apply the remaining tags.` : data.error || 'Could not tag contacts', 'error')
      }
    } catch {
      toast.addToast('Could not tag contacts', 'error')
    } finally {
      setBulkTagging(false)
    }
  }

  async function bulkRemove() {
    setConfirmBulkRemove(false)
    setBulkRemoving(true)
    try {
      const res = await subscribersAPI.bulkRemove(workspaceId, Array.from(selectedIds))
      // Trust the server's count: ids the workspace doesn't own are filtered out.
      const removed = res?.data?.deleted ?? 0
      const remaining = selectedIds.size - removed
      setSelectedIds(new Set())
      setListRevision(value => value + 1)
      toast.addToast(`Removed ${removed} contacts.${remaining > 0 ? ` ${remaining} not removed (protected or unavailable).` : ''}`, remaining > 0 ? 'warning' : 'success')
    } catch (err) {
      const apiErr = err?.response?.data?.error
      toast.addToast(typeof apiErr === 'object' ? apiErr?.message : apiErr || 'Bulk delete failed', 'error')
    } finally {
      setBulkRemoving(false)
    }
  }

  // ─── Audience segments ───
  async function saveSegment() {
    if (!segmentName.trim()) return
    setSavingSegment(true)
    try {
      const filters = {}
      if (coordinateSource !== 'all') filters.coordinateSource = coordinateSource
      if (statusFilter) filters.status = statusFilter
      if (search.trim()) filters.search = search.trim()
      if (dateFrom) filters.dateFrom = dateFrom
      if (dateTo) filters.dateTo = dateTo
      if (geoFilter) filters.geoFilter = geoFilter
      const { data } = await savedFiltersAPI.create(workspaceId, { name: segmentName.trim(), filters })
      const saved = data?.segment || data?.data?.segment
      toast.addToast(`Saved filter "${segmentName.trim()}"`, 'success')
      setSegmentName('')
      if (saved) setSegments(prev => [saved, ...prev])
      setActiveSegmentId(saved?.id ?? null)
    } catch (err) {
      const apiErr = err?.response?.data?.error
      toast.addToast(typeof apiErr === 'object' ? apiErr?.message : apiErr || 'Failed to save filter', 'error')
    }
    finally { setSavingSegment(false) }
  }

  function applySegment(s) {
    const f = s.filters || {}
    if (f.coordinateSource !== undefined && !isLocationSource(f.coordinateSource)) { toast.addToast('Invalid saved location source. Filter not applied.', 'error'); return }
    const radius = normalizeRadiusFilter(f.geoFilter)
    if (f.geoFilter && !radius) {
      toast.addToast('This saved filter has an invalid radius. It was not applied.', 'error')
      return
    }
    setPage(1)
    setSelectedIds(new Set())
    setCoordinateSource(f.coordinateSource || 'all')
    setStatusFilter(f.status || '')
    setSearch(f.search || '')
    setDateFrom(f.dateFrom || '')
    setDateTo(f.dateTo || '')
    updateGeoFilter(radius, true)
    setActiveSegmentId(s.id)
  }

  function clearSegment() {
    setPage(1)
    setSelectedIds(new Set())
    setCoordinateSource('all')
    setStatusFilter('')
    setSearch('')
    setDateFrom('')
    setDateTo('')
    updateGeoFilter(null, true)
    setActiveSegmentId(null)
  }

  async function removeSegment(id, name) {
    try {
      await savedFiltersAPI.remove(workspaceId, id)
      setSegments(prev => prev.filter(s => s.id !== id))
      if (activeSegmentId === id) setActiveSegmentId(null)
      toast.addToast(`Removed "${name}"`, 'success')
    } catch {
      toast.addToast('Failed to remove filter', 'error')
    }
  }

  /**
   * Export contacts as CSV.
   *
   * Pass `{ selection: true }` to export only the ticked rows. Without it the export
   * follows the current status filter, which is what the header button means.
   *
   * These were the same action before, offered from the bulk bar - so ticking five
   * contacts and pressing Export produced the entire list. Two call sites now, each
   * saying which set it means.
   */
  async function exportCsv({ selection = false } = {}) {
    if (!canEdit) return
    if (!selection && (loading || error)) { toast.addToast('Load the matching contacts before exporting.', 'error'); return }
    const ids = selection ? [...selectedIds] : []
    if (selection && ids.length === 0) return

    try {
      // Not selection-or-status. Export takes the filter the table is showing,
      // because "Export CSV" sitting above a filtered list means "export this".
      // It previously sent status and nothing else, so with a radius applied and
      // seven contacts on screen it downloaded all 10,310.
      const params = selection ? { ids: ids.join(',') } : activeFilterParams()

      const response = await subscribersAPI.exportCsv(workspaceId, params)
      if (!selection && coordinateSource !== 'all' && response.headers?.['x-velo-coordinate-source'] !== coordinateSource) throw new Error('Location source filter unavailable')
      const blob = response.data
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = selection
        ? `subscribers-selected-${ids.length}.csv`
        : `subscribers-${workspaceId.slice(0, 8)}.csv`
      a.click()
      window.URL.revokeObjectURL(url)
      toast.addToast(selection ? `Exported ${ids.length} contacts` : 'Exported CSV', 'success')
    } catch (err) {
      // The route answers 400 with a reason - too many selected, a malformed id -
      // and those are worth showing rather than flattening to "failed".
      let apiErr = err?.response?.data?.error
      // responseType is blob, so an error body arrives as a Blob rather than JSON.
      if (err?.response?.data instanceof Blob) {
        try { apiErr = JSON.parse(await err.response.data.text())?.error } catch { apiErr = null }
      }
      toast.addToast(apiErr || 'Could not export contacts. Try again.', 'error')
    }
  }

  /**
   * Rows per request. The CSV is sent as a JSON string and Vercel rejects
   * bodies over roughly 4.5 MB at the edge, before the function runs, so a
   * large file cannot go up in one piece however high the server's row limit
   * is. 5,000 rows is well under that ceiling and matches the server's cap.
   */
  const preview = useMemo(() => prepareCsv(importCsvText), [importCsvText])
  const ready = Boolean(preview && !preview.error)
  const allowPermission = ready && preview.ignored.length === 0

  async function importSubscribers() {
    if (importing || readingCsv) return
    if (!ready) return
    const { chunks, rows: rowCount } = preview
    setImporting(true)
    setImportResult(null)
    setImportProgress({ done: 0, total: chunks.length, rows: rowCount })

    // Totals accumulate across chunks so the panel reports the whole file
    // rather than whichever piece happened to go last.
    const totals = { invalid: preview.invalid, processed: 0, existing: 0, duplicates: 0, skipped: 0, skippedDetails: [] }

    try {
      for (let i = 0; i < chunks.length; i++) {
        const { data } = await subscribersAPI.importCsv(workspaceId, chunks[i], importConfirmed, allowPermission && importConsent)
        totals.processed += data?.processed || 0
        totals.existing += data?.existing || 0
        totals.duplicates += data?.duplicates || 0
        totals.skipped += data?.skipped || 0
        if (data?.skippedDetails?.length && totals.skippedDetails.length < 20) {
          totals.skippedDetails.push(...data.skippedDetails.slice(0, 20 - totals.skippedDetails.length))
        }
        setImportProgress({ done: i + 1, total: chunks.length, rows: rowCount })
      }
      setImportResult({ ...totals, cities: preview.cities })
      setImportCsvText('')
      setImportConsent(false)
      setImportConfirmed(false)
      toast.addToast(`Added ${totals.processed.toLocaleString()} new contact${totals.processed === 1 ? '' : 's'}. ${totals.existing.toLocaleString()} already present.`, 'success')
    } catch (err) {
      const failure = err?.response?.data
      // A failed request can still have committed earlier 500-row batches.
      // Include the server-confirmed partial count, never the requested count.
      totals.processed += Number(failure?.processed) || 0
      totals.existing += Number(failure?.existing) || 0
      const apiErr = failure?.error
      const msg = typeof apiErr === 'object' ? apiErr?.message : apiErr
      // Earlier chunks and earlier batches can already be committed, so say what landed rather than
      // implying the whole file failed.
      setImportResult({ ...totals, error: msg || "Import failed" })
      toast.addToast(
        `${msg || 'Import failed'}${totals.processed ? ` (${totals.processed.toLocaleString()} new contacts added before the failure)` : ''}`,
        'error'
      )
    } finally {
      // Refresh even after an interrupted upload. A prior batch may have committed.
      // The list effect uses the current filters, including changes made mid-upload.
      setListRevision(value => value + 1)
      setImporting(false)
      setImportProgress(null)
    }
  }

  function replaceCsvText(value) {
    csvReadVersion.current += 1
    setReadingCsv(false)
    setImportCsvText(value)
    setImportConsent(false)
    setImportConfirmed(false)
    setImportResult(null)
  }

  function handleFileDrop(e) {
    e.preventDefault()
    if (importing) return
    const file = e.dataTransfer?.files?.[0] || e.target?.files?.[0]
    if (!file) return
    replaceCsvText('')
    const version = csvReadVersion.current
    setReadingCsv(true)
    const reader = new FileReader()
    reader.onload = (ev) => {
      if (version === csvReadVersion.current) replaceCsvText(String(ev.target.result ?? ''))
    }
    reader.onerror = () => {
      if (version !== csvReadVersion.current) return
      setReadingCsv(false)
      toast.addToast('Could not read CSV file', 'error')
    }
    reader.readAsText(file)
    if (e.target?.type === 'file') e.target.value = ''
  }

  return (
    <div className="dashboard-stack">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h2 className="text-3xl font-semibold tracking-tight leading-tight"><span className="text-brutal-green">Contacts</span></h2>
        {canEdit && <div className="flex flex-wrap gap-2 max-w-full">
          {/*
            Export sits beside Import, where someone looking for it would look.

            It existed only inside the bulk action bar, which renders when at least
            one contact is ticked - so the feature was invisible unless you happened
            to select something first, and it is not a bulk action: `exportCsv`
            ignores the selection entirely and exports whatever the current filter
            matches. Offering it there implied it would export the ticked rows.
          */}
          {/*
            Asks first. This was `onClick={exportCsv}`, which both exported
            immediately and passed the click event in as the options object -
            harmless only because destructuring `selection` off a SyntheticEvent
            happens to give undefined.

            One press downloaded every contact in the workspace: names, phone
            numbers, consent state. That is a file that then exists on a laptop,
            in a downloads folder, in a backup. It is also recorded in the audit
            log as a subscriber export, so it is an action worth being sure
            about.
          */}
          {canEdit && <Btn
            variant="secondary"
            size="md"
            disabled={loading || Boolean(error)}
            onClick={() => setConfirmExport(true)}
            title={filterActive ? 'Export the contacts matching your filter' : 'Export all contacts'}
          >
            Export CSV
          </Btn>}
          <Btn
            variant="secondary"
            size="md"
            disabled={importing}
            onClick={() => {
              if (showImport) replaceCsvText('')
              setShowImport(!showImport)
            }}
          >
            {showImport ? (importing ? 'Importing…' : 'Close import') : 'Import CSV'}
          </Btn>
          <Btn
            variant="primary"
            size="md"
            onClick={() => setShowAddForm(!showAddForm)}
          >
            + Add Contact
          </Btn>
        </div>}
      </div>

      {/* CSV Import */}
      {canEdit && showImport && (
        <div className="border border-neutral-200 bg-white p-4 sm:p-6 space-y-6">
          <h4 className="text-xl font-semibold tracking-tight">Import Contacts (CSV)</h4>

          {/* Visual CSV template */}
          <div className="border border-neutral-200/20 bg-brutal-bg overflow-hidden">
            <div className="flex items-center justify-between px-4 py-2 border-b-2 border-brutal-fg/20 bg-brutal-surface">
              <p className="text-xs font-medium">template.csv</p>
              <button
                onClick={() => {
                  // latitude/longitude are optional but are what make radius
                  // search work for imported contacts - nothing looks them up
                  // afterwards, so a row without them never appears on the map.
                  const csv = 'email,first_name,last_name,phone_number,country,region,city,postal_code,timezone,latitude,longitude\njane@example.com,Jane,Doe,+15125550199,US,California,Los Angeles,90001,America/Los_Angeles,34.0522,-118.2437\njohn@example.com,John,Smith,+12125550199,US,New York,New York,10001,America/New_York,40.7128,-74.0060'
                  const blob = new Blob([csv], { type: 'text/csv' })
                  const url = URL.createObjectURL(blob)
                  const a = document.createElement('a')
                  a.href = url; a.download = 'subscribers-template.csv'; a.click()
                  URL.revokeObjectURL(url)
                }}
                className="text-xs font-medium px-2 py-1 border border-brutal-fg bg-white hover:bg-brutal-yellow/20 transition"
              >
                ⬇ Download Template
              </button>
            </div>
            <div className="p-4 overflow-x-auto">
              <table className="w-full text-[10px] font-mono border-collapse">
                <thead>
                  <tr className="border-b border-brutal-fg/20">
                    <th className="text-left font-bold px-2 py-1 text-brutal-green">email *</th>
                    <th className="text-left font-bold px-2 py-1 text-brutal-muted">first_name</th>
                    <th className="text-left font-bold px-2 py-1 text-brutal-muted">last_name</th>
                    <th className="text-left font-bold px-2 py-1 text-brutal-muted">phone_number</th>
                    <th className="text-left font-bold px-2 py-1 text-brutal-muted">country</th>
                    <th className="text-left font-bold px-2 py-1 text-brutal-muted">region</th>
                    <th className="text-left font-bold px-2 py-1 text-brutal-muted">city</th>
                    <th className="text-left font-bold px-2 py-1 text-brutal-muted">timezone</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b border-brutal-fg/10">
                    <td className="px-2 py-1.5">jane@example.com</td>
                    <td className="px-2 py-1.5">Jane</td>
                    <td className="px-2 py-1.5">Doe</td>
                    <td className="px-2 py-1.5">+15125550199</td>
                    <td className="px-2 py-1.5">US</td>
                    <td className="px-2 py-1.5">California</td>
                    <td className="px-2 py-1.5">Los Angeles</td>
                    <td className="px-2 py-1.5">America/Los_Angeles</td>
                  </tr>
                  <tr>
                    <td className="px-2 py-1.5">john@example.com</td>
                    <td className="px-2 py-1.5">John</td>
                    <td className="px-2 py-1.5">Smith</td>
                    <td className="px-2 py-1.5">+12125550199</td>
                    <td className="px-2 py-1.5">US</td>
                    <td className="px-2 py-1.5">New York</td>
                    <td className="px-2 py-1.5">New York</td>
                    <td className="px-2 py-1.5">America/New_York</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <p className="text-xs font-bold text-brutal-muted uppercase tracking-wider">
            Paste CSV or drag a .csv file. Must include an <strong>email</strong> column. Optional: first_name, last_name, phone_number (10 digits), country, region, city, postal_code, timezone, and <strong>latitude / longitude</strong> - include those two if you want imported contacts to appear in radius searches
          </p>
          <div
            onDragOver={(e) => { e.preventDefault(); setDragActive(true) }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => { setDragActive(false); handleFileDrop(e) }}
            className={`border-2 border-dashed p-8 text-center cursor-pointer transition ${
              dragActive ? 'border-brutal-green bg-brutal-green/5' : 'border-brutal-fg/30 hover:border-brutal-fg'
            } ${importCsvText ? 'bg-brutal-green/10 border-brutal-green border-solid' : ''}`}
          >
            <input
              type="file"
              disabled={importing}
              accept=".csv"
              onChange={handleFileDrop}
              className="hidden"
              id="csv-file-input"
            />
            <label htmlFor="csv-file-input" className="cursor-pointer">
              <p className="text-sm font-bold uppercase tracking-wider text-brutal-muted">
                {readingCsv ? 'Reading file...' : importCsvText ? (ready ? 'CSV ready' : 'Check CSV') : 'Drop CSV file here or click to browse'}
              </p>
            </label>
          </div>
          <textarea
            aria-label="CSV data"
            value={importCsvText}
            disabled={importing}
            onChange={(e) => replaceCsvText(e.target.value)}
            rows={6}
            placeholder="Or paste CSV here...&#10;email,first_name,last_name&#10;jane@example.com,Jane,Doe"
            className="w-full px-4 py-3 bg-brutal-bg border border-neutral-200 text-sm font-mono focus-visible:outline-2 resize-y placeholder:text-brutal-muted"
          />
          {preview && !importing && (
            <div role="status" className="border border-brutal-fg p-4 text-sm space-y-2 break-words">
              {preview.error ? <p>{preview.error}</p> : (
                <>
                  <p className="font-bold">File preview · {preview.unique.toLocaleString()} unique email {preview.unique === 1 ? 'address' : 'addresses'}</p>
                  <p>Checked on this device. Existing contacts stay unchanged when you import.</p>
                  {preview.restricted > 0 && (
                    <div className="border-l-4 border-brutal-yellow pl-3 space-y-1">
                      <p className="font-semibold">Check email restrictions before sending</p>
                      <p>{preview.restricted.toLocaleString()} {preview.restricted === 1 ? 'row shows' : 'rows show'} an opt-out, delivery restriction or missing permission. Check {preview.restrictionRows.length === 1 ? 'row' : 'rows'} {preview.restrictionRows.join(', ')}{preview.restricted > 3 ? ' and more' : ''}.</p>
                      {preview.restrictedPairs.length > 0 && <p>Restrictions differ for the same address. Compare rows {preview.restrictedPairs.map(pair => pair.join(' and ')).join(', ')}. Keep the restriction in place.</p>}
                      <p>Importing won’t update existing contacts. Check their permissions in Contacts before your next broadcast.</p>
                    </div>
                  )}
                  {preview.duplicates > 0 && <p>Repeated email rows: {preview.duplicates.toLocaleString()}. Compare {preview.duplicateRows.map(pair => pair.join(' and ')).join(', ')}{preview.duplicates > 3 ? ' and more' : ''}.</p>}
                  {preview.invalid > 0 && <p>Missing or invalid email: {preview.invalid.toLocaleString()}. These records won’t upload. Check rows {preview.invalidRows.join(', ')}{preview.invalid > 5 ? ' and more' : ''}.</p>}
                  {(preview.invalid > 0 || preview.duplicates > 0 || preview.restricted > 0) && <p className="text-xs text-neutral-600">Count the header as row 1 and include blank rows. A line break inside a quoted cell stays in the same row.</p>}
                  {preview.ignored.length > 0 && (
                    <p>Ignored columns: {preview.ignored.slice(0, 6).join(', ')}{preview.ignored.length > 6 ? ' and more' : ''}. Marketing permission is off for this file. Importing won’t apply opt-outs to existing contacts.</p>
                  )}
                </>
              )}
            </div>
          )}
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              disabled={importing || readingCsv}
              checked={importConfirmed}
              onChange={(e) => setImportConfirmed(e.target.checked)}
              id="import-confirmed"
              className="w-4 h-4 accent-brutal-fg"
            />
            <label htmlFor="import-confirmed" className="text-xs font-bold text-brutal-fg/60 uppercase tracking-wider">
              Mark new contacts as confirmed
            </label>
          </div>
          <p className="text-sm text-neutral-700">
            This sets a list status without verifying the inbox. The import sends no verification email.
            Marketing permission is recorded separately below.
          </p>
          {/*
            Consent is asserted here rather than assumed. Imported rows used to land
            with no consent recorded, which once sending began enforcing consent read
            as "declined" for people nobody had asked - 10,300 rows needed a backfill.
            Leaving this unticked stores the contacts but does not make them mailable,
            which is the safe direction.
          */}
          <div className="flex items-start gap-2">
            <input
              type="checkbox"
              disabled={importing || readingCsv || !allowPermission}
              checked={importConsent && allowPermission}
              onChange={(e) => setImportConsent(e.target.checked)}
              id="import-consent"
              className="w-4 h-4 mt-0.5 accent-brutal-fg"
            />
            <label htmlFor="import-consent" className="text-xs font-bold text-brutal-fg/60 uppercase tracking-wider leading-relaxed">
              These contacts gave me permission to email them
              <span className="block text-[10px] text-brutal-muted normal-case tracking-normal mt-0.5">
                Check this only if every new contact opted in and the file uses supported columns. For mixed lists or extra columns, leave it unchecked. New contacts won’t get marketing emails. Existing contacts stay unchanged.
              </span>
            </label>
          </div>
          {importProgress && importProgress.total > 1 && (
            <div className="border border-brutal-fg p-3 bg-brutal-bg text-sm space-y-2">
              <div className="flex items-center justify-between text-xs font-medium">
                <span>Uploading {importProgress.rows.toLocaleString()} rows</span>
                <span className="text-brutal-muted">Part {importProgress.done} of {importProgress.total}</span>
              </div>
              <div className="h-2 border border-neutral-200 bg-white" role="progressbar"
                aria-valuenow={importProgress.done} aria-valuemin={0} aria-valuemax={importProgress.total}>
                <div className="h-full bg-brutal-green transition-all"
                  style={{ width: `${Math.round((importProgress.done / importProgress.total) * 100)}%` }} />
              </div>
            </div>
          )}
          {importResult && (
            <div className="border border-brutal-fg p-3 bg-brutal-bg text-sm">
              {!importResult.error && <h3 className="font-heading text-xl uppercase mb-1">Import complete</h3>}
              {importResult.error && <p role="alert" className="mb-2 font-bold">{importResult.error}</p>}
              <span className="font-bold">New contacts: {importResult.processed.toLocaleString()}</span>
              {importResult.existing > 0 && (
                <span className="text-brutal-muted ml-3">Already present (unchanged): {importResult.existing.toLocaleString()}</span>
              )}
              {importResult.duplicates > 0 && (
                <span className="text-brutal-muted ml-3">Repeated in a batch: {importResult.duplicates.toLocaleString()}</span>
              )}
              {importResult.invalid > 0 && <span className="ml-3">Invalid email records excluded: {importResult.invalid.toLocaleString()}</span>}
              {importResult.skipped > 0 && (
                <span className="text-brutal-muted ml-3">Import warnings: {importResult.skipped.toLocaleString()}</span>
              )}
              {!importResult.error && importResult.processed + importResult.existing > 0 && (
                <>
                  <CsvCities cities={importResult.cities} onExplore={label => atlasSearch.current?.openCity(label)} />
                  <ImportAudienceSummary workspaceId={workspaceId} />
                </>
              )}
              {!importResult.error && importResult.processed + importResult.existing > 0 && (
                <p className="mt-3 border-t border-neutral-300 pt-3">The import didn’t create a list. To draft for a group, select contacts below and choose <strong>Add to List</strong>, then <strong>+ New list from selection</strong>. You’ll review email eligibility before sending.</p>
              )}
            </div>
          )}
          <Btn
            variant="primary"
            size="md"
            onClick={importSubscribers}
            disabled={importing || readingCsv || !ready}
            loading={importing}
          >
            {importing
              ? (importProgress && importProgress.total > 1
                  ? `Importing ${importProgress.done}/${importProgress.total}...`
                  : 'Importing...')
              : 'Import Contacts'}
          </Btn>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex max-w-full border border-neutral-200 overflow-x-auto">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.value}
              aria-pressed={statusFilter === f.value}
              onClick={() => { setPage(1); setSelectedIds(new Set()); setActiveSegmentId(null); setStatusFilter(f.value) }}
              className={`shrink-0 px-4 py-2 text-xs font-medium border-r border-brutal-fg last:border-r-0 transition ${
                statusFilter === f.value
                  ? 'bg-brutal-yellow text-brutal-fg'
                  : 'bg-white text-brutal-muted hover:text-brutal-fg'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        {/*
          Labelled, because a date input cannot carry a placeholder. These were
          bare inputs with a `title`, which is a hover tooltip - so on a phone
          they were two blank boxes between the status pills and the search
          field with nothing to say what they were or that they took a date.
        */}
        <div className="flex flex-wrap items-end gap-2 max-w-full">
          <label className="flex flex-col gap-1">
            <span className="text-xs font-medium text-brutal-muted">Joined after</span>
            <input type="date" value={dateFrom} onChange={(e) => { setPage(1); setSelectedIds(new Set()); setActiveSegmentId(null); setDateFrom(e.target.value) }}
              className="px-3 py-2 bg-white border border-neutral-200 text-xs font-bold focus-visible:outline-2" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs font-medium text-brutal-muted">Joined before</span>
            <input type="date" value={dateTo} onChange={(e) => { setPage(1); setSelectedIds(new Set()); setActiveSegmentId(null); setDateTo(e.target.value) }}
              className="px-3 py-2 bg-white border border-neutral-200 text-xs font-bold focus-visible:outline-2" />
          </label>
          {(dateFrom || dateTo) && (
            <button
              onClick={() => { setPage(1); setSelectedIds(new Set()); setActiveSegmentId(null); setDateFrom(''); setDateTo('') }}
              className="px-2 py-2 border border-neutral-200 bg-white text-xs font-medium text-brutal-red hover:bg-brutal-red/10 transition"
            >
              Clear
            </button>
          )}
        </div>
        <input
          type="text"
          value={search}
          onChange={(e) => { setPage(1); setSelectedIds(new Set()); setActiveSegmentId(null); setSearch(e.target.value) }}
          placeholder="Search by email or name..."
          aria-label="Search contacts"
          className="w-full sm:flex-1 min-w-0 max-w-sm px-4 py-2.5 bg-white border border-neutral-200 text-sm focus-visible:outline-2 focus:bg-brutal-yellow/10 placeholder:text-brutal-muted"
        />
        {!loading && !error && (
          <span className="text-xs font-bold text-brutal-muted uppercase tracking-wider ml-auto">
            {total.toLocaleString()} total
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 border border-neutral-200 bg-neutral-50 p-3">
        <label htmlFor="coordinate-source" className="text-sm font-medium">Saved location source</label>
        <select id="coordinate-source" value={coordinateSource} onChange={e => { setPage(1); setSelectedIds(new Set()); setActiveSegmentId(null); setCoordinateSource(e.target.value) }} className="text-sm border border-neutral-200 p-2 bg-white max-w-full min-h-10 focus-visible:outline-2">
          {LOCATION_SOURCES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <span className="text-xs text-neutral-600">Device and IP locations are not verified addresses.</span>
      </div>
      {/* Geo-radius filter */}
      {/*
        Both handlers only set state. They used to also call loadSubscribers()
        directly, which read the geoFilter it was in the middle of setting and
        so requested the unfiltered list - a second, racing request whose slower
        count:exact scan usually landed last and put all 10,310 rows back. The
        effect above already reloads when geoFilter changes; one path is enough.

        Page resets to 1 because the filtered set is far smaller: applying a
        radius while on page 3 of 10,310 otherwise lands past the end of seven
        results and shows an empty table.
      */}
      <GeoFilter
        key={mapVersion}
        defaultOpen={entry.geography}
        searchRef={atlasSearch}
        atlas
        initialLocations={geoFilter?.locations}
        onChange={(geo) => {
          setPage(1)
          setSelectedIds(new Set())
          updateGeoFilter(geo)
          setActiveSegmentId(null)
        }}
        onClear={() => {
          setPage(1)
          setSelectedIds(new Set())
          updateGeoFilter(null)
          setActiveSegmentId(null)
        }}
        loading={loading}
        active={!!geoFilter}
        subscribers={subscribers}
        total={filterActive ? null : total}
        clusters={geoClusters}
        inRange={geoInRange}
        emailEligibleInRange={geoEmailEligible}
        coverage={geoCoverage}
        summaryLoading={geoSummaryLoading}
        sourceFiltered={coordinateSource !== 'all'}
        onPreview={setGeoPreview}
      />

      {geoFilter?.locations?.length > 1 && <AudienceCompare key={JSON.stringify([listRevision, workspaceId, geoFilter.locations, coordinateSource, statusFilter, dateFrom, dateTo, search.trim()])} workspaceId={workspaceId} locations={geoFilter.locations} source={coordinateSource} otherFilters={Boolean(statusFilter || dateFrom || dateTo || search.trim())} />}

      {/*
        What to do with the contacts a filter just found.

        Drawing a circle on a map and then having no way to act on the result is
        the gap this closes. Both actions take the filter, not the checkboxes -
        selection is per-page, so ticking "all" on a radius matching 400 people
        selects 50 of them, and that is not what anyone means by all.

        Shown only when something is actually narrowing the list, so it does not
        offer to make a list of every contact in the workspace by default.
      */}
      {filterActive && <AudienceReceipt
        key={filterKey}
        workspaceId={workspaceId}
        selection={geoFilter?.locations?.length ? { areas: activeFilterParams().areas, coordinate_source: coordinateSource } : undefined}
        total={total}
        emailReach={emailReach}
        exclusions={exclusions}
        loading={loading}
        failed={Boolean(error)}
        areas={geoFilter?.locations ?? []}
        sourceLabel={coordinateSource === 'all' ? '' : LOCATION_SOURCES.find(([value]) => value === coordinateSource)?.[1] || 'Selected source'}
        otherFilters={Boolean(statusFilter || dateFrom || dateTo || search.trim())}
        canEdit={canEdit}
        busy={bulkMoving}
        onCreateList={() => setFilterListPromptOpen(true)}
        onExport={() => setConfirmExport(true)}
      />}

      {canEdit && !loading && !error && !bulkMoving && selectedIds.size === 0 && savedAudience?.filterKey === filterKey &&
        (savedAudience.fromSelection || (filterActive && savedAudience.added === total)) && <ListDraftAction workspaceId={workspaceId} list={savedAudience} />}

      {/* Save the current filter values under a name, for re-use. */}
      {filterActive && (
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={segmentName}
            onChange={e => setSegmentName(e.target.value)}
            placeholder="Name this filter..."
            maxLength={60}
            className="flex-1 max-w-xs px-3 py-1.5 bg-white border border-neutral-200 text-xs focus-visible:outline-2 focus:bg-brutal-yellow/10"
          />
          <button
            onClick={saveSegment}
            disabled={!segmentName.trim() || savingSegment}
            className="px-3 py-1.5 border border-neutral-200 bg-brutal-green text-white font-bold text-[10px] uppercase tracking-wider hover:border-neutral-400 disabled:opacity-40 transition"
          >
            {savingSegment ? 'Saving...' : 'Save filter'}
          </button>
        </div>
      )}

      {/*
        Saved filters. Named sets of the filter values above, re-run against
        Contacts when clicked - not a stored group of people. That is Lists,
        which is a different thing with a different page.

        Previously these rendered as unlabelled chips that appeared only once one
        existed, with no indication that clicking one did anything or that one
        was currently applied. Which is why "how do I browse a segment" had no
        obvious answer: it was already possible and looked like decoration.
      */}
      {segmentsLoading ? (
        <div className="flex gap-2">
          {[1, 2, 3].map(i => (
            <div key={i} className="w-20 h-6 border border-neutral-200/10 bg-brutal-surface/50 animate-pulse" />
          ))}
        </div>
      ) : segments.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-brutal-muted">
            Saved filters {'·'} click to apply
          </p>
          <div className="flex flex-wrap gap-2 items-center">
            {segments.map(s => {
              const active = activeSegmentId === s.id
              return (
                <span
                  key={s.id}
                  className={`inline-flex items-center border border-neutral-200 text-xs font-medium transition ${
                    active ? 'bg-brutal-yellow' : 'bg-white hover:bg-brutal-yellow/20'
                  }`}
                >
                  <button
                    onClick={() => applySegment(s)}
                    className="px-2.5 py-1"
                    aria-pressed={active}
                  >
                    {s.name}
                  </button>
                  <button
                    onClick={() => removeSegment(s.id, s.name)}
                    aria-label={`Remove saved filter ${s.name}`}
                    title="Remove this saved filter"
                    className="px-1.5 py-1 border-l-2 border-brutal-fg hover:bg-brutal-red hover:text-white transition"
                  >
                    ×
                  </button>
                </span>
              )
            })}
            {activeSegmentId && (
              <button
                onClick={clearSegment}
                className="px-2.5 py-1 border-2 border-dashed border-brutal-fg/50 text-xs font-medium text-brutal-muted hover:border-brutal-fg hover:text-brutal-fg transition"
              >
                Clear filter
              </button>
            )}
          </div>
        </div>
      )}

      {/* Bulk action bar */}
      {canEdit && selectedIds.size > 0 && (
        <div className="sm:sticky sm:top-[57px] z-30 border border-neutral-200 bg-neutral-100 p-3 flex items-center gap-2 sm:gap-4 flex-wrap">
          <span className="text-sm font-bold uppercase tracking-wider">
            {selectedIds.size} selected
          </span>
          <span className="flex-1" />
          {canEdit && <Btn
            variant="secondary"
            size="md"
            onClick={() => exportCsv({ selection: true })}
          >
            Export {selectedIds.size} Selected
          </Btn>}
          <div className="relative">
            <button
              onClick={() => setShowListPicker(!showListPicker)}
              disabled={bulkMoving}
              className="px-4 py-2 bg-white border border-neutral-200 font-bold text-xs uppercase tracking-wider hover:border-neutral-400 transition disabled:opacity-50"
            >
              {bulkMoving ? 'Adding...' : 'Add to List'}
            </button>
            {showListPicker && (
              <div className="sm:absolute sm:top-full sm:right-0 mt-1 border border-neutral-200 bg-white shadow-lg z-40 min-w-[180px] max-w-full sm:max-w-none break-words">
                <div className="border-b-2 border-brutal-fg bg-brutal-yellow px-3 py-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider">Select List</span>
                </div>
                {/*
                  Creating the list from here is the point when a radius is
                  applied: the reason to select seven people in Encinitas is
                  usually to make them a list, and previously the only way was to
                  leave, create an empty list on another page, come back, and
                  re-select. The picker offered existing lists only.
                */}
                <button
                  onClick={() => { setShowListPicker(false); setNewListPromptOpen(true) }}
                  className="w-full text-left px-3 py-2 text-xs font-bold text-brutal-green hover:bg-brutal-green/10 border-b-2 border-brutal-fg/20"
                >
                  + New list from selection
                </button>
                {subscriberLists?.filter(list => !list.click_derived).map((list) => (
                  <button
                    key={list.id}
                    onClick={async () => {
                      setShowListPicker(false)
                      setBulkMoving(true)
                      try {
                        const token = getAuthToken()
                        const res = await fetch(`${import.meta.env.VITE_API_URL || 'https://newsletter-core.vercel.app'}/api/clients/${workspaceId}/subscriber-lists/${list.id}/members`, {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                          body: JSON.stringify({ subscriber_ids: Array.from(selectedIds) }),
                        })
                        // fetch only rejects on network failure, so without this a
                        // 403 or 500 still reported success. Reachable now that the
                        // endpoint requires the editor role.
                        const body = await res.json().catch(() => null)
                        if (!res.ok) {
                          toast.addToast(body?.partial ? `Added ${body.added} contacts before failing. Retry to add the rest.` : 'Could not add contacts', 'error')
                          return
                        }
                        const added = body?.added ?? 0
                        toast.addToast(`Added ${added} new contacts to "${list.name}"`, 'success')
                        setSelectedIds(new Set())
                      } catch {
                        toast.addToast('Could not move contacts', 'error')
                      } finally { setBulkMoving(false) }
                    }}
                    className="w-full text-left px-3 py-2 text-xs font-bold hover:bg-brutal-yellow/20 border-b border-brutal-fg/10 last:border-0"
                  >
                    {list.name}
                  </button>
                ))}
              </div>
            )}
          </div>
          <button
            onClick={() => setTagPromptOpen(true)}
            disabled={bulkTagging}
            className="px-4 py-2 border border-neutral-200 bg-brutal-green text-white font-bold text-xs uppercase tracking-wider hover:border-neutral-400 transition disabled:opacity-50"
          >
            {bulkTagging ? 'Tagging...' : 'Tag Selected'}
          </button>
          <button
            onClick={() => setConfirmBulkRemove(true)}
            disabled={bulkRemoving}
            className="px-4 py-2 bg-white border border-neutral-200 font-bold text-xs uppercase tracking-wider hover:opacity-80 disabled:opacity-50"
          >
            {bulkRemoving ? 'Deleting...' : `Delete ${selectedIds.size}`}
          </button>
          <button
            onClick={() => setSelectedIds(new Set())}
            className="text-xs font-medium hover:opacity-70"
          >
            Clear
          </button>
        </div>
      )}

      {/* Add form */}
      {canEdit && showAddForm && (
        <div className="border border-neutral-200 bg-white p-8 space-y-6">
          <h4 className="text-xl font-semibold tracking-tight">New Contact</h4>
          <div className="grid sm:grid-cols-3 gap-5">
            <div>
              <label className="block text-xs font-medium text-brutal-fg/60 mb-1.5">Email</label>
              <input
                type="email"
                value={newSubscriber.email}
                onChange={(e) => setNewSubscriber({ ...newSubscriber, email: e.target.value })}
                placeholder="subscriber@example.com"
                className="w-full px-4 py-2.5 bg-brutal-bg border border-neutral-200 text-sm focus-visible:outline-2 focus:bg-brutal-yellow/10 placeholder:text-brutal-muted"
                autoFocus
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-brutal-fg/60 mb-1.5">First name</label>
              <input
                type="text"
                value={newSubscriber.first_name}
                onChange={(e) => setNewSubscriber({ ...newSubscriber, first_name: e.target.value })}
                placeholder="Jane"
                className="w-full px-4 py-2.5 bg-brutal-bg border border-neutral-200 text-sm focus-visible:outline-2 focus:bg-brutal-yellow/10 placeholder:text-brutal-muted"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-brutal-fg/60 mb-1.5">Last name</label>
              <input
                type="text"
                value={newSubscriber.last_name}
                onChange={(e) => setNewSubscriber({ ...newSubscriber, last_name: e.target.value })}
                placeholder="Doe"
                className="w-full px-4 py-2.5 bg-brutal-bg border border-neutral-200 text-sm focus-visible:outline-2 focus:bg-brutal-yellow/10 placeholder:text-brutal-muted"
              />
            </div>
          </div>
          <p className="text-xs font-bold text-brutal-muted uppercase tracking-wider">
            Manually added contacts start as pending. Check marketing permission separately before sending.
          </p>
          <div className="flex gap-3">
            <Btn
              variant="primary"
              size="md"
              onClick={addSubscriber}
              disabled={saving}
              loading={saving}
            >
              {saving ? 'Adding...' : 'Add Contact'}
            </Btn>
            <Btn
              variant="secondary"
              size="md"
              onClick={() => setShowAddForm(false)}
            >
              Cancel
            </Btn>
          </div>
        </div>
      )}

      {/* List */}
      {loading ? (
        <LoadingState label="Loading contacts" />
      ) : error ? (
        <EmptyState
          title="Couldn't load contacts"
          description={error}
          action={{ label: 'Retry', onClick: () => loadSubscribers() }}
        />
      ) : subscribers.length === 0 ? (
        <EmptyState
          title={total === 0 && !filterActive ? 'Your audience starts here' : 'No matches'}
          description={
            total === 0 && !filterActive
              ? 'Import your contacts or create a signup form.'
              : 'Nothing matches that filter or search. Try different criteria.'
          }
          variant="subscribers"
          action={filterActive ? { label: 'Clear filters', onClick: clearSegment } : canEdit ? { label: '+ Add Contact', onClick: () => setShowAddForm(true) } : undefined}
        />
      ) : (
        <div className="border border-neutral-200 bg-white">
          <ContactPagination page={page} perPage={perPage} total={total} onPage={changePage} onSize={changePageSize} disabled={bulkMoving || bulkRemoving || bulkTagging}/>
          <div className="overflow-x-auto"><table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b border-neutral-200 bg-brutal-bg">
                {canEdit && <th className="w-12 p-2">
                  <input
                    type="checkbox"
                    checked={selectedIds.size === subscribers.length && subscribers.length > 0}
                    onChange={selectAll}
                    aria-label={selectedIds.size === subscribers.length && subscribers.length > 0 ? 'Deselect all contacts on this page' : 'Select all contacts on this page'}
                    disabled={bulkMoving || bulkRemoving || bulkTagging}
                    className="block size-6 accent-brutal-fg cursor-pointer"
                  />
                </th>}
                <th className="text-left p-3 font-bold text-xs uppercase tracking-wider"><span className="sm:hidden">Contact</span><span className="hidden sm:inline">Email</span></th>
                <th className="text-left p-3 font-bold text-xs uppercase tracking-wider hidden sm:table-cell">Name</th>
                <th className="text-left p-3 font-bold text-xs uppercase tracking-wider hidden sm:table-cell">Status</th>
                <th className="text-left p-3 font-bold text-xs uppercase tracking-wider hidden lg:table-cell">Location</th>
                <th className="text-left p-3 font-bold text-xs uppercase tracking-wider hidden md:table-cell">Phone</th>
                <th className="text-left p-3 font-bold text-xs uppercase tracking-wider hidden md:table-cell">Joined</th>
                {geoFilter && <th className="text-right p-3 font-bold text-xs uppercase tracking-wider hidden sm:table-cell">Distance</th>}
                <th className="text-right p-3 hidden sm:table-cell"></th>
              </tr>
            </thead>
            <tbody>
              {subscribers.map((s) => {
                const name = [s.first_name, s.last_name].filter(Boolean).join(' ')
                return (
                  <tr key={s.id} className="border-t border-neutral-200 hover:bg-neutral-50 cursor-pointer transition" onClick={() => setSelectedSubscriber(s)}>
                    {canEdit && <td className="p-2" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        checked={selectedIds.has(s.id)}
                        onChange={() => toggleSelect(s.id)}
                        aria-label={`Select ${s.email}`}
                        disabled={bulkMoving || bulkRemoving || bulkTagging}
                        className="block size-6 accent-brutal-fg cursor-pointer"
                      />
                    </td>}
                    <td className="p-3 font-medium min-w-0" title={s.email}>
                      <button type="button" className="w-full text-left break-all hover:underline focus-visible:outline-2" onClick={(e) => { e.stopPropagation(); setSelectedSubscriber(s) }}>
                        {name && <span className="block sm:hidden font-semibold break-words">{name}</span>}
                        <span className={name ? "block text-xs text-neutral-600 sm:text-sm sm:text-inherit" : "block"}>{s.email}</span>
                        <span className="block sm:hidden mt-1 text-xs font-normal text-neutral-600">{s.suppressed ? (s.suppressed_reason === 'unsubscribe' ? 'Unsubscribed' : 'Suppressed') : s.confirmed ? 'Confirmed' : 'Pending'}{geoFilter && <span className="text-brutal-green"> · {formatDistance(s.distance)}</span>}</span>
                        <span className="block sm:hidden text-xs font-medium text-brutal-green mt-2">View contact →</span>
                      </button>
                    </td>
                    <td className="p-3 text-brutal-muted hidden sm:table-cell" title={name || undefined}>{name || 'None'}</td>
                    <td className="p-3 hidden sm:table-cell" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center gap-2">
                        <span className={`text-xs font-bold px-2 py-1 border border-brutal-fg ${s.suppressed ? 'bg-brutal-bg text-brutal-fg' : s.confirmed ? 'bg-brutal-green text-white' : 'bg-brutal-yellow text-brutal-fg'}`}>
                          {s.suppressed ? (s.suppressed_reason === 'unsubscribe' ? 'unsubscribed' : 'suppressed') : s.confirmed ? 'confirmed' : 'pending'}
                        </span>
                        {s.health_score && HEALTH_STYLES[s.health_score] && (
                          <span className={`text-xs font-bold px-2 py-1 border border-brutal-fg ${HEALTH_STYLES[s.health_score]}`}>
                            {s.health_score === 'active' ? 'Active' : s.health_score === 'at_risk' ? 'At risk' : 'Cold'}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="p-3 text-[11px] text-brutal-muted hidden lg:table-cell">
                      {[s.city, s.region, s.postal_code].filter(Boolean).join(', ') || 'None'}
                    </td>
                    {/*
                      The Phone cell, which the header has always declared and the body
                      never rendered. Everything after Location was therefore shifted
                      one column left: the signup time sat under PHONE and the Remove
                      button under JOINED, which is what "things don't seem aligned"
                      was showing.

                      This used to read `s.phone || s.phone_number`, because two columns
                      held a number and both were real: `phone` was what a capture form
                      wrote, `phone_number` what CSV import wrote. Reading both was the
                      right call for a display cell, but it was a workaround for a split
                      that was doing real damage out of sight - every SMS query read
                      `phone`, which held no rows, so SMS could never reach anyone.

                      Migration 072 collapsed them onto `phone_number`. One column now,
                      stored as E.164.
                    */}
                    <td className="p-3 text-brutal-muted text-xs hidden md:table-cell">
                      {s.phone_number || 'None'}
                    </td>
                    <td className="p-3 text-brutal-muted text-xs hidden md:table-cell" title={s.created_at ? new Date(s.created_at).toLocaleDateString() : undefined}>
                      {relativeTime(s.created_at)}
                    </td>
                    {geoFilter && (
                      <td className="p-3 text-right hidden sm:table-cell">
                        <span className="text-xs font-bold text-brutal-green inline-flex items-center gap-1 whitespace-nowrap" title="Approximate straight-line distance">
                          <MapPin size={12} aria-hidden="true"/> {formatDistance(s.distance)}
                        </span>
                      </td>
                    )}
                    <td className="p-3 text-right hidden sm:table-cell" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => setConfirmRemoveId(s.id)}
                        disabled={removingId === s.id || s.suppressed !== false || s.consent_email_marketing !== true}
                        title={s.suppressed !== false || s.consent_email_marketing !== true ? 'Protected to preserve opt-outs and missing email permission' : undefined}
                        className="text-xs font-medium text-neutral-600 hover:text-brutal-red disabled:opacity-50"
                      >
                        {s.suppressed !== false || s.consent_email_marketing !== true ? 'Protected' : removingId === s.id ? 'Removing...' : 'Remove'}
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          </div>
          {totalPages > 1 && <ContactPagination page={page} perPage={perPage} total={total} onPage={changePage} onSize={changePageSize} position="bottom" disabled={bulkMoving || bulkRemoving || bulkTagging}/>}
        </div>
      )}

      <SubscriberDetailPanel
        key={selectedSubscriber?.id ?? 'closed'}
        subscriber={selectedSubscriber}
        onNameSaved={(id, fields) => {
          setSubscribers(prev => prev.map(s => s.id === id ? { ...s, ...fields } : s))
          setSelectedSubscriber(prev => prev?.id === id ? { ...prev, ...fields } : prev)
        }}
        onClose={() => setSelectedSubscriber(null)}
        onRemove={(id) => setConfirmRemoveId(id)}
      />

      <ConfirmModal
        open={!!confirmRemoveId}
        title="Remove contact"
        message="This removes the contact, their notes, tags and list memberships. Form submissions and campaign history can still contain their email address. You can’t undo this."
        confirmLabel="Remove"
        danger
        onConfirm={() => { const id = confirmRemoveId; setConfirmRemoveId(null); removeSubscriber(id) }}
        onCancel={() => setConfirmRemoveId(null)}
      />

      {/*
        Names the number and says what is in the file. "Are you sure?" on its
        own tells the operator nothing they did not already know; the useful
        part is 10,310 rather than the seven they may think they have filtered
        to, and that the file carries personal data.
      */}
      <ConfirmModal
        open={confirmExport && canEdit && !loading && !error}
        title={filterActive ? 'Export filtered contacts' : 'Export every contact'}
        message={
          filterActive
            ? `Downloads ${total.toLocaleString()} contact${total === 1 ? '' : 's'} matching your current filter, including names, phone numbers and consent state.`
            : `Downloads all ${total.toLocaleString()} contacts in this workspace, including names, phone numbers and consent state. Filter the list first if you only need some of them.`
        }
        confirmLabel={`Export ${total.toLocaleString()}`}
        onConfirm={() => { setConfirmExport(false); exportCsv() }}
        onCancel={() => setConfirmExport(false)}
      />

      <ConfirmModal
        open={confirmBulkRemove}
        title={`Delete ${selectedIds.size} contact${selectedIds.size === 1 ? '' : 's'}`}
        message="This removes eligible contacts, their notes, tags and list memberships. Suppressed contacts and contacts without email permission stay on file. Form submissions and campaign history can still contain email addresses. You can’t undo this."
        confirmLabel={`Delete ${selectedIds.size}`}
        danger
        onConfirm={bulkRemove}
        onCancel={() => setConfirmBulkRemove(false)}
      />

      <PromptModal
        open={tagPromptOpen}
        title="Tag selected"
        message={`Apply a tag to ${selectedIds.size} selected contact${selectedIds.size === 1 ? '' : 's'}.`}
        label="Tag name"
        placeholder="e.g. vip"
        confirmLabel="Apply tag"
        validate={(v) => (!v ? 'Enter a tag name' : v.length > 50 ? 'Keep tags under 50 characters' : '')}
        onSubmit={bulkTag}
        onCancel={() => setTagPromptOpen(false)}
      />

      <PromptModal
        open={newListPromptOpen}
        title="New list from selection"
        message={`${selectedIds.size} contact${selectedIds.size === 1 ? '' : 's'} selected${describeAreas() ? ` ${describeAreas()}` : ''}.`}
        label="List name"
        placeholder={
          geoFilter?.locations?.[0]?.city
            ? `e.g. ${geoFilter.locations[0].city} ${geoFilter.locations[0].radius ?? 10}mi`
            : 'e.g. Local subscribers'
        }
        confirmLabel="Create list"
        validate={(v) => (!v ? 'Enter a list name' : v.length > 100 ? 'Keep list names under 100 characters' : '')}
        onSubmit={createListFromSelection}
        onCancel={() => setNewListPromptOpen(false)}
      />

      <PromptModal
        open={filterListPromptOpen && canEdit && !loading && !error && filterActive && total > 0}
        title="Create list from filter"
        message={
          describeAreas()
            ? `This list will include ${total.toLocaleString()} matching ${total === 1 ? "contact" : "contacts"} ${describeAreas()}. ${appliedReach === null ? "Email eligibility is unavailable." : `${appliedReach.toLocaleString()} currently eligible for email.`} Saving sends nothing.`
            : `All ${total.toLocaleString()} contacts matching the current filter.`
        }
        label="List name"
        placeholder={
          geoFilter?.locations?.[0]?.city
            ? `e.g. ${geoFilter.locations[0].city} ${geoFilter.locations[0].radius ?? 10}mi`
            : 'e.g. Recent signups'
        }
        confirmLabel="Create list"
        validate={(v) => (!v ? 'Enter a list name' : v.length > 100 ? 'Keep list names under 100 characters' : '')}
        onSubmit={createListFromFilter}
        onCancel={() => setFilterListPromptOpen(false)}
      />
    </div>
  )
}

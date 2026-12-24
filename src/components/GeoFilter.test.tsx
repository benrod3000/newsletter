import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import GeoFilter from './GeoFilter'
import { searchPlaces } from '../lib/geo'

vi.mock('../lib/geo', () => ({ resolveZip: vi.fn(), searchPlaces: vi.fn() }))
vi.mock('gsap', () => ({
  default: { to: () => ({ kill() {} }), fromTo: () => ({ kill() {} }) },
}))
const leafletEvents = vi.hoisted(() => ({
  drags: [] as Array<(lat: number, lng: number) => void>,
  clicks: [] as Array<(lat: number, lng: number) => void>,
}))
vi.mock('leaflet', () => {
  const layer = () => ({
    addTo: () => layerObject, on() {}, setRadius() {},
  })
  const layerObject = layer()
  return { default: {
    map: () => ({
      invalidateSize() {}, remove() {}, removeLayer() {}, fitBounds() {},
      on(event: string, handler: (event: unknown) => void) {
        if (event === 'click') leafletEvents.clicks.push((lat, lng) => handler({ latlng: { lat, lng } }))
      },
    }),
    marker: () => {
      const marker = {
        addTo: () => marker,
        on(event: string, handler: (event: unknown) => void) {
          if (event === 'dragend') leafletEvents.drags.push((lat, lng) => handler({ target: { getLatLng: () => ({ lat, lng }) } }))
        },
      }
      return marker
    },
    tileLayer: layer, layerGroup: layer, circle: layer,
    latLngBounds: () => ({}), divIcon: () => ({}),
  } }
})

const place = (city: string, lat: number, lng: number) => ({
  city, state: 'California', label: city + ', California', lat, lng, zip: '',
})
const LA = place('Los Angeles', 34.05, -118.24)
const SD = place('San Diego', 32.72, -117.16)

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason: unknown) => void
  const promise = new Promise<T>((res, rej) => { resolve = res; reject = rej })
  return { promise, resolve, reject }
}

function renderMap(initialLocations: Array<typeof LA & { radius: number }> = []) {
  const onChange = vi.fn()
  const onClear = vi.fn()
  const onPreview = vi.fn()
  const view = render(<GeoFilter defaultOpen initialLocations={initialLocations} onChange={onChange} onClear={onClear} onPreview={onPreview} />)
  return { ...view, onChange, onClear, onPreview, input: screen.getByRole('textbox', { name: 'Search city, place or ZIP' }) }
}

async function startLookup(input: HTMLElement, value: string) {
  fireEvent.change(input, { target: { value } })
  await act(async () => { await vi.advanceTimersByTimeAsync(450) })
}

describe('geographic location lookup ordering', () => {
  beforeEach(() => { vi.useFakeTimers(); vi.mocked(searchPlaces).mockReset() })
  afterEach(() => { cleanup(); vi.useRealTimers() })

  it('shows only the newest result when an older search resolves last', async () => {
    const old = deferred<typeof LA[]>()
    const latest = deferred<typeof LA[]>()
    vi.mocked(searchPlaces).mockReturnValueOnce(old.promise).mockReturnValueOnce(latest.promise)
    const { input, onChange } = renderMap()
    await startLookup(input, 'Los Angeles')
    await startLookup(input, 'San Diego')
    await act(async () => { latest.resolve([SD]) })
    expect(screen.getByRole('button', { name: SD.label })).toBeInTheDocument()
    await act(async () => { old.resolve([LA]) })
    expect(screen.queryByRole('button', { name: LA.label })).not.toBeInTheDocument()
    fireEvent.keyDown(input, { key: 'Enter' })
    fireEvent.click(screen.getByRole('button', { name: 'Apply geographic filter' }))
    expect(onChange).toHaveBeenCalledWith({ locations: [{ ...SD, radius: 10 }] })
  })

  it('does not allow Enter to select an old suggestion during the next debounce', async () => {
    vi.mocked(searchPlaces).mockResolvedValueOnce([LA])
    const { input } = renderMap()
    await startLookup(input, 'Los Angeles')
    expect(screen.getByRole('button', { name: LA.label })).toBeInTheDocument()
    fireEvent.change(input, { target: { value: 'San Diego' } })
    expect(screen.queryByRole('button', { name: LA.label })).not.toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Looking up places')
    expect(screen.queryByText(/No matches/)).not.toBeInTheDocument()
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(screen.getByRole('button', { name: 'Apply geographic filter' })).toBeDisabled()
  })

  it('does not let an obsolete failure end the latest loading state', async () => {
    const old = deferred<typeof LA[]>()
    const latest = deferred<typeof LA[]>()
    vi.mocked(searchPlaces).mockReturnValueOnce(old.promise).mockReturnValueOnce(latest.promise)
    const { input } = renderMap()
    await startLookup(input, 'Los Angeles')
    await startLookup(input, 'San Diego')
    await act(async () => { old.reject(new Error('synthetic network failure')) })
    expect(screen.getByRole('status')).toHaveTextContent('Looking up places')
    expect(screen.queryByText(/Lookup unavailable/)).not.toBeInTheDocument()
    await act(async () => { latest.resolve([SD]) })
    expect(screen.getByRole('button', { name: SD.label })).toBeInTheDocument()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('ignores a pending result after the input is cleared', async () => {
    const old = deferred<typeof LA[]>()
    vi.mocked(searchPlaces).mockReturnValueOnce(old.promise)
    const { input } = renderMap()
    await startLookup(input, 'Los Angeles')
    fireEvent.change(input, { target: { value: '' } })
    await act(async () => { old.resolve([LA]) })
    expect(input).toHaveValue('')
    expect(screen.queryByRole('button', { name: LA.label })).not.toBeInTheDocument()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('does not restore suggestions after clearing a filter and reopening', async () => {
    const old = deferred<typeof LA[]>()
    vi.mocked(searchPlaces).mockReturnValueOnce(old.promise)
    const { input, onClear } = renderMap([{ ...SD, radius: 10 }])
    await startLookup(input, 'Los Angeles')
    fireEvent.click(screen.getByRole('button', { name: 'Clear filter' }))
    expect(onClear).toHaveBeenCalledOnce()
    fireEvent.click(screen.getByRole('button', { name: /Open the map/ }))
    await act(async () => { old.resolve([LA]) })
    expect(input).toHaveValue('')
    expect(screen.queryByRole('button', { name: LA.label })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Apply geographic filter' })).toBeDisabled()
  })

  it('cancels the queued lookup when unmounted before the debounce', async () => {
    const { input, unmount } = renderMap()
    fireEvent.change(input, { target: { value: 'Los Angeles' } })
    unmount()
    await act(async () => { await vi.advanceTimersByTimeAsync(450) })
    expect(searchPlaces).not.toHaveBeenCalled()
  })
})

function reverseResponse(city: string, zip = '') {
  return { ok: true, json: async () => ({ address: { city, state: 'California', postcode: zip } }) } as Response
}

async function initializeMap() {
  await act(async () => { await vi.advanceTimersByTimeAsync(150) })
}

function applySelection(onChange: ReturnType<typeof vi.fn>) {
  fireEvent.click(screen.getByRole('button', { name: 'Apply geographic filter' }))
  return onChange.mock.calls.at(-1)?.[0].locations
}

describe('geographic placement identity and lifetime', () => {
  const geolocationDescriptor = Object.getOwnPropertyDescriptor(navigator, 'geolocation')
  const mockFetch = vi.fn<typeof fetch>()
  beforeEach(() => {
    vi.useFakeTimers()
    vi.mocked(searchPlaces).mockReset()
    leafletEvents.drags.length = 0
    leafletEvents.clicks.length = 0
    mockFetch.mockReset()
    vi.stubGlobal('fetch', mockFetch)
  })
  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
    if (geolocationDescriptor) Object.defineProperty(navigator, 'geolocation', geolocationDescriptor)
    else Reflect.deleteProperty(navigator, 'geolocation')
    vi.useRealTimers()
  })

  it('moves the correct area immediately and preserves its identity and radius when another area is removed', async () => {
    const lookup = deferred<Response>()
    mockFetch.mockReturnValueOnce(lookup.promise)
    const { onChange, onPreview } = renderMap([{ ...LA, radius: 10 }, { ...SD, radius: 15 }])
    await initializeMap()
    act(() => leafletEvents.drags[1](32.8, -117.2))
    const preview = onPreview.mock.calls.at(-1)?.[0].locations
    expect(preview[1]).toMatchObject({ lat: 32.8, lng: -117.2, city: '', radius: 15 })
    expect(Object.getOwnPropertySymbols(preview[1])).toHaveLength(0)
    fireEvent.click(screen.getByRole('button', { name: 'Remove Los Angeles' }))
    fireEvent.change(screen.getByRole('slider', { name: 'Radius in miles' }), { target: { value: '25' } })
    await act(async () => { lookup.resolve(reverseResponse('La Jolla', '92037')) })
    const selection = applySelection(onChange)
    expect(selection).toHaveLength(1)
    expect(selection[0]).toMatchObject({ lat: 32.8, lng: -117.2, city: 'La Jolla', zip: '92037', radius: 25 })
    expect(Object.getOwnPropertySymbols(selection[0])).toHaveLength(0)
  })

  it('ignores an older drag response even if the area is dragged again before it resolves', async () => {
    const old = deferred<Response>()
    const latest = deferred<Response>()
    mockFetch.mockReturnValueOnce(old.promise).mockReturnValueOnce(latest.promise)
    const { onChange } = renderMap([{ ...LA, radius: 10 }])
    await initializeMap()
    act(() => leafletEvents.drags.at(-1)?.(34.1, -118.3))
    act(() => leafletEvents.drags.at(-1)?.(34.2, -118.4))
    await act(async () => { latest.resolve(reverseResponse('Latest city')) })
    await act(async () => { old.resolve(reverseResponse('Old city')) })
    const selection = applySelection(onChange)
    expect(selection[0]).toMatchObject({ lat: 34.2, lng: -118.4, city: 'Latest city' })
  })

  it('does not label a new point at the position of a removed area', async () => {
    const old = deferred<Response>()
    mockFetch.mockReturnValueOnce(old.promise)
    const { input, onChange } = renderMap([{ ...LA, radius: 10 }])
    await initializeMap()
    act(() => leafletEvents.drags.at(-1)?.(34.1, -118.3))
    fireEvent.click(screen.getByRole('button', { name: 'Remove location' }))
    vi.mocked(searchPlaces).mockResolvedValueOnce([SD])
    await startLookup(input, 'San Diego')
    fireEvent.keyDown(input, { key: 'Enter' })
    await act(async () => { old.resolve(reverseResponse('Removed city')) })
    expect(applySelection(onChange)).toEqual([{ ...SD, radius: 10 }])
  })

  it('adds map clicks immediately in click order and never resurrects a cleared draft', async () => {
    const first = deferred<Response>()
    const second = deferred<Response>()
    mockFetch.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise)
    const { onPreview } = renderMap()
    await initializeMap()
    act(() => leafletEvents.clicks.at(-1)?.(34.1, -118.3))
    act(() => leafletEvents.clicks.at(-1)?.(32.8, -117.2))
    expect(onPreview.mock.calls.at(-1)?.[0].locations.map((loc: typeof LA) => loc.lat)).toEqual([34.1, 32.8])
    await act(async () => { second.resolve(reverseResponse('Second city')) })
    fireEvent.click(screen.getByRole('button', { name: 'Clear draft areas' }))
    await act(async () => { first.resolve(reverseResponse('First city')) })
    expect(screen.getByRole('button', { name: 'Apply geographic filter' })).toBeDisabled()
    expect(onPreview.mock.calls.at(-1)?.[0].locations).toEqual([])
  })

  it('keeps moved coordinates after a failed reverse lookup', async () => {
    const lookup = deferred<Response>()
    mockFetch.mockReturnValueOnce(lookup.promise)
    const { onChange } = renderMap([{ ...LA, zip: '90001', radius: 10 }])
    await initializeMap()
    act(() => leafletEvents.drags.at(-1)?.(34.2, -118.4))
    await act(async () => { lookup.reject(new Error('offline')) })
    expect(applySelection(onChange)[0]).toMatchObject({ lat: 34.2, lng: -118.4, city: '', zip: '', radius: 10 })
  })

  it('ignores unresolved location permission after collapsing and reopening', async () => {
    let success!: PositionCallback
    const getCurrentPosition = vi.fn((callback: PositionCallback) => { success = callback })
    Object.defineProperty(navigator, 'geolocation', { configurable: true, value: { getCurrentPosition } })
    const { onPreview } = renderMap()
    fireEvent.click(screen.getByRole('button', { name: 'Use my location' }))
    expect(getCurrentPosition).toHaveBeenCalledOnce()
    fireEvent.click(screen.getByRole('button', { name: 'Filter by location' }))
    fireEvent.click(screen.getByRole('button', { name: /Open the map/ }))
    act(() => success({ coords: { latitude: 34.1, longitude: -118.3 } } as GeolocationPosition))
    expect(mockFetch).not.toHaveBeenCalled()
    expect(onPreview.mock.calls.at(-1)?.[0].locations).toEqual([])
    expect(screen.getByRole('button', { name: 'Use my location' })).toBeEnabled()
  })

  it('ignores a pending reverse label when the panel is closed and reopened', async () => {
    const lookup = deferred<Response>()
    mockFetch.mockReturnValueOnce(lookup.promise)
    const { onChange } = renderMap([{ ...LA, radius: 10 }])
    await initializeMap()
    act(() => leafletEvents.drags.at(-1)?.(34.2, -118.4))
    const heading = screen.getByRole('button', { name: /Los Angeles.*Unapplied edits/ })
    fireEvent.click(heading)
    fireEvent.click(screen.getByRole('button', { name: /Los Angeles.*Unapplied edits/ }))
    await act(async () => { lookup.resolve(reverseResponse('Obsolete label')) })
    expect(applySelection(onChange)[0]).toMatchObject({ lat: 34.2, lng: -118.4, city: '' })
  })
})

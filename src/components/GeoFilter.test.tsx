import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import GeoFilter from './GeoFilter'
import { searchPlaces } from '../lib/geo'

vi.mock('../lib/geo', () => ({ resolveZip: vi.fn(), searchPlaces: vi.fn() }))
vi.mock('gsap', () => ({
  default: { to: () => ({ kill() {} }), fromTo: () => ({ kill() {} }) },
}))
vi.mock('leaflet', () => {
  const layer = () => ({
    addTo: () => layerObject, on() {}, setRadius() {},
  })
  const layerObject = layer()
  return { default: {
    map: () => ({ invalidateSize() {}, remove() {}, removeLayer() {}, fitBounds() {}, on() {} }),
    tileLayer: layer, layerGroup: layer, circle: layer, marker: layer,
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
  const view = render(<GeoFilter defaultOpen initialLocations={initialLocations} onChange={onChange} onClear={onClear} />)
  return { ...view, onChange, onClear, input: screen.getByRole('textbox', { name: 'Search city, place or ZIP' }) }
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

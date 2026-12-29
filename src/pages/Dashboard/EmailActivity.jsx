import { useEffect, useMemo, useState } from 'react'
import { analyticsAPI } from '../../lib/api'

const localZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
const zones = [...new Set([localZone, 'UTC', ...(Intl.supportedValuesOf?.('timeZone') ?? [
  'America/Los_Angeles', 'America/Denver', 'America/Chicago', 'America/New_York',
  'Europe/London', 'Europe/Paris', 'Asia/Tokyo', 'Australia/Sydney',
])])]

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
function fmtHour(h) {
  const period = h < 12 ? 'am' : 'pm'
  const hour12 = h % 12 === 0 ? 12 : h % 12
  return `${hour12}${period}`
}

export default function EmailActivity({ workspaceId, days }) {
  const [timeZone, setTimeZone] = useState(localZone)
  const [metric, setMetric] = useState('open')
  return (
    <section className="border border-neutral-200 bg-white p-5 shadow-sm min-w-0">
      <div className="flex items-center justify-between flex-wrap gap-2 mb-3">
        <h3 className="text-lg font-semibold tracking-tight">Email activity</h3>
        <div className="flex gap-1" role="group" aria-label="Email activity type">
          {['open', 'click'].map(value => (
            <button key={value} type="button" aria-pressed={metric === value}
              className={`px-3 py-2 text-xs font-bold rounded-md ${metric === value ? 'bg-brutal-fg text-white' : 'bg-neutral-100 hover:bg-neutral-200'}`}
              onClick={() => setMetric(value)}>{value === 'open' ? 'Opens' : 'Clicks'}</button>
          ))}
        </div>
      </div>
      <label className="block text-xs font-semibold">
        Chart time zone
        <select value={timeZone} onChange={event => setTimeZone(event.target.value)}
          className="block w-full min-w-0 mt-1 p-2 border border-neutral-300 bg-white rounded-md text-base font-normal">
          {zones.map(zone => <option key={zone} value={zone}>{zone.replaceAll('_', ' ')}{zone === localZone ? ' (device)' : ''}</option>)}
        </select>
      </label>
      <p className="text-xs text-brutal-muted mt-1 mb-4">Changes the hours and weekdays shown here. Includes activity from all locations.</p>
      <ActivityChart timeZone={timeZone} key={`${workspaceId}-${days}-${metric}-${timeZone}`} workspaceId={workspaceId} days={days} metric={metric} />
    </section>
  )
}

// A busy weekday and a busy hour can have no events in common.
function busiestSlot({ matrix, days, hours }, total) {
  if (!Array.isArray(matrix) || matrix.length !== 7 || days?.length !== 7 || hours?.length !== 24) return null
  const sums = Array(24).fill(0)
  let peak = null
  for (const [day, row] of matrix.entries()) {
    if (row?.day !== day || days[day]?.day !== day || !Array.isArray(row.counts) || row.counts.length !== 24) return null
    let daily = 0
    for (const [hour, count] of row.counts.entries()) {
      if (!Number.isSafeInteger(count) || count < 0) return null
      daily += count
      sums[hour] += count
      if (!peak || count > peak.count) peak = { day, hour, count, ties: 1 }
      else if (count === peak.count) peak.ties++
    }
    if (daily !== days[day].count) return null
  }
  if (sums.some((sum, hour) => hours[hour]?.hour !== hour || hours[hour].count !== sum)) return null
  return sums.reduce((a, b) => a + b, 0) === total ? peak : null
}

function ActivityChart({ workspaceId, days, metric, timeZone }) {
  const [heatmap, setHeatmap] = useState(null)

  const [error, setError] = useState(false)
  const label = metric === 'click' ? 'clicks' : 'opens'
  useEffect(() => {
    if (!workspaceId) return
    let cancelled = false
    async function load() {
      try {
        const { data } = await analyticsAPI.heatmap(workspaceId, {
          days, metric, timeZone,
        })
        const result = data?.data ?? data
        if ((result?.metric ?? 'open') !== metric || !Number.isFinite(result?.totalEvents ?? result?.totalOpens)) {
          throw new Error('Unavailable activity metric')
        }
        const total = result.totalEvents ?? result.totalOpens
        const slot = total === 0 ? null : busiestSlot(result, total)
        if (total !== 0 && !slot) throw new Error('Inconsistent activity counts')
        if (!cancelled) setHeatmap({ ...result, slot })
      } catch {
        if (!cancelled) setError(true)
      }
    }
    load()
    return () => { cancelled = true }
  }, [workspaceId, days, metric, timeZone])
  const [selectedHour, setSelectedHour] = useState(null)

  // Filter weekday counts using the selected hour in the activity matrix.
  const dayBreakdown = useMemo(() => {
    if (selectedHour == null || !heatmap?.matrix?.length) return heatmap?.days ?? []
    const counts = heatmap.matrix.map((row) => row.counts[selectedHour] ?? 0)
    const max = Math.max(...counts, 1)
    return counts.map((count, day) => ({ day, count, pct: Math.round((count / max) * 100) }))
  }, [selectedHour, heatmap])
  const selectedHourTotal = useMemo(() => dayBreakdown.reduce((s, d) => s + d.count, 0), [dayBreakdown])

  if (error) return <p role="alert">Couldn’t load {label} for this period.</p>
  if (!heatmap) return <p role="status">Loading {label}…</p>
  const total = heatmap.totalEvents ?? heatmap.totalOpens
  if (!total) return <p className="text-sm text-brutal-muted">No recorded {label} in the last {days} days.</p>

  const { slot } = heatmap
  const dates = heatmap.matrix[slot.day].activeDates?.[slot.hour]
  const showDates = Number.isSafeInteger(dates) && dates > 0 && dates <= slot.count && dates <= Math.floor(days / 7) + 1
  const events = slot.count === 1 ? metric : label
  return (
    <div>
      <p className="text-sm font-semibold">{total.toLocaleString()} recorded {label} · {days} days</p>
      <p className="text-xs text-brutal-muted mb-4 break-words">Includes repeat events · {heatmap.timeZone || timeZone}</p>
      <div className="mb-5 bg-neutral-50 p-3 text-sm space-y-1">
        <p className="font-semibold">Busiest weekday and hour</p>
        {slot.ties === 1 ? (
          <>
            <p><strong>{DAY_NAMES[slot.day]}</strong> at {fmtHour(slot.hour)} · {slot.count.toLocaleString()} {events}</p>
            {showDates && slot.count > 1 && <p>{dates === 1
              ? `All ${slot.count.toLocaleString()} ${label} came on one ${DAY_NAMES[slot.day]}.`
              : `Those ${label} were recorded on ${dates} different ${DAY_NAMES[slot.day]}s.`}</p>}
            <button type="button" className="min-h-11 text-brutal-green font-semibold underline underline-offset-2"
              onClick={() => setSelectedHour(selectedHour === slot.hour ? null : slot.hour)}>
              {selectedHour === slot.hour ? 'Show all hours' : `Compare ${fmtHour(slot.hour)} across weekdays`}
            </button>
          </>
        ) : (
          <p>{slot.ties} weekday and hour combinations tied at {slot.count.toLocaleString()} {events} each.</p>
        )}
        <p className="text-xs text-neutral-600">Only tracked events appear here. Repeat and automated activity can count. A busy hour alone can’t tell you when to send.</p>
      </div>
      <div className="mb-5">
        <div className="flex items-center justify-between mb-2">
          <p className="text-[10px] font-bold uppercase tracking-wider text-brutal-muted">By Hour</p>
          <p className="text-[9px] font-bold uppercase tracking-wider text-brutal-muted">Select an hour to filter days</p>
        </div>
        <select aria-label="Compare weekdays by hour" value={selectedHour ?? ''}
          onChange={event => setSelectedHour(event.target.value === '' ? null : Number(event.target.value))}
          className="block w-full mb-3 min-h-11 border border-neutral-300 bg-white px-2 text-base">
          <option value="">All hours</option>
          {heatmap.hours.map(h => <option key={h.hour} value={h.hour}>{fmtHour(h.hour)} · {h.count.toLocaleString()} {h.count === 1 ? metric : label}</option>)}
        </select>
        <div className="flex items-end gap-0.5 h-20">
          {heatmap.hours.map((h) => {
            const isSelected = h.hour === selectedHour
            return (
              <button
                key={h.hour}
                type="button"
                onClick={() => setSelectedHour(isSelected ? null : h.hour)}
                aria-pressed={isSelected}
                aria-label={`${fmtHour(h.hour)}, ${h.count} ${label}`}
                className="flex-1 flex flex-col items-center justify-end gap-1 h-full cursor-pointer group"
              >
                <div
                  className={`w-full border transition ${
                    isSelected
                      ? 'bg-brutal-fg border-brutal-fg'
                      : h.count > 0 && h.pct === 100 && h.count === heatmap.hours[heatmap.bestHour].count
                        ? 'bg-brutal-green border-brutal-fg'
                        : 'bg-brutal-green/40 border-brutal-fg group-hover:bg-brutal-green/70'
                  }`}
                  style={{ height: `${Math.max(h.pct, 2)}%` }}
                  title={`${h.count.toLocaleString()} ${label} at ${fmtHour(h.hour)}`}
                />
                {h.hour % 6 === 0 && <span className="text-[8px] font-bold text-brutal-muted">{fmtHour(h.hour)}</span>}
              </button>
            )
          })}
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-2 flex-wrap gap-2">
          <p className="text-[10px] font-bold uppercase tracking-wider text-brutal-muted">
            By Day{selectedHour != null && <span className="text-brutal-fg"> - at {fmtHour(selectedHour)}</span>}
          </p>
          {selectedHour != null && (
            <button
              type="button"
              onClick={() => setSelectedHour(null)}
              className="px-2 py-0.5 border border-neutral-200 bg-brutal-yellow/20 text-[9px] font-bold uppercase tracking-wider hover:bg-brutal-red/10 transition"
            >
              Clear ✕
            </button>
          )}
        </div>
        {selectedHour != null && selectedHourTotal > 0 && (
          <p role="status" className="text-xs mb-2">{selectedHourTotal.toLocaleString()} {label} · {Math.round(100 * selectedHourTotal / total)}% of recorded {label}</p>
        )}
        {selectedHour != null && selectedHourTotal === 0 ? (
          <p className="text-[10px] font-bold text-brutal-muted uppercase tracking-wider mb-2">
            No {label} recorded at {fmtHour(selectedHour)} in this window.
          </p>
        ) : (
          <div className="flex items-end gap-1 h-14">
            {dayBreakdown.map((d) => (
              <div key={d.day} className="flex-1 flex flex-col items-center justify-end gap-1 h-full">
                <div
                  className={`w-full border border-brutal-fg transition ${d.count > 0 && selectedHour == null && d.count === heatmap.days[heatmap.bestDay].count ? 'bg-brutal-yellow-dark' : 'bg-brutal-yellow/50 hover:bg-brutal-yellow'}`}
                  style={{ height: `${Math.max(d.pct, 4)}%` }}
                  title={`${d.count.toLocaleString()} ${label} on ${DAY_NAMES[d.day]}${selectedHour != null ? ` at ${fmtHour(selectedHour)}` : ''}`}
                />
                <span className="text-[10px] font-bold text-neutral-700">{DAY_SHORT[d.day]}<span className="sr-only"> {d.count.toLocaleString()} {d.count === 1 ? metric : label}</span></span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}


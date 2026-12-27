import type { DemoSend, SampleContact } from '../components/AudiencePassport'

const shows = [
  { name: 'Los Angeles tour announcement', date: 'Oct 8', sent: 144, opens: 62, clicks: 14 },
  { name: 'First night presale', date: 'Oct 15', sent: 150, opens: 51, clicks: 9 },
  { name: 'Second night signup', date: 'Oct 22', sent: 155, opens: 73, clicks: 18 },
]

// Repeatable shuffle for fictional recipients. Never change the directory order.
function shuffle<T>(pool: T[], seed: number) {
  const rows = pool.slice()
  for (let i = rows.length - 1; i > 0; i--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    const j = Math.floor((seed / 4294967296) * (i + 1))
    const other = rows[j]
    rows[j] = rows[i]
    rows[i] = other
  }
  return rows
}

export function createDemoAudience(seed = 2026) {
  const contacts = Array.from({ length: 200 }, (_, i): SampleContact & { health_score: string; history: DemoSend[] } => ({
    history: [],
    id: 'sample-' + i,
    email: 'contact' + (i + 1) + '@example.com',
    latitude: i < 180 ? 34.0522 + Math.sin(i * 2.39996) * (0.015 + (i % 30) * 0.012) : null,
    longitude: i < 180 ? -118.2437 + Math.cos(i * 2.39996) * (0.02 + (i % 30) * 0.014) : null,
    status: i % 10 === 0 ? 'Unconfirmed' : i % 10 === 1 ? 'Unsubscribed' : 'Eligible',
    health_score: i % 5 === 0 ? 'cold' : 'active',
    source: i % 3 === 0 ? 'CSV import' : 'Capture form',
    coordinate_source: i >= 180 || i % 3 === 0 ? null : i % 4 === 0 ? 'browser_reported' : 'ip_estimate',
  }))
  const eligible = contacts.filter(c => c.status === 'Eligible')
  const broadcasts = shows.map((show, index) => {
    const recipients = shuffle(eligible, seed + index).slice(0, show.sent)
    const sends = recipients.map((contact, rank) => {
      const event = { name: show.name, date: show.date, opened: rank < show.opens, clicked: rank < show.clicks }
      contact.history.push(event)
      return event
    })
    return {
      name: show.name, date: show.date, sent: sends.length,
      opens: sends.filter(e => e.opened).length,
      clicks: sends.filter(e => e.clicked).length,
    }
  })
  const clickers = contacts.filter(c => c.history.some(e => e.clicked))
  const repeat = clickers.filter(c => c.history.filter(e => e.clicked).length > 1)
  return { contacts, eligible, broadcasts, clickers, repeat }
}

import { expect, it } from 'vitest'
import { createDemoAudience } from './demoAudience'

it('rebuilds the same example without carrying over changes', () => {
  const first = createDemoAudience()
  const second = createDemoAudience()
  expect(first).toEqual(second)
  first.repeat[0].history.length = 0
  expect(second.repeat[0].history.length).toBeGreaterThan(1)
})

it.each([2026, 73])('ties every broadcast to eligible contacts for seed %i', seed => {
  const { contacts, broadcasts, clickers, repeat } = createDemoAudience(seed)
  expect(new Set(contacts.map(c => c.email)).size).toBe(200)
  expect(contacts.filter(c => c.latitude !== null && c.longitude !== null)).toHaveLength(180)
  expect(contacts.filter(c => c.status !== 'Eligible').every(c => !c.history.length)).toBe(true)
  expect(broadcasts.map(b => [b.sent, b.opens, b.clicks])).toEqual([[144,62,14],[150,51,9],[155,73,18]])
  for (const b of broadcasts) {
    const audience = contacts.filter(c => c.history.some(h => h.name === b.name))
    expect(audience.length).toBe(b.sent)
    expect(audience.filter(c => c.history.some(h => h.name === b.name && h.clicked))).toHaveLength(b.clicks)
  }
  expect(new Set(clickers.map(c => c.id)).size).toBe(clickers.length)
  expect(repeat.every(c => clickers.includes(c))).toBe(true)
})

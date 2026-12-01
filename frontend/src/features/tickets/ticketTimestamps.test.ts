import { describe, expect, it } from 'vitest'
import { formatDateTime, formatRelativeTime } from './ticketTimestamps.ts'

const NOW = new Date('2026-06-15T12:00:00Z')

describe('formatRelativeTime', () => {
  it.each([
    ['2026-06-15T11:59:45Z', 'just now'],
    ['2026-06-15T11:55:00Z', '5 minutes ago'],
    ['2026-06-15T09:30:00Z', '2 hours ago'],
    ['2026-06-14T11:00:00Z', '1 day ago'],
    ['2026-06-01T12:00:00Z', '2 weeks ago'],
    ['2025-06-01T12:00:00Z', '1 year ago'],
  ])('describes %s as "%s"', (timestamp, expected) => {
    expect(formatRelativeTime(timestamp, NOW)).toBe(expected)
  })

  it('reads the seven-digit fractions the API sends', () => {
    expect(formatRelativeTime('2026-06-15T11:55:00.1234567+00:00', NOW)).toBe('4 minutes ago')
  })
})

describe('formatDateTime', () => {
  it('uses the language of the page', () => {
    expect(formatDateTime('2026-06-15T12:00:00')).toMatch(/^Jun 15, 2026, 12:00\sPM$/)
  })
})

describe('an invalid timestamp', () => {
  it('is shown as it is', () => {
    expect(formatDateTime('not a date')).toBe('not a date')
    expect(formatRelativeTime('not a date', NOW)).toBe('not a date')
  })
})

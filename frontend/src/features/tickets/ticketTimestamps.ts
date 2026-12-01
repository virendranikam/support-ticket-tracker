const LOCALE = 'en'

const dateTimeFormat = new Intl.DateTimeFormat(LOCALE, { dateStyle: 'medium', timeStyle: 'short' })
const relativeTimeFormat = new Intl.RelativeTimeFormat(LOCALE, { style: 'short' })

const UNITS_IN_SECONDS: readonly [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 31_536_000],
  ['month', 2_592_000],
  ['week', 604_800],
  ['day', 86_400],
  ['hour', 3_600],
  ['minute', 60],
]

export function formatDateTime(isoTimestamp: string): string {
  const date = new Date(isoTimestamp)
  // Intl.DateTimeFormat throws on an invalid date.
  return Number.isNaN(date.getTime()) ? isoTimestamp : dateTimeFormat.format(date)
}

export function formatRelativeTime(isoTimestamp: string, now: Date = new Date()): string {
  const date = new Date(isoTimestamp)
  if (Number.isNaN(date.getTime())) {
    return isoTimestamp
  }

  const seconds = (date.getTime() - now.getTime()) / 1000
  const unit = UNITS_IN_SECONDS.find(([, size]) => Math.abs(seconds) >= size)
  return unit ? relativeTimeFormat.format(Math.trunc(seconds / unit[1]), unit[0]) : 'just now'
}

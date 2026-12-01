import { formatDateTime, formatRelativeTime } from './ticketDates.ts'

interface TicketDateProps {
  timestamp: string
}

export function TicketDate({ timestamp }: TicketDateProps) {
  return (
    <time dateTime={timestamp} title={formatDateTime(timestamp)}>
      {formatRelativeTime(timestamp)}
    </time>
  )
}

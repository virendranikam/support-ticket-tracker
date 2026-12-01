import { formatDateTime, formatRelativeTime } from './ticketTimestamps.ts'

interface TicketTimestampProps {
  timestamp: string
}

export function TicketTimestamp({ timestamp }: TicketTimestampProps) {
  return (
    <time dateTime={timestamp} title={formatDateTime(timestamp)}>
      {formatRelativeTime(timestamp)}
    </time>
  )
}

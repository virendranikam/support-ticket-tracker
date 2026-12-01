import type { TicketPriority } from '../../api/ticketContracts.ts'
import { TicketPriorityIcon } from './TicketPriorityIcon.tsx'
import { TICKET_PRIORITY_LABELS } from './ticketDisplay.ts'

interface TicketPriorityLabelProps {
  priority: TicketPriority
}

export function TicketPriorityLabel({ priority }: TicketPriorityLabelProps) {
  return (
    <span className={`ticket-priority ticket-priority--${priority}`}>
      <TicketPriorityIcon priority={priority} />
      {TICKET_PRIORITY_LABELS[priority]}
      <span className="visually-hidden"> priority</span>
    </span>
  )
}

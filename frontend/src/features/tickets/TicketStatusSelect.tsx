import { ChevronDown } from 'lucide-react'
import type { ChangeEvent } from 'react'
import { isTicketStatus, TICKET_STATUSES, type Ticket } from '../../api/ticketContracts.ts'
import { TICKET_STATUS_ICONS, TICKET_STATUS_LABELS } from './ticketDisplay.ts'
import { useChangeTicketStatus } from './ticketHooks.ts'

interface TicketStatusSelectProps {
  ticket: Ticket
}

export function TicketStatusSelect({ ticket }: TicketStatusSelectProps) {
  const changeStatus = useChangeTicketStatus()
  const shownStatus = changeStatus.isPending ? changeStatus.variables.status : ticket.status
  const Icon = TICKET_STATUS_ICONS[shownStatus]

  function handleChange(event: ChangeEvent<HTMLSelectElement>) {
    const status = event.target.value
    if (isTicketStatus(status)) {
      changeStatus.mutate({ ticketId: ticket.id, status })
    }
  }

  return (
    <span className={`ticket-status-select ticket-status-select--${shownStatus}`}>
      <Icon aria-hidden className="ticket-status-select__icon" />
      <select
        aria-label={`Status of ticket ${ticket.id}`}
        value={shownStatus}
        disabled={changeStatus.isPending}
        onChange={handleChange}
      >
        {TICKET_STATUSES.map((status) => (
          <option key={status} value={status}>
            {TICKET_STATUS_LABELS[status]}
          </option>
        ))}
      </select>
      <ChevronDown aria-hidden className="ticket-status-select__chevron" />
    </span>
  )
}

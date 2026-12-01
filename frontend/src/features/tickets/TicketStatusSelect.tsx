import { ChevronDown } from 'lucide-react'
import type { ChangeEvent } from 'react'
import { isTicketStatus, TICKET_STATUSES, type Ticket } from '../../api/ticketContracts.ts'
import { TICKET_STATUS_ICONS, TICKET_STATUS_LABELS } from './ticketDisplay.ts'
import { useChangeTicketStatus } from './ticketHooks.ts'

interface TicketStatusSelectProps {
  ticket: Ticket
}

export function TicketStatusSelect({ ticket }: TicketStatusSelectProps) {
  const changeStatus = useChangeTicketStatus(ticket.id)
  const shownStatus = changeStatus.isPending ? changeStatus.variables : ticket.status
  const Icon = TICKET_STATUS_ICONS[shownStatus]

  function handleChange(event: ChangeEvent<HTMLSelectElement>) {
    const status = event.target.value
    if (isTicketStatus(status)) {
      changeStatus.mutate(status)
    }
  }

  return (
    <span className={`ticket-status-select ticket-status-select--${shownStatus}`}>
      <Icon aria-hidden className="ticket-status-select__icon" />
      {/* Not disabled while saving, because that would take keyboard focus away. */}
      <select
        aria-label={`Status of ticket ${ticket.id}`}
        aria-busy={changeStatus.isPending}
        value={shownStatus}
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

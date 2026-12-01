import { ChevronDown } from 'lucide-react'
import type { ChangeEvent } from 'react'
import { isTicketStatus, TICKET_STATUSES, type Ticket } from '../../api/types.ts'
import { STATUS_ICONS, STATUS_LABELS } from './ticketLabels.ts'
import { useChangeTicketStatus } from './ticketQueries.ts'

interface StatusSelectProps {
  ticket: Ticket
}

export function StatusSelect({ ticket }: StatusSelectProps) {
  const changeStatus = useChangeTicketStatus()
  const shownStatus = changeStatus.isPending ? changeStatus.variables.status : ticket.status
  const Icon = STATUS_ICONS[shownStatus]

  function handleChange(event: ChangeEvent<HTMLSelectElement>) {
    const status = event.target.value
    if (isTicketStatus(status)) {
      changeStatus.mutate({ id: ticket.id, status })
    }
  }

  return (
    <span className={`status-select status-select--${shownStatus}`}>
      <Icon aria-hidden className="status-select__icon" />
      <select
        aria-label={`Status of ticket ${ticket.id}`}
        value={shownStatus}
        disabled={changeStatus.isPending}
        onChange={handleChange}
      >
        {TICKET_STATUSES.map((status) => (
          <option key={status} value={status}>
            {STATUS_LABELS[status]}
          </option>
        ))}
      </select>
      <ChevronDown aria-hidden className="status-select__chevron" />
    </span>
  )
}

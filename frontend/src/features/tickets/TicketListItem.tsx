import { Trash2 } from 'lucide-react'
import type { Ticket } from '../../api/types.ts'
import { PriorityLabel } from './PriorityLabel.tsx'
import { StatusSelect } from './StatusSelect.tsx'
import { TicketDate } from './TicketDate.tsx'

interface TicketListItemProps {
  ticket: Ticket
  onOpen: (ticket: Ticket) => void
  onDelete: (ticket: Ticket) => void
}

export function TicketListItem({ ticket, onOpen, onDelete }: TicketListItemProps) {
  return (
    <li className={`ticket ticket--${ticket.status}`}>
      <div className="ticket__main">
        <h3 className="ticket__title">
          <button
            type="button"
            onClick={() => {
              onOpen(ticket)
            }}
          >
            {ticket.title}
          </button>
        </h3>
        <p className="ticket__excerpt">
          <span className="ticket__id">#{ticket.id}</span> {ticket.description}
        </p>
      </div>
      <div className="ticket__priority">
        <PriorityLabel priority={ticket.priority} />
      </div>
      <div className="ticket__status">
        <StatusSelect ticket={ticket} />
      </div>
      <p className="ticket__created">
        <span className="visually-hidden">Created </span>
        <TicketDate timestamp={ticket.created_at} />
      </p>
      <button
        type="button"
        className="icon-button icon-button--danger ticket__delete"
        aria-label={`Delete ticket ${ticket.id}: ${ticket.title}`}
        title="Delete"
        onClick={() => {
          onDelete(ticket)
        }}
      >
        <Trash2 aria-hidden />
      </button>
    </li>
  )
}

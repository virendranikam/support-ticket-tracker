import { Trash2 } from 'lucide-react'
import type { Ticket } from '../../api/ticketContracts.ts'
import { TicketPriorityLabel } from './TicketPriorityLabel.tsx'
import { TicketStatusSelect } from './TicketStatusSelect.tsx'
import { TicketTimestamp } from './TicketTimestamp.tsx'

interface TicketListItemProps {
  ticket: Ticket
  onOpen: (ticket: Ticket) => void
  onDelete: (ticket: Ticket) => void
}

export function TicketListItem({ ticket, onOpen, onDelete }: TicketListItemProps) {
  return (
    <li className={`ticket-list-item ticket-list-item--${ticket.status}`}>
      <div className="ticket-list-item__main">
        <h3 className="ticket-list-item__title">
          <button
            type="button"
            onClick={() => {
              onOpen(ticket)
            }}
          >
            {ticket.title}
          </button>
        </h3>
        <p className="ticket-list-item__excerpt">
          <span className="ticket-list-item__id">#{ticket.id}</span> {ticket.description}
        </p>
      </div>
      <div className="ticket-list-item__priority">
        <TicketPriorityLabel priority={ticket.priority} />
      </div>
      <div className="ticket-list-item__status">
        <TicketStatusSelect ticket={ticket} />
      </div>
      <p className="ticket-list-item__created">
        <span className="visually-hidden">Created </span>
        <TicketTimestamp timestamp={ticket.created_at} />
      </p>
      <button
        type="button"
        className="icon-button icon-button--danger ticket-list-item__delete"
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

import { Trash2 } from 'lucide-react'
import type { Ticket } from '../../api/ticketContracts.ts'
import { Dialog } from '../../components/Dialog.tsx'
import { ErrorBanner } from '../../components/ErrorBanner.tsx'
import { useUnresolvedError } from '../../hooks/useUnresolvedError.ts'
import { TicketPriorityLabel } from './TicketPriorityLabel.tsx'
import { TicketStatusSelect } from './TicketStatusSelect.tsx'
import { TicketTimestamp } from './TicketTimestamp.tsx'
import { formatDateTime } from './ticketTimestamps.ts'
import { useTicketDetails } from './ticketHooks.ts'

interface TicketDetailsDrawerProps {
  ticket: Ticket
  onClose: () => void
  onDelete: (ticket: Ticket) => void
}

export function TicketDetailsDrawer({ ticket: listedTicket, onClose, onDelete }: TicketDetailsDrawerProps) {
  const detailsQuery = useTicketDetails(listedTicket)
  const unresolvedError = useUnresolvedError(detailsQuery)
  const ticket = detailsQuery.data ?? listedTicket

  return (
    <Dialog title={`Ticket #${ticket.id}`} variant="drawer" closeOnBackdropClick onClose={onClose}>
      <div className="dialog__body">
        {unresolvedError && <ErrorBanner message={unresolvedError.message} />}
        <h3 className="ticket-details__title">{ticket.title}</h3>

        <dl className="ticket-details__facts">
          <div>
            <dt>Status</dt>
            <dd>
              <TicketStatusSelect ticket={ticket} />
            </dd>
          </div>
          <div>
            <dt>Priority</dt>
            <dd>
              <TicketPriorityLabel priority={ticket.priority} />
            </dd>
          </div>
          <div>
            <dt>Created</dt>
            <dd>
              {formatDateTime(ticket.created_at)}
              <span className="ticket-details__relative">
                <TicketTimestamp timestamp={ticket.created_at} />
              </span>
            </dd>
          </div>
          <div>
            <dt>Last updated</dt>
            <dd>
              {formatDateTime(ticket.updated_at)}
              <span className="ticket-details__relative">
                <TicketTimestamp timestamp={ticket.updated_at} />
              </span>
            </dd>
          </div>
        </dl>

        <section className="ticket-details__description">
          <h4>Description</h4>
          {ticket.description ? (
            <p>{ticket.description}</p>
          ) : (
            <p className="ticket-details__empty">No description was provided.</p>
          )}
        </section>
      </div>

      <footer className="dialog__footer dialog__footer--split">
        <button
          type="button"
          className="button button--danger"
          onClick={() => {
            onDelete(ticket)
          }}
        >
          <Trash2 aria-hidden />
          Delete ticket
        </button>
        <button type="button" className="button" onClick={onClose}>
          Done
        </button>
      </footer>
    </Dialog>
  )
}

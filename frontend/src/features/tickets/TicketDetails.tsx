import { Trash2 } from 'lucide-react'
import type { Ticket } from '../../api/types.ts'
import { Dialog } from '../../components/Dialog.tsx'
import { ErrorMessage } from '../../components/ErrorMessage.tsx'
import { PriorityLabel } from './PriorityLabel.tsx'
import { StatusSelect } from './StatusSelect.tsx'
import { TicketDate } from './TicketDate.tsx'
import { formatDateTime } from './ticketDates.ts'
import { useTicket } from './ticketQueries.ts'

interface TicketDetailsProps {
  ticket: Ticket
  onClose: () => void
  onDelete: (ticket: Ticket) => void
}

export function TicketDetails({ ticket: listedTicket, onClose, onDelete }: TicketDetailsProps) {
  const { data: ticket = listedTicket, error } = useTicket(listedTicket)

  return (
    <Dialog title={`Ticket #${ticket.id}`} variant="drawer" closeOnBackdrop onClose={onClose}>
      <div className="dialog__body">
        {error && <ErrorMessage message={error.message} />}
        <h3 className="details__title">{ticket.title}</h3>

        <dl className="details__facts">
          <div>
            <dt>Status</dt>
            <dd>
              <StatusSelect ticket={ticket} />
            </dd>
          </div>
          <div>
            <dt>Priority</dt>
            <dd>
              <PriorityLabel priority={ticket.priority} />
            </dd>
          </div>
          <div>
            <dt>Created</dt>
            <dd>
              {formatDateTime(ticket.created_at)}
              <span className="details__relative">
                <TicketDate timestamp={ticket.created_at} />
              </span>
            </dd>
          </div>
          <div>
            <dt>Last updated</dt>
            <dd>
              {formatDateTime(ticket.updated_at)}
              <span className="details__relative">
                <TicketDate timestamp={ticket.updated_at} />
              </span>
            </dd>
          </div>
        </dl>

        <section className="details__description">
          <h4>Description</h4>
          {ticket.description ? (
            <p>{ticket.description}</p>
          ) : (
            <p className="details__empty">No description was provided.</p>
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

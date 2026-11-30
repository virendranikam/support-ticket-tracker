import { useId, type ChangeEvent } from 'react'
import { isTicketStatus, TICKET_STATUSES, type Ticket } from '../../api/types.ts'
import { ErrorMessage } from '../../components/ErrorMessage.tsx'
import { PRIORITY_LABELS, STATUS_LABELS } from './ticketLabels.ts'
import { useDeleteTicket, useUpdateTicket } from './ticketQueries.ts'

interface TicketListItemProps {
  ticket: Ticket
}

const dateTimeFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })

export function TicketListItem({ ticket }: TicketListItemProps) {
  const updateTicket = useUpdateTicket()
  const deleteTicket = useDeleteTicket()
  const statusSelectId = useId()

  const isSaving = updateTicket.isPending || deleteTicket.isPending
  const error = updateTicket.error ?? deleteTicket.error

  // While a status change is being saved, show the status the user picked.
  // If saving fails, this falls back to the ticket's real status.
  const shownStatus = updateTicket.isPending ? updateTicket.variables.input.status : ticket.status

  function handleStatusChange(event: ChangeEvent<HTMLSelectElement>) {
    const status = event.target.value
    if (!isTicketStatus(status)) {
      return
    }

    deleteTicket.reset()
    // The API's update replaces the whole ticket, so the unchanged fields are sent along.
    updateTicket.mutate({
      id: ticket.id,
      input: {
        title: ticket.title,
        description: ticket.description,
        priority: ticket.priority,
        status,
      },
    })
  }

  function handleDelete() {
    if (!window.confirm(`Delete "${ticket.title}"? This cannot be undone.`)) {
      return
    }

    updateTicket.reset()
    deleteTicket.mutate(ticket.id)
  }

  return (
    <li className="ticket" aria-busy={isSaving}>
      <div className="ticket__details">
        <h3 className="ticket__title">
          <span className="ticket__id">#{ticket.id}</span> {ticket.title}
        </h3>
        {ticket.description && <p className="ticket__description">{ticket.description}</p>}
        <p className="ticket__meta">
          <span className={`badge badge--${ticket.priority}`}>
            {PRIORITY_LABELS[ticket.priority]} priority
          </span>
          <span>
            Created <time dateTime={ticket.created_at}>{dateTimeFormat.format(new Date(ticket.created_at))}</time>
          </span>
        </p>
      </div>

      <div className="ticket__actions">
        <label className="visually-hidden" htmlFor={statusSelectId}>
          Status of ticket {ticket.id}
        </label>
        <select
          id={statusSelectId}
          className={`status-select status-select--${shownStatus}`}
          value={shownStatus}
          disabled={isSaving}
          onChange={handleStatusChange}
        >
          {TICKET_STATUSES.map((status) => (
            <option key={status} value={status}>
              {STATUS_LABELS[status]}
            </option>
          ))}
        </select>
        <button
          type="button"
          className="button button--danger"
          disabled={isSaving}
          aria-label={`Delete ticket ${ticket.id}: ${ticket.title}`}
          onClick={handleDelete}
        >
          {deleteTicket.isPending ? 'Deleting…' : 'Delete'}
        </button>
      </div>

      {error && <ErrorMessage message={error.message} />}
    </li>
  )
}

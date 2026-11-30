import { useId, useState, type ChangeEvent } from 'react'
import { isTicketStatus, TICKET_STATUSES, type Ticket } from '../../api/types.ts'
import { ErrorMessage } from '../../components/ErrorMessage.tsx'
import { PRIORITY_LABELS, STATUS_LABELS } from './ticketLabels.ts'
import { useChangeTicketStatus, useDeleteTicket } from './ticketQueries.ts'

interface TicketListItemProps {
  ticket: Ticket
}

/** Longer descriptions are shortened in the list, with a button to show the rest. */
const DESCRIPTION_PREVIEW_LENGTH = 160

const dateTimeFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })

function formatDateTime(isoTimestamp: string): string {
  const date = new Date(isoTimestamp)
  // Formatting an invalid date throws. Showing the raw value is better than breaking the page.
  return Number.isNaN(date.getTime()) ? isoTimestamp : dateTimeFormat.format(date)
}

export function TicketListItem({ ticket }: TicketListItemProps) {
  const changeStatus = useChangeTicketStatus()
  const deleteTicket = useDeleteTicket()
  const [isDescriptionExpanded, setIsDescriptionExpanded] = useState(false)
  const statusSelectId = useId()

  const isSaving = changeStatus.isPending || deleteTicket.isPending
  const error = changeStatus.error ?? deleteTicket.error

  // While a status change is being saved, show the status the user picked.
  // If saving fails, this falls back to the ticket's real status.
  const shownStatus = changeStatus.isPending ? changeStatus.variables.status : ticket.status

  const description = ticket.description ?? ''
  const isLongDescription = description.length > DESCRIPTION_PREVIEW_LENGTH
  const shownDescription =
    isLongDescription && !isDescriptionExpanded
      ? `${description.slice(0, DESCRIPTION_PREVIEW_LENGTH).trimEnd()}…`
      : description

  function handleStatusChange(event: ChangeEvent<HTMLSelectElement>) {
    const status = event.target.value
    if (!isTicketStatus(status)) {
      return
    }

    deleteTicket.reset()
    changeStatus.mutate({ id: ticket.id, status })
  }

  function handleDelete() {
    if (!window.confirm(`Delete "${ticket.title}"? This cannot be undone.`)) {
      return
    }

    changeStatus.reset()
    deleteTicket.mutate(ticket.id)
  }

  return (
    <li className="ticket" aria-busy={isSaving}>
      <div className="ticket__details">
        <h3 className="ticket__title">
          <span className="ticket__id">#{ticket.id}</span> {ticket.title}
        </h3>
        {description && (
          <p className="ticket__description">
            {shownDescription}{' '}
            {isLongDescription && (
              <button
                type="button"
                className="link-button"
                aria-expanded={isDescriptionExpanded}
                onClick={() => {
                  setIsDescriptionExpanded(!isDescriptionExpanded)
                }}
              >
                {isDescriptionExpanded ? 'Show less' : 'Show more'}
              </button>
            )}
          </p>
        )}
        <p className="ticket__meta">
          <span className={`badge badge--${ticket.priority}`}>
            {PRIORITY_LABELS[ticket.priority]} priority
          </span>
          <span>
            Created <time dateTime={ticket.created_at}>{formatDateTime(ticket.created_at)}</time>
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

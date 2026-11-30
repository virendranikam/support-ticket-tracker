import { useId } from 'react'
import { isTicketStatus, TICKET_STATUSES, type TicketStatus } from '../../api/types.ts'
import { TITLE_MAX_LENGTH } from './ticketFormValidation.ts'
import { STATUS_LABELS } from './ticketLabels.ts'

interface TicketFiltersProps {
  search: string
  /** `null` means tickets of every status. */
  status: TicketStatus | null
  onSearchChange: (search: string) => void
  onStatusChange: (status: TicketStatus | null) => void
}

const ALL_STATUSES = ''

export function TicketFilters({ search, status, onSearchChange, onStatusChange }: TicketFiltersProps) {
  const id = useId()

  return (
    <div className="filters" role="search">
      <div className="field">
        <label htmlFor={`${id}-search`}>Search by title</label>
        <input
          id={`${id}-search`}
          type="search"
          value={search}
          // A title is never longer than this, so a longer search term could not match anything.
          maxLength={TITLE_MAX_LENGTH}
          placeholder="For example: printer"
          onChange={(event) => {
            onSearchChange(event.target.value)
          }}
        />
      </div>

      <div className="field field--narrow">
        <label htmlFor={`${id}-status`}>Status</label>
        <select
          id={`${id}-status`}
          value={status ?? ALL_STATUSES}
          onChange={(event) => {
            const selected = event.target.value
            onStatusChange(isTicketStatus(selected) ? selected : null)
          }}
        >
          <option value={ALL_STATUSES}>All statuses</option>
          {TICKET_STATUSES.map((option) => (
            <option key={option} value={option}>
              {STATUS_LABELS[option]}
            </option>
          ))}
        </select>
      </div>
    </div>
  )
}

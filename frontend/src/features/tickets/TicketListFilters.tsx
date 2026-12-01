import { Search, X } from 'lucide-react'
import { useId, useRef } from 'react'
import { TICKET_STATUSES, type TicketStatus } from '../../api/ticketContracts.ts'
import { SegmentedControl } from '../../components/SegmentedControl.tsx'
import { TITLE_MAX_LENGTH } from './createTicketValidation.ts'
import { TICKET_STATUS_LABELS } from './ticketDisplay.ts'

interface TicketListFiltersProps {
  titleSearchInput: string
  statusFilter: TicketStatus | null
  onTitleSearchChange: (titleSearchInput: string) => void
  onStatusFilterChange: (statusFilter: TicketStatus | null) => void
}

type StatusFilterOption = TicketStatus | 'all'

const STATUS_FILTER_OPTIONS: { value: StatusFilterOption; label: string }[] = [
  { value: 'all', label: 'All' },
  ...TICKET_STATUSES.map((status) => ({ value: status, label: TICKET_STATUS_LABELS[status] })),
]

export function TicketListFilters({
  titleSearchInput,
  statusFilter,
  onTitleSearchChange,
  onStatusFilterChange,
}: TicketListFiltersProps) {
  const searchId = useId()
  const searchInputRef = useRef<HTMLInputElement>(null)

  return (
    <div className="ticket-list-filters" role="search">
      <SegmentedControl
        legend="Filter by status"
        hideLegend
        options={STATUS_FILTER_OPTIONS}
        value={statusFilter ?? 'all'}
        onChange={(value) => {
          onStatusFilterChange(value === 'all' ? null : value)
        }}
      />

      <div className="title-search">
        <label className="visually-hidden" htmlFor={searchId}>
          Search by title
        </label>
        <Search aria-hidden className="title-search__icon" />
        <input
          ref={searchInputRef}
          id={searchId}
          type="search"
          value={titleSearchInput}
          maxLength={TITLE_MAX_LENGTH}
          placeholder="Search by title"
          autoComplete="off"
          onChange={(event) => {
            onTitleSearchChange(event.target.value)
          }}
        />
        {titleSearchInput && (
          <button
            type="button"
            className="icon-button title-search__clear"
            aria-label="Clear search"
            onClick={() => {
              onTitleSearchChange('')
              searchInputRef.current?.focus()
            }}
          >
            <X aria-hidden />
          </button>
        )}
      </div>
    </div>
  )
}

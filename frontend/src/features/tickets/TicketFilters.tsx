import { Search, X } from 'lucide-react'
import { useId, useRef } from 'react'
import { TICKET_STATUSES, type TicketStatus } from '../../api/types.ts'
import { SegmentedControl } from '../../components/SegmentedControl.tsx'
import { TITLE_MAX_LENGTH } from './ticketFormValidation.ts'
import { STATUS_LABELS } from './ticketLabels.ts'

interface TicketFiltersProps {
  search: string
  status: TicketStatus | null
  onSearchChange: (search: string) => void
  onStatusChange: (status: TicketStatus | null) => void
}

type StatusFilter = TicketStatus | 'all'

const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  ...TICKET_STATUSES.map((status) => ({ value: status, label: STATUS_LABELS[status] })),
]

export function TicketFilters({ search, status, onSearchChange, onStatusChange }: TicketFiltersProps) {
  const searchId = useId()
  const searchInputRef = useRef<HTMLInputElement>(null)

  return (
    <div className="filters" role="search">
      <SegmentedControl
        legend="Status"
        hideLegend
        options={STATUS_OPTIONS}
        value={status ?? 'all'}
        onChange={(value) => {
          onStatusChange(value === 'all' ? null : value)
        }}
      />

      <div className="search">
        <label className="visually-hidden" htmlFor={searchId}>
          Search by title
        </label>
        <Search aria-hidden className="search__icon" />
        <input
          ref={searchInputRef}
          id={searchId}
          type="search"
          value={search}
          maxLength={TITLE_MAX_LENGTH}
          placeholder="Search by title"
          autoComplete="off"
          onChange={(event) => {
            onSearchChange(event.target.value)
          }}
        />
        {search && (
          <button
            type="button"
            className="icon-button search__clear"
            aria-label="Clear search"
            onClick={() => {
              onSearchChange('')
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

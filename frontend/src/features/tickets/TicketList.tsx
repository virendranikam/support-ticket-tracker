import { Inbox, SearchX } from 'lucide-react'
import { isUnreachable } from '../../api/queryClient.ts'
import type { Ticket } from '../../api/types.ts'
import { ErrorMessage } from '../../components/ErrorMessage.tsx'
import { Notice } from '../../components/Notice.tsx'
import { ServiceUnavailable } from '../../components/ServiceUnavailable.tsx'
import { TicketListItem } from './TicketListItem.tsx'
import type { useTicketList } from './ticketQueries.ts'

interface TicketListProps {
  list: ReturnType<typeof useTicketList>
  hasFilters: boolean
  onOpen: (ticket: Ticket) => void
  onDelete: (ticket: Ticket) => void
  onCreate: () => void
  onClearFilters: () => void
}

const SKELETON_ROWS = ['first', 'second', 'third', 'fourth', 'fifth']

export function TicketList({ list, hasFilters, onOpen, onDelete, onCreate, onClearFilters }: TicketListProps) {
  function retry() {
    void list.refetch()
  }

  if (list.isError && !list.data) {
    return isUnreachable(list.error) ? (
      <ServiceUnavailable isRetrying={list.isFetching} onRetry={retry} />
    ) : (
      <div className="queue__message">
        <ErrorMessage message={`The tickets could not be loaded. ${list.error.message}`} onRetry={retry} />
      </div>
    )
  }

  // An empty placeholder belongs to the previous request, so its empty state would be wrong.
  if (!list.data || (list.isPlaceholderData && list.data.items.length === 0)) {
    return <TicketListSkeleton />
  }

  if (list.data.items.length === 0) {
    return hasFilters ? (
      <Notice icon={SearchX} title="No matching tickets">
        <p>No ticket matches the current search and status.</p>
        <button type="button" className="button" onClick={onClearFilters}>
          Clear filters
        </button>
      </Notice>
    ) : (
      <Notice icon={Inbox} title="No tickets yet">
        <p>Tickets you create show up here, newest first.</p>
        <button type="button" className="button button--primary" onClick={onCreate}>
          Create the first ticket
        </button>
      </Notice>
    )
  }

  return (
    <>
      {list.isError && (
        <div className="queue__message">
          <ErrorMessage message={`These tickets may be out of date. ${list.error.message}`} onRetry={retry} />
        </div>
      )}
      <div className="ticket-columns" aria-hidden="true">
        <span>Ticket</span>
        <span>Priority</span>
        <span>Status</span>
        <span>Created</span>
      </div>
      <ul
        className={list.isPlaceholderData ? 'tickets tickets--updating' : 'tickets'}
        aria-labelledby="tickets-heading"
        aria-busy={list.isPlaceholderData}
      >
        {list.data.items.map((ticket) => (
          <TicketListItem key={ticket.id} ticket={ticket} onOpen={onOpen} onDelete={onDelete} />
        ))}
      </ul>
    </>
  )
}

function TicketListSkeleton() {
  return (
    <>
      <p className="visually-hidden" role="status">
        Loading tickets…
      </p>
      <div className="tickets pulse" aria-hidden="true">
        {SKELETON_ROWS.map((row) => (
          <div key={row} className="ticket-skeleton">
            <span className="placeholder placeholder--title" />
            <span className="placeholder placeholder--line" />
          </div>
        ))}
      </div>
    </>
  )
}

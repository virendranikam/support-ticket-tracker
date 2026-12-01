import { Inbox, SearchX } from 'lucide-react'
import { isServiceUnavailable } from '../../api/httpClient.ts'
import type { Ticket } from '../../api/ticketContracts.ts'
import { ErrorBanner } from '../../components/ErrorBanner.tsx'
import { MessagePanel } from '../../components/MessagePanel.tsx'
import { ServiceUnavailablePanel } from '../../components/ServiceUnavailablePanel.tsx'
import { useUnresolvedError } from '../../hooks/useUnresolvedError.ts'
import { TicketListItem } from './TicketListItem.tsx'
import type { useTicketList } from './ticketHooks.ts'

interface TicketListProps {
  ticketListQuery: ReturnType<typeof useTicketList>
  hasFilters: boolean
  onViewTicket: (ticket: Ticket) => void
  onDeleteTicket: (ticket: Ticket) => void
  onNewTicket: () => void
  onClearFilters: () => void
  onFocusedTicketRemoved: () => void
}

const SKELETON_ROWS = ['first', 'second', 'third', 'fourth', 'fifth']

export function TicketList({
  ticketListQuery,
  hasFilters,
  onViewTicket,
  onDeleteTicket,
  onNewTicket,
  onClearFilters,
  onFocusedTicketRemoved,
}: TicketListProps) {
  const { data: ticketList, isPlaceholderData, isFetching } = ticketListQuery
  const unresolvedError = useUnresolvedError(ticketListQuery)

  function retry() {
    void ticketListQuery.refetch()
  }

  if (unresolvedError && (!ticketList || isPlaceholderData)) {
    return isServiceUnavailable(unresolvedError) ? (
      <ServiceUnavailablePanel reason={unresolvedError.message} isRetrying={isFetching} onRetry={retry} />
    ) : (
      <div className="ticket-list-panel__message">
        <ErrorBanner message={`The tickets could not be loaded. ${unresolvedError.message}`} onRetry={retry} />
      </div>
    )
  }

  // An empty placeholder belongs to the previous request, so its empty state would be wrong.
  if (!ticketList || (isPlaceholderData && ticketList.items.length === 0)) {
    return <TicketListSkeleton />
  }

  if (ticketList.items.length === 0) {
    return hasFilters ? (
      <MessagePanel icon={SearchX} title="No matching tickets">
        <p>No ticket matches the current search and status.</p>
        <button type="button" className="button" onClick={onClearFilters}>
          Clear filters
        </button>
      </MessagePanel>
    ) : (
      <MessagePanel icon={Inbox} title="No tickets yet">
        <p>Tickets you create show up here, newest first.</p>
        <button type="button" className="button button--primary" onClick={onNewTicket}>
          Create the first ticket
        </button>
      </MessagePanel>
    )
  }

  return (
    <>
      {unresolvedError && (
        <div className="ticket-list-panel__message">
          <ErrorBanner message={`These tickets may be out of date. ${unresolvedError.message}`} onRetry={retry} />
        </div>
      )}
      <div className="ticket-list-headings" aria-hidden="true">
        <span>Ticket</span>
        <span>Priority</span>
        <span>Status</span>
        <span>Created</span>
      </div>
      <ul
        className={isPlaceholderData ? 'ticket-list ticket-list--updating' : 'ticket-list'}
        aria-labelledby="tickets-heading"
        aria-busy={isPlaceholderData}
      >
        {ticketList.items.map((ticket) => (
          <TicketListItem
            key={ticket.id}
            ticket={ticket}
            onView={onViewTicket}
            onDelete={onDeleteTicket}
            onRemovedWithFocus={onFocusedTicketRemoved}
          />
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
      <div className="ticket-list is-pulsing" aria-hidden="true">
        {SKELETON_ROWS.map((row) => (
          <div key={row} className="ticket-list-skeleton">
            <span className="skeleton skeleton--title" />
            <span className="skeleton skeleton--line" />
          </div>
        ))}
      </div>
    </>
  )
}

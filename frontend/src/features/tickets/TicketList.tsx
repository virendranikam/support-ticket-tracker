import { Inbox, SearchX } from 'lucide-react'
import { isServiceUnreachable } from '../../api/queryClient.ts'
import type { Ticket } from '../../api/ticketContracts.ts'
import { ErrorBanner } from '../../components/ErrorBanner.tsx'
import { MessagePanel } from '../../components/MessagePanel.tsx'
import { ServiceUnavailablePanel } from '../../components/ServiceUnavailablePanel.tsx'
import { TicketListItem } from './TicketListItem.tsx'
import type { useTicketList } from './ticketHooks.ts'

interface TicketListProps {
  ticketList: ReturnType<typeof useTicketList>
  hasFilters: boolean
  onOpenTicket: (ticket: Ticket) => void
  onDeleteTicket: (ticket: Ticket) => void
  onCreateTicket: () => void
  onClearFilters: () => void
}

const SKELETON_ROWS = ['first', 'second', 'third', 'fourth', 'fifth']

export function TicketList({
  ticketList,
  hasFilters,
  onOpenTicket,
  onDeleteTicket,
  onCreateTicket,
  onClearFilters,
}: TicketListProps) {
  function retry() {
    void ticketList.refetch()
  }

  if (ticketList.isError && !ticketList.data) {
    return isServiceUnreachable(ticketList.error) ? (
      <ServiceUnavailablePanel isRetrying={ticketList.isFetching} onRetry={retry} />
    ) : (
      <div className="ticket-list-panel__message">
        <ErrorBanner message={`The tickets could not be loaded. ${ticketList.error.message}`} onRetry={retry} />
      </div>
    )
  }

  // An empty placeholder belongs to the previous request, so its empty state would be wrong.
  if (!ticketList.data || (ticketList.isPlaceholderData && ticketList.data.items.length === 0)) {
    return <TicketListSkeleton />
  }

  if (ticketList.data.items.length === 0) {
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
        <button type="button" className="button button--primary" onClick={onCreateTicket}>
          Create the first ticket
        </button>
      </MessagePanel>
    )
  }

  return (
    <>
      {ticketList.isError && (
        <div className="ticket-list-panel__message">
          <ErrorBanner message={`These tickets may be out of date. ${ticketList.error.message}`} onRetry={retry} />
        </div>
      )}
      <div className="ticket-list-headings" aria-hidden="true">
        <span>Ticket</span>
        <span>Priority</span>
        <span>Status</span>
        <span>Created</span>
      </div>
      <ul
        className={ticketList.isPlaceholderData ? 'ticket-list ticket-list--updating' : 'ticket-list'}
        aria-labelledby="tickets-heading"
        aria-busy={ticketList.isPlaceholderData}
      >
        {ticketList.data.items.map((ticket) => (
          <TicketListItem key={ticket.id} ticket={ticket} onOpen={onOpenTicket} onDelete={onDeleteTicket} />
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

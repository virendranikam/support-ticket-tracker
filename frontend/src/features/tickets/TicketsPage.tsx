import { useEffect, useRef, useState } from 'react'
import type { Ticket, TicketStatus } from '../../api/types.ts'
import { ErrorMessage } from '../../components/ErrorMessage.tsx'
import { Pagination } from '../../components/Pagination.tsx'
import { useDebouncedValue } from '../../hooks/useDebouncedValue.ts'
import { CreateTicketForm } from './CreateTicketForm.tsx'
import { SummaryPanel } from './SummaryPanel.tsx'
import { TicketFilters } from './TicketFilters.tsx'
import { TicketListItem } from './TicketListItem.tsx'
import { useTicketList } from './ticketQueries.ts'

const PAGE_SIZE = 10
const SEARCH_DEBOUNCE_MS = 300
const NOTICE_DURATION_MS = 5000

interface PageSelection {
  page: number
  /** The filter this page number was chosen under. */
  status: TicketStatus | null
  search: string
}

export function TicketsPage() {
  const [status, setStatus] = useState<TicketStatus | null>(null)
  const [searchInput, setSearchInput] = useState('')
  const [pageSelection, setPageSelection] = useState<PageSelection>({ page: 1, status: null, search: '' })
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const newTicketButtonRef = useRef<HTMLButtonElement>(null)

  // Wait until the user pauses typing, so the API is not called on every keystroke.
  const search = useDebouncedValue(searchInput.trim(), SEARCH_DEBOUNCE_MS)

  // A page number only makes sense for the filter it was chosen under. As soon as the status or
  // the search term changes, the list starts again from page 1, in the same request.
  const page = pageSelection.status === status && pageSelection.search === search ? pageSelection.page : 1

  const ticketList = useTicketList({ status, search, page, pageSize: PAGE_SIZE })
  const totalPages = ticketList.data?.total_pages ?? 0

  function goToPage(nextPage: number) {
    setPageSelection({ page: nextPage, status, search })
  }

  // The current page can fall off the end, for example after deleting the last ticket on the last
  // page. When the API reports fewer pages, move to the last one. Setting state while rendering is
  // safe here because the condition is false again on the next render.
  if (totalPages > 0 && page > totalPages) {
    goToPage(totalPages)
  }

  useEffect(() => {
    if (notice === null) {
      return
    }
    const timeoutId = window.setTimeout(() => {
      setNotice(null)
    }, NOTICE_DURATION_MS)
    return () => {
      window.clearTimeout(timeoutId)
    }
  }, [notice])

  function closeForm() {
    setIsFormOpen(false)
    newTicketButtonRef.current?.focus()
  }

  function handleCreated(ticket: Ticket) {
    closeForm()
    setNotice(`Ticket #${ticket.id} was created.`)
    // New tickets are listed first, so go to where the new ticket is.
    goToPage(1)
  }

  function renderTickets() {
    // "Placeholder" data is the previous page or filter, shown while the requested one loads.
    // If that placeholder is empty, its "no tickets" message would be about the wrong request.
    const isWaitingForFirstTickets =
      ticketList.isPending || (ticketList.isPlaceholderData && ticketList.data.items.length === 0)

    if (isWaitingForFirstTickets) {
      return (
        <p className="state-message" role="status">
          Loading tickets…
        </p>
      )
    }

    if (ticketList.isError) {
      return (
        <ErrorMessage
          message={`The tickets could not be loaded. ${ticketList.error.message}`}
          onRetry={() => {
            void ticketList.refetch()
          }}
        />
      )
    }

    if (ticketList.data.items.length === 0) {
      const hasFilters = status !== null || search !== ''
      return (
        <p className="state-message">
          {hasFilters
            ? 'No tickets match the current search and status filter.'
            : 'There are no tickets yet. Use “New ticket” to create the first one.'}
        </p>
      )
    }

    return (
      <ul
        className={ticketList.isPlaceholderData ? 'ticket-list ticket-list--updating' : 'ticket-list'}
        aria-busy={ticketList.isPlaceholderData}
      >
        {ticketList.data.items.map((ticket) => (
          <TicketListItem key={ticket.id} ticket={ticket} />
        ))}
      </ul>
    )
  }

  return (
    <div className="app">
      <header className="app-header">
        <div>
          <h1>Support Ticket Tracker</h1>
          <p className="app-header__tagline">Create, track and close support tickets.</p>
        </div>
        <button
          ref={newTicketButtonRef}
          type="button"
          className="button button--primary"
          aria-expanded={isFormOpen}
          onClick={() => {
            setIsFormOpen(true)
          }}
        >
          New ticket
        </button>
      </header>

      {/* Always rendered so screen readers announce the notice when its text appears. */}
      <div role="status">{notice && <p className="alert alert--success">{notice}</p>}</div>

      <main className="app__main">
        <SummaryPanel />

        {isFormOpen && <CreateTicketForm onCreated={handleCreated} onCancel={closeForm} />}

        <section className="panel" aria-labelledby="tickets-heading">
          <div className="panel__header">
            <h2 id="tickets-heading">Tickets</h2>
            {ticketList.data && !ticketList.isPlaceholderData && (
              <p className="panel__count">
                {ticketList.data.total_count} {ticketList.data.total_count === 1 ? 'ticket' : 'tickets'} found
              </p>
            )}
          </div>

          <TicketFilters
            search={searchInput}
            status={status}
            onSearchChange={setSearchInput}
            onStatusChange={setStatus}
          />

          {renderTickets()}

          {totalPages > 1 && <Pagination page={page} totalPages={totalPages} onPageChange={goToPage} />}
        </section>
      </main>
    </div>
  )
}

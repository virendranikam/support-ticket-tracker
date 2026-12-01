import { Plus } from 'lucide-react'
import { useCallback, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import type { Ticket, TicketStatus } from '../../api/ticketContracts.ts'
import { AppLogo } from '../../components/AppLogo.tsx'
import { useDebouncedValue } from '../../hooks/useDebouncedValue.ts'
import { CreateTicketDrawer } from './CreateTicketDrawer.tsx'
import { DeleteTicketDialog } from './DeleteTicketDialog.tsx'
import { TicketDetailsDrawer } from './TicketDetailsDrawer.tsx'
import { TicketList } from './TicketList.tsx'
import { TicketListFilters } from './TicketListFilters.tsx'
import { TicketPagination } from './TicketPagination.tsx'
import { TicketSummaryPanel } from './TicketSummaryPanel.tsx'
import { useTicketList } from './ticketHooks.ts'

const FIRST_PAGE = 1
const TICKETS_PER_PAGE = 10
const TITLE_SEARCH_DEBOUNCE_MS = 300

type ActiveDialog = { kind: 'create' } | { kind: 'details' | 'delete'; ticket: Ticket }

export function TicketsPage() {
  const [statusFilter, setStatusFilter] = useState<TicketStatus | null>(null)
  const [titleSearchInput, setTitleSearchInput] = useState('')
  const [titleSearchText, setTitleSearchText] = useState('')
  const [currentPage, setCurrentPage] = useState(FIRST_PAGE)
  const [activeDialog, setActiveDialog] = useState<ActiveDialog | null>(null)
  const ticketListHeadingRef = useRef<HTMLHeadingElement>(null)

  // The page is reset in the same render as the search text, so the list is requested only once.
  const debouncedTitleSearch = useDebouncedValue(titleSearchInput.trim(), TITLE_SEARCH_DEBOUNCE_MS)
  if (debouncedTitleSearch !== titleSearchText) {
    setTitleSearchText(debouncedTitleSearch)
    setCurrentPage(FIRST_PAGE)
  }

  const ticketListQuery = useTicketList({
    status: statusFilter,
    titleSearchText,
    page: currentPage,
    pageSize: TICKETS_PER_PAGE,
  })
  const loadedTicketList = ticketListQuery.isPlaceholderData ? undefined : ticketListQuery.data
  const totalCount = ticketListQuery.data?.total_count ?? 0
  const totalPages = ticketListQuery.data?.total_pages ?? 0

  // Step back if the current page no longer exists, for example after deleting its last ticket.
  if (loadedTicketList && totalPages > 0 && currentPage > totalPages) {
    setCurrentPage(totalPages)
  }

  const focusTicketListHeading = useCallback(() => {
    ticketListHeadingRef.current?.focus({ preventScroll: true })
  }, [])

  function openCreateDrawer() {
    setActiveDialog({ kind: 'create' })
  }

  function openDetailsDrawer(ticket: Ticket) {
    setActiveDialog({ kind: 'details', ticket })
  }

  function openDeleteDialog(ticket: Ticket) {
    setActiveDialog({ kind: 'delete', ticket })
  }

  function closeDialog() {
    flushSync(() => {
      setActiveDialog(null)
    })
    // The browser returns focus to where it was, unless that element has been removed.
    if (document.activeElement === document.body) {
      focusTicketListHeading()
    }
  }

  function handleStatusFilterChange(newStatusFilter: TicketStatus | null) {
    setStatusFilter(newStatusFilter)
    setCurrentPage(FIRST_PAGE)
  }

  function clearFilters() {
    setStatusFilter(null)
    setTitleSearchInput('')
    setCurrentPage(FIRST_PAGE)
  }

  function handleTicketCreated() {
    // Filters could hide the new ticket.
    clearFilters()
    closeDialog()
  }

  return (
    <>
      <header className="page-header">
        <div className="page-container">
          <div className="page-header__bar">
            <AppLogo />
            <h1>Support Ticket Tracker</h1>
            <button type="button" className="button button--on-header" onClick={openCreateDrawer}>
              <Plus aria-hidden />
              New ticket
            </button>
          </div>
          <TicketSummaryPanel />
        </div>
      </header>

      <main className="page-container page-content">
        <section className="ticket-list-panel" aria-labelledby="tickets-heading">
          <div className="ticket-list-panel__header">
            <h2 id="tickets-heading" ref={ticketListHeadingRef} tabIndex={-1}>
              Tickets
            </h2>
            <p className="ticket-list-panel__count" role="status">
              {loadedTicketList && `${totalCount} found`}
            </p>
            <TicketListFilters
              titleSearchInput={titleSearchInput}
              statusFilter={statusFilter}
              onTitleSearchChange={setTitleSearchInput}
              onStatusFilterChange={handleStatusFilterChange}
            />
          </div>

          <TicketList
            ticketListQuery={ticketListQuery}
            hasFilters={statusFilter !== null || titleSearchText !== ''}
            onViewTicket={openDetailsDrawer}
            onDeleteTicket={openDeleteDialog}
            onNewTicket={openCreateDrawer}
            onClearFilters={clearFilters}
            onFocusedTicketRemoved={focusTicketListHeading}
          />

          {totalPages > 1 && (
            <TicketPagination
              currentPage={currentPage}
              pageSize={TICKETS_PER_PAGE}
              totalCount={totalCount}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
            />
          )}
        </section>
      </main>

      {activeDialog?.kind === 'create' && (
        <CreateTicketDrawer onCreated={handleTicketCreated} onClose={closeDialog} />
      )}
      {activeDialog?.kind === 'details' && (
        <TicketDetailsDrawer ticket={activeDialog.ticket} onClose={closeDialog} onDelete={openDeleteDialog} />
      )}
      {activeDialog?.kind === 'delete' && (
        <DeleteTicketDialog ticket={activeDialog.ticket} onClose={closeDialog} onDeleted={closeDialog} />
      )}
    </>
  )
}

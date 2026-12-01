import { Plus } from 'lucide-react'
import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import type { Ticket, TicketStatus } from '../../api/ticketContracts.ts'
import { AppLogo } from '../../components/AppLogo.tsx'
import { TicketPagination } from './TicketPagination.tsx'
import { useDebouncedValue } from '../../hooks/useDebouncedValue.ts'
import { CreateTicketDrawer } from './CreateTicketDrawer.tsx'
import { DeleteTicketDialog } from './DeleteTicketDialog.tsx'
import { TicketSummaryPanel } from './TicketSummaryPanel.tsx'
import { TicketDetailsDrawer } from './TicketDetailsDrawer.tsx'
import { TicketListFilters } from './TicketListFilters.tsx'
import { TicketList } from './TicketList.tsx'
import { useTicketList } from './ticketHooks.ts'

const TICKETS_PER_PAGE = 10
const TITLE_SEARCH_DEBOUNCE_MS = 300

interface SelectedPage {
  page: number
  statusFilter: TicketStatus | null
  titleSearchText: string
}

type OpenDialog = { kind: 'create' } | { kind: 'details' | 'delete'; ticket: Ticket }

export function TicketsPage() {
  const [statusFilter, setStatusFilter] = useState<TicketStatus | null>(null)
  const [titleSearchInput, setTitleSearchInput] = useState('')
  const [selectedPage, setSelectedPage] = useState<SelectedPage>({
    page: 1,
    statusFilter: null,
    titleSearchText: '',
  })
  const [openDialog, setOpenDialog] = useState<OpenDialog | null>(null)
  const ticketListHeadingRef = useRef<HTMLHeadingElement>(null)

  const titleSearchText = useDebouncedValue(titleSearchInput.trim(), TITLE_SEARCH_DEBOUNCE_MS)

  // A page number only applies to the filter it was chosen under.
  const currentPage =
    selectedPage.statusFilter === statusFilter && selectedPage.titleSearchText === titleSearchText
      ? selectedPage.page
      : 1

  const ticketList = useTicketList({
    status: statusFilter,
    titleSearchText,
    page: currentPage,
    pageSize: TICKETS_PER_PAGE,
  })
  const totalCount = ticketList.data?.total_count ?? 0
  const totalPages = ticketList.data?.total_pages ?? 0

  function goToPage(page: number) {
    setSelectedPage({ page, statusFilter, titleSearchText })
  }

  // Step back if the current page no longer exists, for example after deleting its last ticket.
  if (totalPages > 0 && currentPage > totalPages) {
    goToPage(totalPages)
  }

  function closeDialog() {
    setOpenDialog(null)
  }

  function openCreateDrawer() {
    setOpenDialog({ kind: 'create' })
  }

  function openDetailsDrawer(ticket: Ticket) {
    setOpenDialog({ kind: 'details', ticket })
  }

  function openDeleteDialog(ticket: Ticket) {
    setOpenDialog({ kind: 'delete', ticket })
  }

  function handleCreated() {
    closeDialog()
    goToPage(1)
  }

  function handleDeleted() {
    // The heading cannot take focus until the dialog has closed.
    flushSync(closeDialog)
    ticketListHeadingRef.current?.focus()
  }

  function clearFilters() {
    setStatusFilter(null)
    setTitleSearchInput('')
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
            {ticketList.data && !ticketList.isPlaceholderData && (
              <p className="ticket-list-panel__count">{totalCount} found</p>
            )}
            <TicketListFilters
              titleSearchInput={titleSearchInput}
              statusFilter={statusFilter}
              onTitleSearchChange={setTitleSearchInput}
              onStatusFilterChange={setStatusFilter}
            />
          </div>

          <TicketList
            ticketList={ticketList}
            hasFilters={statusFilter !== null || titleSearchText !== ''}
            onOpenTicket={openDetailsDrawer}
            onDeleteTicket={openDeleteDialog}
            onCreateTicket={openCreateDrawer}
            onClearFilters={clearFilters}
          />

          {totalPages > 1 && (
            <TicketPagination
              currentPage={currentPage}
              pageSize={TICKETS_PER_PAGE}
              totalCount={totalCount}
              totalPages={totalPages}
              onPageChange={goToPage}
            />
          )}
        </section>
      </main>

      {openDialog?.kind === 'create' && <CreateTicketDrawer onCreated={handleCreated} onClose={closeDialog} />}
      {openDialog?.kind === 'details' && (
        <TicketDetailsDrawer ticket={openDialog.ticket} onClose={closeDialog} onDelete={openDeleteDialog} />
      )}
      {openDialog?.kind === 'delete' && (
        <DeleteTicketDialog ticket={openDialog.ticket} onClose={closeDialog} onDeleted={handleDeleted} />
      )}
    </>
  )
}

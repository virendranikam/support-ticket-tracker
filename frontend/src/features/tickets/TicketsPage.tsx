import { Plus } from 'lucide-react'
import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import type { Ticket, TicketStatus } from '../../api/types.ts'
import { Logo } from '../../components/Logo.tsx'
import { Pagination } from '../../components/Pagination.tsx'
import { useDebouncedValue } from '../../hooks/useDebouncedValue.ts'
import { CreateTicketForm } from './CreateTicketForm.tsx'
import { DeleteTicketDialog } from './DeleteTicketDialog.tsx'
import { SummaryPanel } from './SummaryPanel.tsx'
import { TicketDetails } from './TicketDetails.tsx'
import { TicketFilters } from './TicketFilters.tsx'
import { TicketList } from './TicketList.tsx'
import { useTicketList } from './ticketQueries.ts'

const PAGE_SIZE = 10
const SEARCH_DEBOUNCE_MS = 300

interface PageSelection {
  page: number
  status: TicketStatus | null
  search: string
}

type OpenDialog = { kind: 'create' } | { kind: 'details' | 'delete'; ticket: Ticket }

export function TicketsPage() {
  const [status, setStatus] = useState<TicketStatus | null>(null)
  const [searchInput, setSearchInput] = useState('')
  const [pageSelection, setPageSelection] = useState<PageSelection>({ page: 1, status: null, search: '' })
  const [openDialog, setOpenDialog] = useState<OpenDialog | null>(null)
  const queueHeadingRef = useRef<HTMLHeadingElement>(null)

  const search = useDebouncedValue(searchInput.trim(), SEARCH_DEBOUNCE_MS)

  // A page number only applies to the filter it was chosen under.
  const page = pageSelection.status === status && pageSelection.search === search ? pageSelection.page : 1

  const ticketList = useTicketList({ status, search, page, pageSize: PAGE_SIZE })
  const totalCount = ticketList.data?.total_count ?? 0
  const totalPages = ticketList.data?.total_pages ?? 0

  function goToPage(nextPage: number) {
    setPageSelection({ page: nextPage, status, search })
  }

  // Step back if the current page no longer exists, for example after deleting its last ticket.
  if (totalPages > 0 && page > totalPages) {
    goToPage(totalPages)
  }

  function closeDialog() {
    setOpenDialog(null)
  }

  function openCreate() {
    setOpenDialog({ kind: 'create' })
  }

  function openDetails(ticket: Ticket) {
    setOpenDialog({ kind: 'details', ticket })
  }

  function openDelete(ticket: Ticket) {
    setOpenDialog({ kind: 'delete', ticket })
  }

  function handleCreated() {
    closeDialog()
    goToPage(1)
  }

  function handleDeleted() {
    // The heading cannot take focus until the dialog has closed.
    flushSync(closeDialog)
    queueHeadingRef.current?.focus()
  }

  function clearFilters() {
    setStatus(null)
    setSearchInput('')
  }

  return (
    <>
      <header className="band">
        <div className="container">
          <div className="topbar">
            <Logo />
            <h1>Support Ticket Tracker</h1>
            <button type="button" className="button button--on-band" onClick={openCreate}>
              <Plus aria-hidden />
              New ticket
            </button>
          </div>
          <SummaryPanel />
        </div>
      </header>

      <main className="container main">
        <section className="queue" aria-labelledby="tickets-heading">
          <div className="queue__header">
            <h2 id="tickets-heading" ref={queueHeadingRef} tabIndex={-1}>
              Tickets
            </h2>
            {ticketList.data && !ticketList.isPlaceholderData && (
              <p className="queue__count">{totalCount} found</p>
            )}
            <TicketFilters
              search={searchInput}
              status={status}
              onSearchChange={setSearchInput}
              onStatusChange={setStatus}
            />
          </div>

          <TicketList
            list={ticketList}
            hasFilters={status !== null || search !== ''}
            onOpen={openDetails}
            onDelete={openDelete}
            onCreate={openCreate}
            onClearFilters={clearFilters}
          />

          {totalPages > 1 && (
            <Pagination
              page={page}
              pageSize={PAGE_SIZE}
              totalCount={totalCount}
              totalPages={totalPages}
              onPageChange={goToPage}
            />
          )}
        </section>
      </main>

      {openDialog?.kind === 'create' && <CreateTicketForm onCreated={handleCreated} onClose={closeDialog} />}
      {openDialog?.kind === 'details' && (
        <TicketDetails ticket={openDialog.ticket} onClose={closeDialog} onDelete={openDelete} />
      )}
      {openDialog?.kind === 'delete' && (
        <DeleteTicketDialog ticket={openDialog.ticket} onClose={closeDialog} onDeleted={handleDeleted} />
      )}
    </>
  )
}

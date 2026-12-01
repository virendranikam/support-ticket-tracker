import { ChevronLeft, ChevronRight } from 'lucide-react'

interface TicketPaginationProps {
  currentPage: number
  pageSize: number
  totalCount: number
  totalPages: number
  onPageChange: (page: number) => void
}

export function TicketPagination({
  currentPage,
  pageSize,
  totalCount,
  totalPages,
  onPageChange,
}: TicketPaginationProps) {
  const firstTicketNumber = (currentPage - 1) * pageSize + 1
  const lastTicketNumber = Math.min(currentPage * pageSize, totalCount)

  return (
    <nav className="ticket-pagination" aria-label="Ticket pages">
      <p>
        Showing <strong>{firstTicketNumber}</strong> to <strong>{lastTicketNumber}</strong> of <strong>{totalCount}</strong>
      </p>
      <div className="ticket-pagination__controls">
        <button
          type="button"
          className="button button--small"
          disabled={currentPage <= 1}
          onClick={() => {
            onPageChange(currentPage - 1)
          }}
        >
          <ChevronLeft aria-hidden />
          Previous
        </button>
        <p>
          Page {currentPage} of {totalPages}
        </p>
        <button
          type="button"
          className="button button--small"
          disabled={currentPage >= totalPages}
          onClick={() => {
            onPageChange(currentPage + 1)
          }}
        >
          Next
          <ChevronRight aria-hidden />
        </button>
      </div>
    </nav>
  )
}

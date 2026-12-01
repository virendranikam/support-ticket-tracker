import { ChevronLeft, ChevronRight } from 'lucide-react'

interface PaginationProps {
  page: number
  pageSize: number
  totalCount: number
  totalPages: number
  onPageChange: (page: number) => void
}

export function Pagination({ page, pageSize, totalCount, totalPages, onPageChange }: PaginationProps) {
  const first = (page - 1) * pageSize + 1
  const last = Math.min(page * pageSize, totalCount)

  return (
    <nav className="pagination" aria-label="Ticket pages">
      <p className="pagination__range">
        Showing <strong>{first}</strong> to <strong>{last}</strong> of <strong>{totalCount}</strong>
      </p>
      <div className="pagination__controls">
        <button
          type="button"
          className="button button--small"
          disabled={page <= 1}
          onClick={() => {
            onPageChange(page - 1)
          }}
        >
          <ChevronLeft aria-hidden />
          Previous
        </button>
        <p className="pagination__page">
          Page {page} of {totalPages}
        </p>
        <button
          type="button"
          className="button button--small"
          disabled={page >= totalPages}
          onClick={() => {
            onPageChange(page + 1)
          }}
        >
          Next
          <ChevronRight aria-hidden />
        </button>
      </div>
    </nav>
  )
}

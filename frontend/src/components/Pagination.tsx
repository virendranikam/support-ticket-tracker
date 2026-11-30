interface PaginationProps {
  page: number
  totalPages: number
  onPageChange: (page: number) => void
}

export function Pagination({ page, totalPages, onPageChange }: PaginationProps) {
  return (
    <nav className="pagination" aria-label="Ticket pages">
      <button
        type="button"
        className="button"
        disabled={page <= 1}
        onClick={() => {
          onPageChange(page - 1)
        }}
      >
        Previous
      </button>
      <p className="pagination__status">
        Page {page} of {totalPages}
      </p>
      <button
        type="button"
        className="button"
        disabled={page >= totalPages}
        onClick={() => {
          onPageChange(page + 1)
        }}
      >
        Next
      </button>
    </nav>
  )
}

import { isNotFound } from '../../api/httpClient.ts'
import type { Ticket } from '../../api/ticketContracts.ts'
import { Dialog } from '../../components/Dialog.tsx'
import { ErrorBanner } from '../../components/ErrorBanner.tsx'
import { useDeleteTicket } from './ticketHooks.ts'

interface DeleteTicketDialogProps {
  ticket: Ticket
  onClose: () => void
  onDeleted: () => void
}

export function DeleteTicketDialog({ ticket, onClose, onDeleted }: DeleteTicketDialogProps) {
  const deleteTicket = useDeleteTicket()

  return (
    <Dialog title="Delete this ticket?" variant="centered" closeOnBackdropClick onClose={onClose}>
      <div className="dialog__body">
        <p className="ticket-to-delete">
          <strong>{ticket.title}</strong>
          <span>Ticket #{ticket.id}</span>
        </p>
        <p>The ticket is removed for everyone. This cannot be undone.</p>
        {deleteTicket.isError && <ErrorBanner message={deleteTicket.error.message} />}
      </div>
      <footer className="dialog__footer">
        <button type="button" className="button" onClick={onClose}>
          Keep ticket
        </button>
        <button
          type="button"
          className="button button--danger-solid"
          disabled={deleteTicket.isPending}
          onClick={() => {
            deleteTicket.mutate(ticket.id, {
              onSuccess: onDeleted,
              onError: (error) => {
                if (isNotFound(error)) {
                  onDeleted()
                }
              },
            })
          }}
        >
          {deleteTicket.isPending ? 'Deleting…' : 'Delete ticket'}
        </button>
      </footer>
    </Dialog>
  )
}

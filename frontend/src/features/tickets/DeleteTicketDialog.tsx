import type { Ticket } from '../../api/types.ts'
import { Dialog } from '../../components/Dialog.tsx'
import { ErrorMessage } from '../../components/ErrorMessage.tsx'
import { useDeleteTicket } from './ticketQueries.ts'

interface DeleteTicketDialogProps {
  ticket: Ticket
  onClose: () => void
  onDeleted: () => void
}

export function DeleteTicketDialog({ ticket, onClose, onDeleted }: DeleteTicketDialogProps) {
  const deleteTicket = useDeleteTicket()

  return (
    <Dialog title="Delete this ticket?" variant="modal" closeOnBackdrop onClose={onClose}>
      <div className="dialog__body">
        <p className="delete-summary">
          <strong>{ticket.title}</strong>
          <span>Ticket #{ticket.id}</span>
        </p>
        <p>The ticket is removed for everyone. This cannot be undone.</p>
        {deleteTicket.isError && <ErrorMessage message={deleteTicket.error.message} />}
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
            deleteTicket.mutate(ticket.id, { onSuccess: onDeleted })
          }}
        >
          {deleteTicket.isPending ? 'Deleting…' : 'Delete ticket'}
        </button>
      </footer>
    </Dialog>
  )
}

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { isNotFound } from '../../api/httpClient.ts'
import {
  changeTicketStatus,
  createTicket,
  deleteTicket,
  getTicket,
  getTicketSummary,
  listTickets,
  type TicketListCriteria,
} from '../../api/ticketApi.ts'
import type { Ticket, TicketStatus } from '../../api/ticketContracts.ts'
import { useToast } from '../../hooks/useToast.ts'
import { TICKET_STATUS_LABELS } from './ticketDisplay.ts'

const ticketQueryKeys = {
  all: ['tickets'] as const,
  list: (criteria: TicketListCriteria) => ['tickets', 'list', criteria] as const,
  details: (ticketId: number) => ['tickets', 'details', ticketId] as const,
  summary: ['tickets', 'summary'] as const,
}

// Requests are not cancelled when their result is no longer needed. They are small and fast, the
// result stays in the cache, and StrictMode would otherwise cancel and repeat them on every page load.

export function useTicketList(criteria: TicketListCriteria) {
  return useQuery({
    queryKey: ticketQueryKeys.list(criteria),
    queryFn: () => listTickets(criteria),
    placeholderData: keepPreviousData,
  })
}

export function useTicketDetails(listedTicket: Ticket) {
  return useQuery({
    queryKey: ticketQueryKeys.details(listedTicket.id),
    queryFn: () => getTicket(listedTicket.id),
    placeholderData: listedTicket,
  })
}

export function useTicketSummary() {
  return useQuery({
    queryKey: ticketQueryKeys.summary,
    queryFn: getTicketSummary,
  })
}

// Returning the invalidation promise keeps a mutation pending until the refreshed data arrives.

export function useCreateTicket() {
  const queryClient = useQueryClient()
  const { showToast } = useToast()

  return useMutation({
    mutationFn: createTicket,
    onSuccess: (ticket) => {
      showToast(`Ticket #${ticket.id} was created.`)
      return queryClient.invalidateQueries({ queryKey: ticketQueryKeys.all })
    },
  })
}

export function useChangeTicketStatus(ticketId: number) {
  const queryClient = useQueryClient()
  const { showToast } = useToast()

  return useMutation({
    mutationFn: (status: TicketStatus) => changeTicketStatus(ticketId, status),
    // Changes to one ticket run one after another, so the last choice always wins.
    scope: { id: `ticket-${ticketId}-status` },
    onSuccess: (ticket) => {
      showToast(`Ticket #${ticket.id} is now ${TICKET_STATUS_LABELS[ticket.status].toLowerCase()}.`)
    },
    onError: (error) => {
      showToast(`The status was not changed. ${error.message}`, 'error')
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ticketQueryKeys.all }),
  })
}

export function useDeleteTicket() {
  const queryClient = useQueryClient()
  const { showToast } = useToast()

  return useMutation({
    mutationFn: deleteTicket,
    onSuccess: (_result, ticketId) => {
      showToast(`Ticket #${ticketId} was deleted.`)
    },
    onError: (error, ticketId) => {
      if (isNotFound(error)) {
        showToast(`Ticket #${ticketId} had already been deleted.`)
      }
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ticketQueryKeys.all }),
  })
}

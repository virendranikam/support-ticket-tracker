import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  changeTicketStatus,
  createTicket,
  deleteTicket,
  getTicketSummary,
  listTickets,
  type TicketListParams,
} from '../../api/ticketsApi.ts'
import type { TicketStatus } from '../../api/types.ts'

// Every ticket query key starts with 'tickets', so one invalidation refreshes both the list and
// the summary after any change.
const ticketKeys = {
  all: ['tickets'] as const,
  list: (params: TicketListParams) => ['tickets', 'list', params] as const,
  summary: ['tickets', 'summary'] as const,
}

export function useTicketList(params: TicketListParams) {
  return useQuery({
    queryKey: ticketKeys.list(params),
    queryFn: ({ signal }) => listTickets(params, signal),
    // Keep showing the current page while the next page or filter loads, instead of flashing empty.
    placeholderData: keepPreviousData,
  })
}

export function useTicketSummary() {
  return useQuery({
    queryKey: ticketKeys.summary,
    queryFn: ({ signal }) => getTicketSummary(signal),
  })
}

// The mutation callbacks return the invalidation promise. That keeps the mutation pending until
// the refreshed data has arrived, so the UI never shows the old value in between.

export function useCreateTicket() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createTicket,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ticketKeys.all }),
  })
}

// Status changes and deletes refresh on failure too: the usual cause is that someone else changed
// or deleted the ticket, and refreshing shows the user the current state.

export function useChangeTicketStatus() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, status }: { id: number; status: TicketStatus }) => changeTicketStatus(id, status),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ticketKeys.all }),
  })
}

export function useDeleteTicket() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteTicket,
    onSettled: () => queryClient.invalidateQueries({ queryKey: ticketKeys.all }),
  })
}

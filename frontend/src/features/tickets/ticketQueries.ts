import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  changeTicketStatus,
  createTicket,
  deleteTicket,
  getTicket,
  getTicketSummary,
  listTickets,
  type TicketListParams,
} from '../../api/ticketsApi.ts'
import type { Ticket, TicketStatus } from '../../api/types.ts'
import { useToast } from '../../hooks/useToast.ts'
import { STATUS_LABELS } from './ticketLabels.ts'

const ticketKeys = {
  all: ['tickets'] as const,
  list: (params: TicketListParams) => ['tickets', 'list', params] as const,
  detail: (id: number) => ['tickets', 'detail', id] as const,
  summary: ['tickets', 'summary'] as const,
}

export function useTicketList(params: TicketListParams) {
  return useQuery({
    queryKey: ticketKeys.list(params),
    queryFn: ({ signal }) => listTickets(params, signal),
    placeholderData: keepPreviousData,
  })
}

export function useTicket(listedTicket: Ticket) {
  return useQuery({
    queryKey: ticketKeys.detail(listedTicket.id),
    queryFn: ({ signal }) => getTicket(listedTicket.id, signal),
    placeholderData: listedTicket,
  })
}

export function useTicketSummary() {
  return useQuery({
    queryKey: ticketKeys.summary,
    queryFn: ({ signal }) => getTicketSummary(signal),
  })
}

// Returning the invalidation promise keeps a mutation pending until the refreshed data arrives.

export function useCreateTicket() {
  const queryClient = useQueryClient()
  const showToast = useToast()

  return useMutation({
    mutationFn: createTicket,
    onSuccess: (ticket) => {
      showToast(`Ticket #${ticket.id} was created.`)
      return queryClient.invalidateQueries({ queryKey: ticketKeys.all })
    },
  })
}

export function useChangeTicketStatus() {
  const queryClient = useQueryClient()
  const showToast = useToast()

  return useMutation({
    mutationFn: ({ id, status }: { id: number; status: TicketStatus }) => changeTicketStatus(id, status),
    onSuccess: (ticket) => {
      showToast(`Ticket #${ticket.id} is now ${STATUS_LABELS[ticket.status].toLowerCase()}.`)
    },
    onError: (error) => {
      showToast(`The status was not changed. ${error.message}`, 'error')
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ticketKeys.all }),
  })
}

export function useDeleteTicket() {
  const queryClient = useQueryClient()
  const showToast = useToast()

  return useMutation({
    mutationFn: deleteTicket,
    onSuccess: (_result, id) => {
      showToast(`Ticket #${id} was deleted.`)
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ticketKeys.all }),
  })
}

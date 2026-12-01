import { getJson, sendJson, sendRequest } from './httpClient.ts'
import type {
  CreateTicketRequest,
  Ticket,
  TicketListResponse,
  TicketStatus,
  TicketSummary,
} from './ticketContracts.ts'

const TICKETS_PATH = '/api/tickets'

export interface TicketListCriteria {
  status: TicketStatus | null
  titleSearchText: string
  page: number
  pageSize: number
}

export function listTickets(criteria: TicketListCriteria): Promise<TicketListResponse> {
  const queryString = new URLSearchParams({
    page: String(criteria.page),
    page_size: String(criteria.pageSize),
  })
  if (criteria.status) {
    queryString.set('status', criteria.status)
  }
  if (criteria.titleSearchText) {
    queryString.set('search', criteria.titleSearchText)
  }

  return getJson<TicketListResponse>(`${TICKETS_PATH}?${queryString.toString()}`)
}

export function getTicket(ticketId: number): Promise<Ticket> {
  return getJson<Ticket>(`${TICKETS_PATH}/${ticketId}`)
}

export function getTicketSummary(): Promise<TicketSummary> {
  return getJson<TicketSummary>(`${TICKETS_PATH}/summary`)
}

export function createTicket(request: CreateTicketRequest): Promise<Ticket> {
  return sendJson<Ticket>('POST', TICKETS_PATH, request)
}

export function changeTicketStatus(ticketId: number, status: TicketStatus): Promise<Ticket> {
  return sendJson<Ticket>('PATCH', `${TICKETS_PATH}/${ticketId}/status`, { status })
}

export async function deleteTicket(ticketId: number): Promise<void> {
  await sendRequest(`${TICKETS_PATH}/${ticketId}`, { method: 'DELETE' })
}

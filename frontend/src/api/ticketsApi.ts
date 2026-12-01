import { getJson, sendJson, sendRequest } from './httpClient.ts'
import type {
  CreateTicketInput,
  PagedResponse,
  Ticket,
  TicketStatus,
  TicketSummary,
} from './types.ts'

const TICKETS_PATH = '/api/tickets'

export interface TicketListParams {
  status: TicketStatus | null
  search: string
  page: number
  pageSize: number
}

export function listTickets(
  params: TicketListParams,
  signal?: AbortSignal,
): Promise<PagedResponse<Ticket>> {
  const query = new URLSearchParams({
    page: String(params.page),
    page_size: String(params.pageSize),
  })
  if (params.status) {
    query.set('status', params.status)
  }
  if (params.search) {
    query.set('search', params.search)
  }

  return getJson<PagedResponse<Ticket>>(`${TICKETS_PATH}?${query.toString()}`, signal)
}

export function getTicket(id: number, signal?: AbortSignal): Promise<Ticket> {
  return getJson<Ticket>(`${TICKETS_PATH}/${id}`, signal)
}

export function getTicketSummary(signal?: AbortSignal): Promise<TicketSummary> {
  return getJson<TicketSummary>(`${TICKETS_PATH}/summary`, signal)
}

export function createTicket(input: CreateTicketInput): Promise<Ticket> {
  return sendJson<Ticket>('POST', TICKETS_PATH, input)
}

export function changeTicketStatus(id: number, status: TicketStatus): Promise<Ticket> {
  return sendJson<Ticket>('PATCH', `${TICKETS_PATH}/${id}/status`, { status })
}

export async function deleteTicket(id: number): Promise<void> {
  await sendRequest(`${TICKETS_PATH}/${id}`, { method: 'DELETE' })
}

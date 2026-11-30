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
  /** `null` lists tickets of every status. */
  status: TicketStatus | null
  /** Text the title must contain. An empty string means no search. */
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

export function getTicketSummary(signal?: AbortSignal): Promise<TicketSummary> {
  return getJson<TicketSummary>(`${TICKETS_PATH}/summary`, signal)
}

export function createTicket(input: CreateTicketInput): Promise<Ticket> {
  return sendJson<Ticket>('POST', TICKETS_PATH, input)
}

/** Changes only the status, so it cannot overwrite other fields that were edited elsewhere. */
export function changeTicketStatus(id: number, status: TicketStatus): Promise<Ticket> {
  return sendJson<Ticket>('PATCH', `${TICKETS_PATH}/${id}/status`, { status })
}

export async function deleteTicket(id: number): Promise<void> {
  await sendRequest(`${TICKETS_PATH}/${id}`, { method: 'DELETE' })
}

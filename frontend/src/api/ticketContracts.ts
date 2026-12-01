export const TICKET_STATUSES = ['open', 'in_progress', 'closed'] as const
export type TicketStatus = (typeof TICKET_STATUSES)[number]

export const TICKET_PRIORITIES = ['low', 'medium', 'high'] as const
export type TicketPriority = (typeof TICKET_PRIORITIES)[number]

export interface Ticket {
  id: number
  title: string
  description: string | null
  status: TicketStatus
  priority: TicketPriority
  created_at: string
  updated_at: string
}

export interface TicketListResponse {
  items: Ticket[]
  page: number
  page_size: number
  total_count: number
  total_pages: number
}

export interface TicketStatusCount {
  status: TicketStatus
  count: number
}

export interface TicketPriorityCount {
  priority: TicketPriority
  count: number
}

export interface TicketSummary {
  total: number
  by_status: TicketStatusCount[]
  by_priority: TicketPriorityCount[]
}

export interface CreateTicketRequest {
  title: string
  description: string | null
  priority: TicketPriority
}

export function isTicketStatus(value: string): value is TicketStatus {
  return TICKET_STATUSES.some((status) => status === value)
}

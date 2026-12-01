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

export interface PagedResponse<T> {
  items: T[]
  page: number
  page_size: number
  total_count: number
  total_pages: number
}

export interface StatusCount {
  status: TicketStatus
  count: number
}

export interface PriorityCount {
  priority: TicketPriority
  count: number
}

export interface TicketSummary {
  total: number
  by_status: StatusCount[]
  by_priority: PriorityCount[]
}

export interface CreateTicketInput {
  title: string
  description: string | null
  priority: TicketPriority
}

export function isTicketStatus(value: string): value is TicketStatus {
  return TICKET_STATUSES.some((status) => status === value)
}

export function isTicketPriority(value: string): value is TicketPriority {
  return TICKET_PRIORITIES.some((priority) => priority === value)
}

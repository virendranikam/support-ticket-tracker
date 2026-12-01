import { vi } from 'vitest'
import type { Ticket, TicketListResponse, TicketSummary } from '../api/ticketContracts.ts'

export interface RecordedRequest {
  method: string
  url: string
  body: unknown
}

type Reply = () => Response

interface FakeTicketApiOptions {
  tickets?: Ticket[]
  totalPages?: number
  /** Replies to successive list requests. The last one repeats. */
  listReplies?: Reply[]
  /** Replies to successive summary requests. The last one repeats. */
  summaryReplies?: Reply[]
  detailsReply?: Reply
  createReply?: Reply
  statusReply?: Reply
  deleteReply?: Reply
}

const TICKET_DETAILS_URL = /^\/api\/tickets\/\d+$/

export function jsonReply(body: unknown, status = 200): Reply {
  return () =>
    new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    })
}

export function unreachableReply(): Reply {
  return () => new Response(null, { status: 502 })
}

export function makeTicket(overrides: Partial<Ticket> = {}): Ticket {
  return {
    id: 1,
    title: 'Printer is offline',
    description: null,
    status: 'open',
    priority: 'medium',
    created_at: '2026-01-15T09:00:00+00:00',
    updated_at: '2026-01-15T09:00:00+00:00',
    ...overrides,
  }
}

export function ticketListOf(tickets: Ticket[], totalPages = 1): TicketListResponse {
  return { items: tickets, page: 1, page_size: 10, total_count: tickets.length, total_pages: totalPages }
}

function summaryOf(tickets: Ticket[]): TicketSummary {
  return {
    total: tickets.length,
    by_status: (['open', 'in_progress', 'closed'] as const).map((status) => ({
      status,
      count: tickets.filter((ticket) => ticket.status === status).length,
    })),
    by_priority: (['low', 'medium', 'high'] as const).map((priority) => ({
      priority,
      count: tickets.filter((ticket) => ticket.priority === priority).length,
    })),
  }
}

function inOrder(replies: Reply[]): Reply {
  let used = 0
  return () => {
    const reply = replies[Math.min(used, replies.length - 1)]
    used += 1
    return reply()
  }
}

export function stubTicketApi(options: FakeTicketApiOptions = {}) {
  const tickets = options.tickets ?? []
  const listReply = inOrder(options.listReplies ?? [jsonReply(ticketListOf(tickets, options.totalPages))])
  const summaryReply = inOrder(options.summaryReplies ?? [jsonReply(summaryOf(tickets))])
  const requests: RecordedRequest[] = []

  function replyTo({ method, url, body }: RecordedRequest): Response {
    const ticket = tickets.find(({ id }) => url.split('/').includes(String(id))) ?? makeTicket()

    switch (method) {
      case 'POST':
        return (options.createReply ?? jsonReply(makeTicket({ id: 99 }), 201))()
      case 'PATCH':
        return (options.statusReply ?? jsonReply({ ...ticket, ...(body as object) }))()
      case 'DELETE':
        return (options.deleteReply ?? (() => new Response(null, { status: 204 })))()
      default:
        if (url.startsWith('/api/tickets/summary')) {
          return summaryReply()
        }
        return TICKET_DETAILS_URL.test(url) ? (options.detailsReply ?? jsonReply(ticket))() : listReply()
    }
  }

  vi.stubGlobal(
    'fetch',
    vi.fn<typeof fetch>((input, init) => {
      const request = {
        method: init?.method ?? 'GET',
        url: typeof input === 'string' ? input : input.toString(),
        body: typeof init?.body === 'string' ? (JSON.parse(init.body) as unknown) : undefined,
      }
      requests.push(request)
      return Promise.resolve(replyTo(request))
    }),
  )

  return {
    requests,
    countGetRequests: (url: string) =>
      requests.filter((request) => request.method === 'GET' && request.url === url).length,
    writeRequests: () =>
      requests
        .filter((request) => request.method !== 'GET')
        .map((request) => `${request.method} ${request.url}`),
  }
}

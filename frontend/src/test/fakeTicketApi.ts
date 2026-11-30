import { vi } from 'vitest'
import type { PagedResponse, Ticket, TicketSummary } from '../api/types.ts'

export interface RecordedRequest {
  method: string
  /** Path and query string, for example `/api/tickets?page=1&page_size=10`. */
  url: string
  body: unknown
}

type Reply = () => Response

interface FakeTicketApiOptions {
  tickets?: Ticket[]
  /** Replies for successive list requests. The last one repeats. Defaults to returning `tickets`. */
  listReplies?: Reply[]
  /** Reply for creating a ticket. Defaults to returning ticket 99. */
  createReply?: Reply
  /** How many pages the default list reply reports. Defaults to 1. */
  totalPages?: number
}

export function jsonReply(body: unknown, status = 200): Reply {
  return () =>
    new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    })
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

function pageOf(tickets: Ticket[], totalPages: number): PagedResponse<Ticket> {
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

/**
 * Replaces `fetch` with a small stand-in for the ticket API and records every request, so a test
 * can assert exactly what the UI sent.
 */
export function stubTicketApi(options: FakeTicketApiOptions = {}) {
  const tickets = options.tickets ?? []
  const listReplies = options.listReplies ?? [jsonReply(pageOf(tickets, options.totalPages ?? 1))]
  const createReply = options.createReply ?? jsonReply(makeTicket({ id: 99 }), 201)
  const requests: RecordedRequest[] = []
  let listRequestCount = 0

  const fetchMock = vi.fn<typeof fetch>((input, init) => {
    const method = init?.method ?? 'GET'
    const url = typeof input === 'string' ? input : input.toString()
    const body: unknown = typeof init?.body === 'string' ? JSON.parse(init.body) : undefined
    requests.push({ method, url, body })

    if (method === 'GET' && url.startsWith('/api/tickets/summary')) {
      return Promise.resolve(jsonReply(summaryOf(tickets))())
    }
    if (method === 'GET') {
      const reply = listReplies[Math.min(listRequestCount, listReplies.length - 1)]
      listRequestCount += 1
      return Promise.resolve(reply())
    }
    if (method === 'POST') {
      return Promise.resolve(createReply())
    }
    if (method === 'PATCH') {
      return Promise.resolve(jsonReply(makeTicket())())
    }
    return Promise.resolve(new Response(null, { status: 204 }))
  })

  vi.stubGlobal('fetch', fetchMock)

  return {
    requests,
    /** How many times exactly this URL was requested with GET. */
    getCount: (url: string) =>
      requests.filter((request) => request.method === 'GET' && request.url === url).length,
    /** The requests that changed data, as "METHOD url" strings. */
    writes: () =>
      requests
        .filter((request) => request.method !== 'GET')
        .map((request) => `${request.method} ${request.url}`),
  }
}

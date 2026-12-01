import { vi } from 'vitest'
import type { Ticket, TicketListResponse, TicketSummary } from '../api/ticketContracts.ts'

export interface RecordedRequest {
  method: string
  url: string
  body: unknown
}

type Reply = (request: RecordedRequest) => Response | Promise<Response>

interface FakeTicketApiOptions {
  tickets?: Ticket[]
  totalPages?: number
  /** Replies to successive list requests. The last one repeats. */
  listReplies?: Reply[]
  /** Replies to successive summary requests. The last one repeats. */
  summaryReplies?: Reply[]
  detailsReply?: Reply
  createReply?: Reply
  changeStatusReply?: Reply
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

export function serviceUnavailableReply(): Reply {
  return () => new Response(null, { status: 502 })
}

export function networkFailureReply(): Reply {
  return () => {
    throw new TypeError('Failed to fetch')
  }
}

/** A reply that stays pending until it is sent. */
export function delayedReply(reply: Reply) {
  let send = () => undefined as void
  const isSent = new Promise<void>((resolve) => {
    send = resolve
  })
  const pendingReply: Reply = async (request) => {
    await isSent
    return reply(request)
  }
  return { reply: pendingReply, send }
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
  return (request) => {
    const reply = replies[Math.min(used, replies.length - 1)]
    used += 1
    return reply(request)
  }
}

export function installFakeTicketApi(options: FakeTicketApiOptions = {}) {
  const tickets = options.tickets ?? []
  const listReply = inOrder(options.listReplies ?? [jsonReply(ticketListOf(tickets, options.totalPages))])
  const summaryReply = inOrder(options.summaryReplies ?? [jsonReply(summaryOf(tickets))])
  const requests: RecordedRequest[] = []
  const signals = new Map<RecordedRequest, AbortSignal | null | undefined>()

  function replyTo(request: RecordedRequest) {
    const { method, url, body } = request
    const ticket = tickets.find(({ id }) => url.split('/').includes(String(id))) ?? makeTicket()

    switch (method) {
      case 'POST':
        return (options.createReply ?? jsonReply(makeTicket({ id: 99 }), 201))(request)
      case 'PATCH':
        return (options.changeStatusReply ?? jsonReply({ ...ticket, ...(body as object) }))(request)
      case 'DELETE':
        return (options.deleteReply ?? (() => new Response(null, { status: 204 })))(request)
      default:
        if (url.startsWith('/api/tickets/summary')) {
          return summaryReply(request)
        }
        return TICKET_DETAILS_URL.test(url) ? (options.detailsReply ?? jsonReply(ticket))(request) : listReply(request)
    }
  }

  vi.stubGlobal(
    'fetch',
    vi.fn<typeof fetch>(async (input, init) => {
      const request = {
        method: init?.method ?? 'GET',
        url: typeof input === 'string' ? input : input.toString(),
        body: typeof init?.body === 'string' ? (JSON.parse(init.body) as unknown) : undefined,
      }
      requests.push(request)
      signals.set(request, init?.signal)
      return replyTo(request)
    }),
  )

  return {
    requests,
    countGetRequests: (url: string) =>
      requests.filter((request) => request.method === 'GET' && request.url === url).length,
    cancelledRequests: () =>
      requests.filter((request) => signals.get(request)?.aborted).map((request) => `${request.method} ${request.url}`),
    writeRequests: () =>
      requests
        .filter((request) => request.method !== 'GET')
        .map((request) => `${request.method} ${request.url}`),
  }
}

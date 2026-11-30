import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { jsonReply, makeTicket, stubTicketApi } from '../../test/fakeTicketApi.ts'
import { TicketsPage } from './TicketsPage.tsx'

function renderPage() {
  // Retries are off so a failing request shows its error state immediately.
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={queryClient}>
      <TicketsPage />
    </QueryClientProvider>,
  )
  return userEvent.setup()
}

function ticketsRegion() {
  return within(screen.getByRole('region', { name: 'Tickets' }))
}

describe('TicketsPage', () => {
  it('shows a loading state, then the tickets and the summary from the API', async () => {
    stubTicketApi({
      tickets: [
        makeTicket({ id: 1, title: 'Printer is offline', status: 'open', priority: 'high' }),
        makeTicket({ id: 2, title: 'VPN keeps dropping', status: 'closed', priority: 'low' }),
      ],
    })

    renderPage()

    expect(screen.getByText('Loading tickets…')).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: /Printer is offline/ })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /VPN keeps dropping/ })).toBeInTheDocument()
    expect(screen.queryByText('Loading tickets…')).not.toBeInTheDocument()

    const summary = within(screen.getByRole('region', { name: 'Summary' }))
    expect(await summary.findByText('2 tickets in total')).toBeInTheDocument()
    expect(summary.getByText('In progress').closest('li')).toHaveTextContent('In progress0')
    expect(summary.getByText('High').closest('li')).toHaveTextContent('High1')
  })

  it('shows an error with a retry button when the tickets cannot be loaded', async () => {
    const problem = { title: 'An error occurred while processing your request.', status: 500 }
    stubTicketApi({
      tickets: [makeTicket({ title: 'Printer is offline' })],
      listReplies: [
        jsonReply(problem, 500),
        jsonReply({
          items: [makeTicket({ title: 'Printer is offline' })],
          page: 1,
          page_size: 10,
          total_count: 1,
          total_pages: 1,
        }),
      ],
    })
    const user = renderPage()

    const alert = await ticketsRegion().findByRole('alert')
    expect(alert).toHaveTextContent('The tickets could not be loaded.')

    await user.click(within(alert).getByRole('button', { name: 'Try again' }))

    expect(await screen.findByRole('heading', { name: /Printer is offline/ })).toBeInTheDocument()
    expect(ticketsRegion().queryByRole('alert')).not.toBeInTheDocument()
  })

  it('tells the user when there are no tickets yet', async () => {
    stubTicketApi({ tickets: [] })

    renderPage()

    expect(await screen.findByText(/There are no tickets yet/)).toBeInTheDocument()
  })

  it('sends the status filter and the search term to the API', async () => {
    const api = stubTicketApi({ tickets: [makeTicket()] })
    const user = renderPage()
    await screen.findByRole('heading', { name: /Printer is offline/ })

    await user.selectOptions(screen.getByLabelText('Status'), 'Closed')
    await user.type(screen.getByLabelText('Search by title'), 'printer')

    await waitFor(() => {
      expect(api.requests.map((request) => request.url)).toContain(
        '/api/tickets?page=1&page_size=10&status=closed&search=printer',
      )
    })
    // The search waits for a pause in typing instead of calling the API for every keystroke.
    expect(api.requests.some((request) => request.url.endsWith('search=p'))).toBe(false)
  })

  it('validates the new ticket form before calling the API', async () => {
    const api = stubTicketApi()
    const user = renderPage()
    await user.click(screen.getByRole('button', { name: 'New ticket' }))
    const titleInput = screen.getByLabelText(/^Title/)

    await user.click(screen.getByRole('button', { name: 'Create ticket' }))

    expect(screen.getByText('Title is required.')).toBeInTheDocument()
    expect(titleInput).toBeInvalid()
    expect(titleInput).toHaveFocus()

    await user.type(titleInput, 'a'.repeat(121))

    expect(screen.getByText('Title must be at most 120 characters.')).toBeInTheDocument()
    expect(api.writes()).toEqual([])
  })

  it('creates a ticket with trimmed values and confirms it to the user', async () => {
    const api = stubTicketApi({ createReply: jsonReply(makeTicket({ id: 42 }), 201) })
    const user = renderPage()
    await user.click(screen.getByRole('button', { name: 'New ticket' }))

    await user.type(screen.getByLabelText(/^Title/), '  Badge reader is broken  ')
    await user.selectOptions(screen.getByLabelText('Priority'), 'High')
    await user.click(screen.getByRole('button', { name: 'Create ticket' }))

    expect(await screen.findByText('Ticket #42 was created.')).toBeInTheDocument()
    expect(api.requests.find((request) => request.method === 'POST')).toEqual({
      method: 'POST',
      url: '/api/tickets',
      body: { title: 'Badge reader is broken', description: null, priority: 'high' },
    })
    expect(screen.queryByRole('form', { name: 'New ticket' })).not.toBeInTheDocument()
  })

  it('keeps the form open and shows the reason when the API rejects a new ticket', async () => {
    const problem = { title: 'Validation failed', status: 400, errors: { title: ['Title is required.'] } }
    stubTicketApi({ createReply: jsonReply(problem, 400) })
    const user = renderPage()
    await user.click(screen.getByRole('button', { name: 'New ticket' }))

    await user.type(screen.getByLabelText(/^Title/), 'Valid on the client')
    await user.click(screen.getByRole('button', { name: 'Create ticket' }))

    const form = within(screen.getByRole('form', { name: 'New ticket' }))
    expect(await form.findByRole('alert')).toHaveTextContent('Title is required.')
  })

  it('starts again from page 1 when the filter or the search changes', async () => {
    const api = stubTicketApi({ tickets: [makeTicket()], totalPages: 2 })
    const user = renderPage()
    await screen.findByRole('heading', { name: /Printer is offline/ })

    await user.click(screen.getByRole('button', { name: 'Next' }))
    await waitFor(() => {
      expect(api.getCount('/api/tickets?page=2&page_size=10')).toBe(1)
    })

    await user.type(screen.getByLabelText('Search by title'), 'printer')
    await waitFor(() => {
      expect(api.getCount('/api/tickets?page=1&page_size=10&search=printer')).toBe(1)
    })

    await user.selectOptions(screen.getByLabelText('Status'), 'Closed')
    await waitFor(() => {
      expect(api.getCount('/api/tickets?page=1&page_size=10&status=closed&search=printer')).toBe(1)
    })

    const urls = api.requests.map((request) => request.url)
    // Page 2 belonged to the unfiltered list, so it is never combined with a new filter...
    expect(urls.filter((url) => url.includes('page=2'))).toEqual(['/api/tickets?page=2&page_size=10'])
    // ...and the unfiltered first page is not fetched again while the user is still typing.
    expect(api.getCount('/api/tickets?page=1&page_size=10')).toBe(1)
  })

  it("changes a ticket's status by sending only the new status", async () => {
    const ticket = makeTicket({ id: 7, title: 'VPN keeps dropping', description: 'Since Friday', priority: 'high' })
    const api = stubTicketApi({ tickets: [ticket] })
    const user = renderPage()

    await user.selectOptions(await screen.findByLabelText('Status of ticket 7'), 'In progress')

    await waitFor(() => {
      expect(api.requests.find((request) => request.method === 'PATCH')).toEqual({
        method: 'PATCH',
        url: '/api/tickets/7/status',
        body: { status: 'in_progress' },
      })
    })
  })

  it('shortens a long description and lets the user read all of it', async () => {
    const description = `${'Step one. '.repeat(30)}The last sentence.`
    stubTicketApi({ tickets: [makeTicket({ description })] })
    const user = renderPage()
    const showMore = await screen.findByRole('button', { name: 'Show more' })

    expect(screen.queryByText(/The last sentence\./)).not.toBeInTheDocument()

    await user.click(showMore)

    expect(screen.getByText(/The last sentence\./)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Show less' })).toHaveAttribute('aria-expanded', 'true')
  })

  it('deletes a ticket only after the user confirms', async () => {
    const api = stubTicketApi({ tickets: [makeTicket({ id: 7, title: 'VPN keeps dropping' })] })
    const confirm = vi.fn(() => false)
    vi.stubGlobal('confirm', confirm)
    const user = renderPage()
    const deleteButton = await screen.findByRole('button', { name: /Delete ticket 7/ })

    await user.click(deleteButton)

    expect(confirm).toHaveBeenCalledWith('Delete "VPN keeps dropping"? This cannot be undone.')
    expect(api.writes()).toEqual([])

    confirm.mockReturnValue(true)
    await user.click(deleteButton)

    await waitFor(() => {
      expect(api.writes()).toEqual(['DELETE /api/tickets/7'])
    })
  })
})

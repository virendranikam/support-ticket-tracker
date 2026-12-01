import { QueryClientProvider } from '@tanstack/react-query'
import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { createQueryClient } from '../../api/queryClient.ts'
import { ToastProvider } from '../../components/ToastProvider.tsx'
import { jsonReply, makeTicket, ticketListOf, stubTicketApi, unreachableReply } from '../../test/fakeTicketApi.ts'
import { TicketsPage } from './TicketsPage.tsx'

function renderPage() {
  const queryClient = createQueryClient(0)
  render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <TicketsPage />
      </ToastProvider>
    </QueryClientProvider>,
  )
  return { user: userEvent.setup(), queryClient }
}

function findTicket(title: RegExp) {
  return screen.findByRole('heading', { name: title })
}

async function openNewTicketForm() {
  const page = renderPage()
  await page.user.click(screen.getByRole('button', { name: 'New ticket' }))
  return page
}

describe('the ticket list', () => {
  it('shows a loading state, then the tickets and the summary from the API', async () => {
    stubTicketApi({
      tickets: [
        makeTicket({ id: 1, title: 'Printer is offline', status: 'open', priority: 'high' }),
        makeTicket({ id: 2, title: 'VPN keeps dropping', status: 'closed', priority: 'low' }),
      ],
    })

    renderPage()

    expect(screen.getByText('Loading tickets…')).toBeInTheDocument()
    expect(await findTicket(/Printer is offline/)).toBeInTheDocument()
    expect(await findTicket(/VPN keeps dropping/)).toBeInTheDocument()
    expect(screen.queryByText('Loading tickets…')).not.toBeInTheDocument()

    const summary = within(screen.getByRole('region', { name: 'Summary' }))
    expect(await summary.findByText('2 in total')).toBeInTheDocument()
    expect(summary.getByText('ticket needs attention')).toBeInTheDocument()
    expect(summary.getByText('In progress').closest('li')).toHaveTextContent('In progress0 0%')
    expect(summary.getByText('High').closest('li')).toHaveTextContent('High1')
  })

  it('shows an error with a retry button when the API fails', async () => {
    stubTicketApi({
      listReplies: [jsonReply({ title: 'An error occurred.', status: 500 }, 500), jsonReply(ticketListOf([makeTicket()]))],
    })
    const { user } = renderPage()

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('The tickets could not be loaded. An error occurred.')

    await user.click(within(alert).getByRole('button', { name: 'Try again' }))

    expect(await findTicket(/Printer is offline/)).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('shows one message when the API is unreachable and recovers without a click', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    stubTicketApi({
      tickets: [makeTicket()],
      listReplies: [unreachableReply(), jsonReply(ticketListOf([makeTicket()]))],
      summaryReplies: [unreachableReply(), jsonReply({ total: 1, by_status: [], by_priority: [] })],
    })
    renderPage()

    expect(await screen.findByRole('alert')).toHaveTextContent("Can't reach the ticket service")

    await act(() => vi.advanceTimersByTimeAsync(5000))

    expect(await findTicket(/Printer is offline/)).toBeInTheDocument()
    expect(await screen.findByText('1 in total')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('keeps showing the loaded tickets when a refresh fails', async () => {
    stubTicketApi({
      tickets: [makeTicket()],
      listReplies: [jsonReply(ticketListOf([makeTicket()])), unreachableReply()],
    })
    const { queryClient } = renderPage()
    await findTicket(/Printer is offline/)

    await act(() => queryClient.invalidateQueries())

    expect(await screen.findByRole('alert')).toHaveTextContent('These tickets may be out of date.')
    expect(await findTicket(/Printer is offline/)).toBeInTheDocument()
  })

  it('offers to create the first ticket when there are none', async () => {
    stubTicketApi()
    const { user } = renderPage()

    await user.click(await screen.findByRole('button', { name: 'Create the first ticket' }))

    expect(screen.getByRole('dialog', { name: 'New ticket' })).toBeInTheDocument()
  })
})

describe('filtering', () => {
  it('sends the status filter and the search term to the API', async () => {
    const api = stubTicketApi({ tickets: [makeTicket()] })
    const { user } = renderPage()
    await findTicket(/Printer is offline/)

    await user.click(screen.getByRole('radio', { name: 'Closed' }))
    await user.type(screen.getByLabelText('Search by title'), 'printer')

    await waitFor(() => {
      expect(api.requests.map((request) => request.url)).toContain(
        '/api/tickets?page=1&page_size=10&status=closed&search=printer',
      )
    })
    expect(api.requests.some((request) => request.url.endsWith('search=p'))).toBe(false)
  })

  it('starts again from page 1 when the filter or the search changes', async () => {
    const api = stubTicketApi({ tickets: [makeTicket()], totalPages: 2 })
    const { user } = renderPage()
    await findTicket(/Printer is offline/)

    await user.click(screen.getByRole('button', { name: 'Next' }))
    await waitFor(() => {
      expect(api.countGetRequests('/api/tickets?page=2&page_size=10')).toBe(1)
    })

    await user.type(screen.getByLabelText('Search by title'), 'printer')
    await waitFor(() => {
      expect(api.countGetRequests('/api/tickets?page=1&page_size=10&search=printer')).toBe(1)
    })

    await user.click(screen.getByRole('radio', { name: 'Closed' }))
    await waitFor(() => {
      expect(api.countGetRequests('/api/tickets?page=1&page_size=10&status=closed&search=printer')).toBe(1)
    })

    const urls = api.requests.map((request) => request.url)
    expect(urls.filter((url) => url.includes('page=2'))).toEqual(['/api/tickets?page=2&page_size=10'])
    expect(api.countGetRequests('/api/tickets?page=1&page_size=10')).toBe(1)
  })

  it('lets the user clear filters that match nothing', async () => {
    stubTicketApi({ listReplies: [jsonReply(ticketListOf([makeTicket()])), jsonReply(ticketListOf([]))] })
    const { user } = renderPage()
    await findTicket(/Printer is offline/)

    await user.click(screen.getByRole('radio', { name: 'Closed' }))
    expect(await screen.findByText('No matching tickets')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Clear filters' }))

    expect(screen.getByRole('radio', { name: 'All' })).toBeChecked()
    expect(screen.queryByText('No matching tickets')).not.toBeInTheDocument()
  })
})

describe('creating a ticket', () => {
  it('validates the form before calling the API', async () => {
    const api = stubTicketApi()
    const { user } = await openNewTicketForm()
    const titleInput = screen.getByLabelText('Title')
    expect(titleInput).toHaveFocus()

    await user.click(screen.getByRole('button', { name: 'Create ticket' }))

    expect(screen.getByText('Title is required.')).toBeInTheDocument()
    expect(titleInput).toBeInvalid()
    expect(titleInput).toHaveFocus()

    await user.type(titleInput, 'a'.repeat(121))

    expect(screen.getByText('Title must be at most 120 characters.')).toBeInTheDocument()
    expect(api.writeRequests()).toEqual([])
  })

  it('sends trimmed values and confirms the new ticket', async () => {
    const api = stubTicketApi({ createReply: jsonReply(makeTicket({ id: 42 }), 201) })
    const { user } = await openNewTicketForm()

    await user.type(screen.getByLabelText('Title'), '  Badge reader is broken  ')
    await user.click(screen.getByRole('radio', { name: 'High' }))
    await user.click(screen.getByRole('button', { name: 'Create ticket' }))

    expect(await screen.findByText('Ticket #42 was created.')).toBeInTheDocument()
    expect(api.requests.find((request) => request.method === 'POST')).toEqual({
      method: 'POST',
      url: '/api/tickets',
      body: { title: 'Badge reader is broken', description: null, priority: 'high' },
    })
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
  })

  it('keeps the form open and shows the reason when the API rejects the ticket', async () => {
    const problem = { title: 'Validation failed', status: 400, errors: { title: ['Title is required.'] } }
    stubTicketApi({ createReply: jsonReply(problem, 400) })
    const { user } = await openNewTicketForm()

    await user.type(screen.getByLabelText('Title'), 'Valid on the client')
    await user.click(screen.getByRole('button', { name: 'Create ticket' }))

    const dialog = within(screen.getByRole('dialog', { name: 'New ticket' }))
    expect(await dialog.findByRole('alert')).toHaveTextContent('Title is required.')
  })
})

describe('changing a status', () => {
  it('sends only the new status and confirms it', async () => {
    const api = stubTicketApi({ tickets: [makeTicket({ id: 7, description: 'Since Friday', priority: 'high' })] })
    const { user } = renderPage()

    await user.selectOptions(await screen.findByLabelText('Status of ticket 7'), 'In progress')

    expect(await screen.findByText('Ticket #7 is now in progress.')).toBeInTheDocument()
    expect(api.requests.find((request) => request.method === 'PATCH')).toEqual({
      method: 'PATCH',
      url: '/api/tickets/7/status',
      body: { status: 'in_progress' },
    })
  })

  it('explains a failure and goes back to the real status', async () => {
    const problem = { title: 'Ticket not found', detail: 'No ticket with id 7 exists.', status: 404 }
    stubTicketApi({ tickets: [makeTicket({ id: 7 })], statusReply: jsonReply(problem, 404) })
    const { user } = renderPage()
    const select = await screen.findByLabelText('Status of ticket 7')

    await user.selectOptions(select, 'Closed')

    expect(await screen.findByText('The status was not changed. No ticket with id 7 exists.')).toBeInTheDocument()
    await waitFor(() => {
      expect(select).toHaveValue('open')
    })
  })
})

describe('ticket details', () => {
  it('shows the full description of the ticket', async () => {
    const description = 'First line.\nSecond line.'
    const api = stubTicketApi({ tickets: [makeTicket({ id: 7, title: 'VPN keeps dropping', description })] })
    const { user } = renderPage()

    await user.click(await screen.findByRole('button', { name: 'VPN keeps dropping' }))

    const dialog = within(screen.getByRole('dialog', { name: 'Ticket #7' }))
    expect(dialog.getByText(/First line\.\s+Second line\./)).toBeInTheDocument()
    expect(dialog.getByLabelText('Status of ticket 7')).toHaveValue('open')
    expect(api.countGetRequests('/api/tickets/7')).toBe(1)

    await user.click(dialog.getByRole('button', { name: 'Done' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('says so when the ticket no longer exists', async () => {
    const problem = { title: 'Ticket not found', detail: 'No ticket with id 7 exists.', status: 404 }
    stubTicketApi({ tickets: [makeTicket({ id: 7 })], detailsReply: jsonReply(problem, 404) })
    const { user } = renderPage()

    await user.click(await screen.findByRole('button', { name: 'Printer is offline' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('No ticket with id 7 exists.')
  })
})

describe('deleting a ticket', () => {
  it('deletes only after the user confirms', async () => {
    const api = stubTicketApi({ tickets: [makeTicket({ id: 7, title: 'VPN keeps dropping' })] })
    const { user } = renderPage()
    const deleteButton = await screen.findByRole('button', { name: 'Delete ticket 7: VPN keeps dropping' })

    await user.click(deleteButton)
    const dialog = screen.getByRole('dialog', { name: 'Delete this ticket?' })
    expect(dialog).toHaveTextContent('VPN keeps dropping')
    await user.click(within(dialog).getByRole('button', { name: 'Keep ticket' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(api.writeRequests()).toEqual([])

    await user.click(deleteButton)
    await user.click(screen.getByRole('button', { name: 'Delete ticket' }))

    expect(await screen.findByText('Ticket #7 was deleted.')).toBeInTheDocument()
    expect(api.writeRequests()).toEqual(['DELETE /api/tickets/7'])
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Tickets' })).toHaveFocus()
    })
  })

  it('closes the dialog and says so when someone else already deleted the ticket', async () => {
    const problem = { title: 'Ticket not found', detail: 'No ticket with id 7 exists.', status: 404 }
    stubTicketApi({ tickets: [makeTicket({ id: 7 })], deleteReply: jsonReply(problem, 404) })
    const { user } = renderPage()

    await user.click(await screen.findByRole('button', { name: /Delete ticket 7/ }))
    await user.click(screen.getByRole('button', { name: 'Delete ticket' }))

    expect(await screen.findByText('Ticket #7 had already been deleted.')).toBeInTheDocument()
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
  })

  it('keeps the dialog open and shows the reason when deleting fails', async () => {
    stubTicketApi({ tickets: [makeTicket({ id: 7 })], deleteReply: unreachableReply() })
    const { user } = renderPage()

    await user.click(await screen.findByRole('button', { name: /Delete ticket 7/ }))
    await user.click(screen.getByRole('button', { name: 'Delete ticket' }))

    const dialog = within(screen.getByRole('dialog', { name: 'Delete this ticket?' }))
    expect(await dialog.findByRole('alert')).toHaveTextContent('The ticket service is not responding.')
  })
})

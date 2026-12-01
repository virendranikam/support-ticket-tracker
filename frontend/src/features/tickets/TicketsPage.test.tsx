import { onlineManager, QueryClientProvider } from '@tanstack/react-query'
import {
  act,
  createEvent,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
  type RenderOptions,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { StrictMode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createQueryClient } from '../../api/queryClient.ts'
import { ToastProvider } from '../../components/ToastProvider.tsx'
import {
  delayedReply,
  installFakeTicketApi,
  jsonReply,
  makeTicket,
  networkFailureReply,
  serviceUnavailableReply,
  ticketListOf,
} from '../../test/fakeTicketApi.ts'
import { TicketsPage } from './TicketsPage.tsx'

function renderPage(options: Pick<RenderOptions, 'wrapper'> = {}) {
  const queryClient = createQueryClient(0)
  render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <TicketsPage />
      </ToastProvider>
    </QueryClientProvider>,
    options,
  )
  return { user: userEvent.setup(), queryClient }
}

const TICKET_NOT_FOUND = { title: 'Ticket not found', detail: 'No ticket with id 7 exists.', status: 404 }

afterEach(() => {
  onlineManager.setOnline(true)
})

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
    installFakeTicketApi({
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
    expect(summary.getByText('active ticket')).toBeInTheDocument()
    expect(summary.getByText('In progress').closest('li')).toHaveTextContent('In progress0 0%')
    expect(summary.getByText('High').closest('li')).toHaveTextContent('High1')
  })

  it('requests the tickets and the summary only once when React mounts the page twice', async () => {
    const api = installFakeTicketApi({ tickets: [makeTicket()] })

    renderPage({ wrapper: StrictMode })

    expect(await findTicket(/Printer is offline/)).toBeInTheDocument()
    expect(await screen.findByText('1 in total')).toBeInTheDocument()
    expect(api.countGetRequests('/api/tickets?page=1&page_size=10')).toBe(1)
    expect(api.countGetRequests('/api/tickets/summary')).toBe(1)
  })

  it('lets a request finish when the filter changes before it is answered', async () => {
    const firstReply = delayedReply(jsonReply(ticketListOf([makeTicket({ title: 'Answered too late' })])))
    const api = installFakeTicketApi({
      listReplies: [firstReply.reply, jsonReply(ticketListOf([makeTicket({ title: 'VPN keeps dropping' })]))],
    })
    const { user } = renderPage()

    await user.click(screen.getByRole('radio', { name: 'Closed' }))
    expect(await findTicket(/VPN keeps dropping/)).toBeInTheDocument()

    expect(api.cancelledRequests()).toEqual([])

    await act(async () => {
      firstReply.send()
      await Promise.resolve()
    })
    expect(screen.getByRole('heading', { name: /VPN keeps dropping/ })).toBeInTheDocument()
    expect(screen.queryByText('Answered too late')).not.toBeInTheDocument()
  })

  it('shows an error with a retry button when the API fails', async () => {
    installFakeTicketApi({
      listReplies: [jsonReply({ title: 'An error occurred.', status: 500 }, 500), jsonReply(ticketListOf([makeTicket()]))],
    })
    const { user } = renderPage()

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('The tickets could not be loaded. An error occurred.')

    await user.click(within(alert).getByRole('button', { name: 'Try again' }))

    expect(await findTicket(/Printer is offline/)).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('shows one message when the service is unavailable and recovers without a click', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    installFakeTicketApi({
      tickets: [makeTicket()],
      listReplies: [serviceUnavailableReply(), jsonReply(ticketListOf([makeTicket()]))],
      summaryReplies: [serviceUnavailableReply(), jsonReply({ total: 1, by_status: [], by_priority: [] })],
    })
    renderPage()

    const message = await screen.findByRole('alert')
    expect(message).toHaveTextContent('The ticket service is unavailable')
    expect(message).toHaveTextContent('The ticket service is not responding.')

    await act(() => vi.advanceTimersByTimeAsync(5000))

    expect(await findTicket(/Printer is offline/)).toBeInTheDocument()
    expect(await screen.findByText('1 in total')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('keeps the message in place while it tries to reconnect', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const secondReply = delayedReply(serviceUnavailableReply())
    const api = installFakeTicketApi({
      listReplies: [serviceUnavailableReply(), secondReply.reply],
      summaryReplies: [serviceUnavailableReply()],
    })
    renderPage()
    const message = await screen.findByRole('alert')

    await act(() => vi.advanceTimersByTimeAsync(5000))
    expect(api.countGetRequests('/api/tickets?page=1&page_size=10')).toBe(2)
    expect(message).toBeInTheDocument()
    expect(screen.queryByText('Loading tickets…')).not.toBeInTheDocument()

    secondReply.send()
    await act(() => vi.advanceTimersByTimeAsync(100))
    expect(message).toBeInTheDocument()
  })

  it('does not bring back the tickets of another filter while it tries to reconnect', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const retryReply = delayedReply(serviceUnavailableReply())
    const api = installFakeTicketApi({
      tickets: [makeTicket()],
      listReplies: [jsonReply(ticketListOf([makeTicket()])), serviceUnavailableReply(), retryReply.reply],
    })
    const { user } = renderPage()
    await findTicket(/Printer is offline/)

    await user.click(screen.getByRole('radio', { name: 'Closed' }))
    const message = await screen.findByRole('alert')
    await act(() => vi.advanceTimersByTimeAsync(5000))

    expect(api.countGetRequests('/api/tickets?page=1&page_size=10&status=closed')).toBe(2)
    expect(message).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: /Printer is offline/ })).not.toBeInTheDocument()
    retryReply.send()
  })

  it('explains that the service cannot be reached while offline', async () => {
    onlineManager.setOnline(false)
    installFakeTicketApi({ listReplies: [networkFailureReply()], summaryReplies: [networkFailureReply()] })
    renderPage()

    expect(await screen.findByRole('alert')).toHaveTextContent('The ticket service could not be reached.')
  })

  it('keeps showing the loaded tickets when a refresh fails', async () => {
    installFakeTicketApi({
      tickets: [makeTicket()],
      listReplies: [jsonReply(ticketListOf([makeTicket()])), serviceUnavailableReply()],
    })
    const { queryClient } = renderPage()
    await findTicket(/Printer is offline/)

    await act(() => queryClient.invalidateQueries())

    expect(await screen.findByRole('alert')).toHaveTextContent('These tickets may be out of date.')
    expect(await findTicket(/Printer is offline/)).toBeInTheDocument()
  })

  it('goes back to the last page when the current page no longer exists', async () => {
    const lastTicket = makeTicket({ id: 7 })
    const api = installFakeTicketApi({
      tickets: [lastTicket],
      listReplies: [
        jsonReply(ticketListOf([makeTicket()], 2)),
        jsonReply(ticketListOf([lastTicket], 2)),
        jsonReply({ ...ticketListOf([], 1), total_count: 10 }),
        jsonReply(ticketListOf([makeTicket()], 1)),
      ],
    })
    const { user } = renderPage()
    await user.click(await screen.findByRole('button', { name: 'Next' }))

    await user.click(await screen.findByRole('button', { name: /Delete ticket 7/ }))
    await user.click(screen.getByRole('button', { name: 'Delete ticket' }))

    await waitFor(() => {
      expect(api.countGetRequests('/api/tickets?page=1&page_size=10')).toBe(2)
    })
    expect(await findTicket(/Printer is offline/)).toBeInTheDocument()
    expect(screen.queryByText('No tickets yet')).not.toBeInTheDocument()
  })

  it('offers to create the first ticket when there are none', async () => {
    installFakeTicketApi()
    const { user } = renderPage()

    await user.click(await screen.findByRole('button', { name: 'Create the first ticket' }))

    expect(screen.getByRole('dialog', { name: 'New ticket' })).toBeInTheDocument()
  })
})

describe('the summary', () => {
  it('shows its own error with a retry button', async () => {
    installFakeTicketApi({
      tickets: [makeTicket()],
      summaryReplies: [
        jsonReply({ title: 'An error occurred.', status: 500 }, 500),
        jsonReply({ total: 1, by_status: [], by_priority: [] }),
      ],
    })
    const { user } = renderPage()

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('The summary could not be loaded. An error occurred.')

    await user.click(within(alert).getByRole('button', { name: 'Try again' }))

    expect(await screen.findByText('1 in total')).toBeInTheDocument()
  })
})

describe('filtering', () => {
  it('sends the status filter and the search term to the API', async () => {
    const api = installFakeTicketApi({ tickets: [makeTicket()] })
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
    const api = installFakeTicketApi({ tickets: [makeTicket()], totalPages: 2 })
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

  it('starts from page 1 when the user returns to an earlier filter', async () => {
    const api = installFakeTicketApi({ tickets: [makeTicket()], totalPages: 2 })
    const { user } = renderPage()
    await findTicket(/Printer is offline/)

    await user.click(screen.getByRole('button', { name: 'Next' }))
    expect(await screen.findByText('Page 2 of 2')).toBeInTheDocument()
    await user.click(screen.getByRole('radio', { name: 'Closed' }))
    await user.click(screen.getByRole('radio', { name: 'All' }))

    expect(screen.getByText('Page 1 of 2')).toBeInTheDocument()
    expect(api.countGetRequests('/api/tickets?page=2&page_size=10')).toBe(1)
  })

  it('lets the user clear filters that match nothing', async () => {
    const api = installFakeTicketApi({
      listReplies: [
        (request) =>
          jsonReply(ticketListOf(request.url.includes('status=') ? [] : [makeTicket()]))(request),
      ],
    })
    const { user } = renderPage()
    await findTicket(/Printer is offline/)

    await user.type(screen.getByLabelText('Search by title'), 'printer')
    await user.click(screen.getByRole('radio', { name: 'Closed' }))
    expect(await screen.findByText('No matching tickets')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Clear filters' }))

    expect(await findTicket(/Printer is offline/)).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'All' })).toBeChecked()
    expect(screen.getByLabelText('Search by title')).toHaveValue('')
    await waitFor(() => {
      expect(api.requests.at(-1)?.url).toBe('/api/tickets?page=1&page_size=10')
    })
  })

  it('clears the search with its button', async () => {
    installFakeTicketApi({ tickets: [makeTicket()] })
    const { user } = renderPage()
    const searchInput = screen.getByLabelText('Search by title')

    await user.type(searchInput, 'printer')
    await user.click(screen.getByRole('button', { name: 'Clear search' }))

    expect(searchInput).toHaveValue('')
    expect(searchInput).toHaveFocus()
    expect(screen.queryByRole('button', { name: 'Clear search' })).not.toBeInTheDocument()
  })
})

describe('creating a ticket', () => {
  it('validates the form before calling the API', async () => {
    const api = installFakeTicketApi()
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
    const api = installFakeTicketApi({ createReply: jsonReply(makeTicket({ id: 42 }), 201) })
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

  it('clears the filters, which could hide the new ticket', async () => {
    const api = installFakeTicketApi({ tickets: [makeTicket()] })
    const { user } = renderPage()
    await findTicket(/Printer is offline/)
    await user.click(screen.getByRole('radio', { name: 'Closed' }))

    await user.click(screen.getByRole('button', { name: 'New ticket' }))
    await user.type(screen.getByLabelText('Title'), 'Badge reader is broken')
    await user.click(screen.getByRole('button', { name: 'Create ticket' }))

    await waitFor(() => {
      expect(screen.getByRole('radio', { name: 'All' })).toBeChecked()
    })
    expect(api.requests.at(-1)?.url).toBe('/api/tickets?page=1&page_size=10')
  })

  it('keeps the form open and shows the reason when the API rejects the ticket', async () => {
    const problem = { title: 'Validation failed', status: 400, errors: { title: ['Title is required.'] } }
    installFakeTicketApi({ createReply: jsonReply(problem, 400) })
    const { user } = await openNewTicketForm()

    await user.type(screen.getByLabelText('Title'), 'Valid on the client')
    await user.click(screen.getByRole('button', { name: 'Create ticket' }))

    const dialog = within(screen.getByRole('dialog', { name: 'New ticket' }))
    expect(await dialog.findByRole('alert')).toHaveTextContent('Title is required.')
  })
})

describe('changing a status', () => {
  it('sends only the new status and confirms it', async () => {
    const api = installFakeTicketApi({ tickets: [makeTicket({ id: 7, description: 'Since Friday', priority: 'high' })] })
    const { user } = renderPage()

    await user.selectOptions(await screen.findByLabelText('Status of ticket 7'), 'In progress')

    expect(await screen.findByText('Ticket #7 is now in progress.')).toBeInTheDocument()
    expect(api.requests.find((request) => request.method === 'PATCH')).toEqual({
      method: 'PATCH',
      url: '/api/tickets/7/status',
      body: { status: 'in_progress' },
    })
  })

  it('sends quick changes one after another and keeps the last one', async () => {
    const firstReply = delayedReply(jsonReply(makeTicket({ id: 7, status: 'in_progress' })))
    const api = installFakeTicketApi({
      tickets: [makeTicket({ id: 7 })],
      listReplies: [jsonReply(ticketListOf([makeTicket({ id: 7 })])), jsonReply(ticketListOf([makeTicket({ id: 7, status: 'closed' })]))],
      changeStatusReply: (request) =>
        JSON.stringify(request.body).includes('in_progress')
          ? firstReply.reply(request)
          : jsonReply(makeTicket({ id: 7, status: 'closed' }))(request),
    })
    const { user } = renderPage()
    const select = await screen.findByLabelText('Status of ticket 7')

    await user.selectOptions(select, 'In progress')
    expect(select).toHaveFocus()
    expect(select).toBeEnabled()
    await user.selectOptions(select, 'Closed')
    expect(select).toHaveValue('closed')
    expect(api.writeRequests()).toHaveLength(1)

    firstReply.send()

    expect(await screen.findByText('Ticket #7 is now closed.')).toBeInTheDocument()
    expect(api.writeRequests()).toHaveLength(2)
    expect(select).toHaveValue('closed')
  })

  it('moves focus to the list heading when the ticket leaves the filtered list', async () => {
    installFakeTicketApi({
      tickets: [makeTicket({ id: 7 })],
      listReplies: [jsonReply(ticketListOf([makeTicket({ id: 7 })])), jsonReply(ticketListOf([makeTicket({ id: 8 })]))],
    })
    const { user } = renderPage()

    await user.selectOptions(await screen.findByLabelText('Status of ticket 7'), 'Closed')

    expect(await screen.findByLabelText('Status of ticket 8')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Tickets' })).toHaveFocus()
  })

  it('explains a failure and goes back to the real status', async () => {
    installFakeTicketApi({ tickets: [makeTicket({ id: 7 })], changeStatusReply: jsonReply(TICKET_NOT_FOUND, 404) })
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
    const api = installFakeTicketApi({ tickets: [makeTicket({ id: 7, title: 'VPN keeps dropping', description })] })
    const { user } = renderPage()

    await user.click(await screen.findByRole('button', { name: 'VPN keeps dropping' }))

    const dialog = within(screen.getByRole('dialog', { name: 'Ticket #7' }))
    expect(dialog.getByText(/First line\.\s+Second line\./)).toBeInTheDocument()
    expect(dialog.getByLabelText('Status of ticket 7')).toHaveValue('open')
    expect(api.countGetRequests('/api/tickets/7')).toBe(1)

    await user.click(dialog.getByRole('button', { name: 'Done' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('closes with Escape', async () => {
    installFakeTicketApi({ tickets: [makeTicket({ id: 7 })] })
    const { user } = renderPage()
    await user.click(await screen.findByRole('button', { name: 'Printer is offline' }))
    const dialog = screen.getByRole('dialog')

    // Browsers turn Escape into a cancel event on the open dialog; jsdom does not.
    fireEvent(dialog, createEvent('cancel', dialog, { cancelable: true }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('shows notifications inside the open dialog, where they can be dismissed', async () => {
    installFakeTicketApi({ tickets: [makeTicket({ id: 7 })] })
    const { user } = renderPage()
    await user.click(await screen.findByRole('button', { name: 'Printer is offline' }))
    const dialog = within(screen.getByRole('dialog'))

    await user.selectOptions(dialog.getByLabelText('Status of ticket 7'), 'Closed')
    expect(await dialog.findByText('Ticket #7 is now closed.')).toBeInTheDocument()

    await user.click(dialog.getByRole('button', { name: 'Dismiss' }))
    expect(screen.queryByText('Ticket #7 is now closed.')).not.toBeInTheDocument()
  })

  it('leads to the delete confirmation', async () => {
    const api = installFakeTicketApi({ tickets: [makeTicket({ id: 7 })] })
    const { user } = renderPage()
    await user.click(await screen.findByRole('button', { name: 'Printer is offline' }))

    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete ticket' }))
    const confirmation = within(screen.getByRole('dialog', { name: 'Delete this ticket?' }))
    await user.click(confirmation.getByRole('button', { name: 'Delete ticket' }))

    expect(await screen.findByText('Ticket #7 was deleted.')).toBeInTheDocument()
    expect(api.writeRequests()).toEqual(['DELETE /api/tickets/7'])
  })

  it('says so when the ticket no longer exists', async () => {
    installFakeTicketApi({ tickets: [makeTicket({ id: 7 })], detailsReply: jsonReply(TICKET_NOT_FOUND, 404) })
    const { user } = renderPage()

    await user.click(await screen.findByRole('button', { name: 'Printer is offline' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('No ticket with id 7 exists.')
  })
})

describe('deleting a ticket', () => {
  it('deletes only after the user confirms', async () => {
    const api = installFakeTicketApi({ tickets: [makeTicket({ id: 7, title: 'VPN keeps dropping' })] })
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
    installFakeTicketApi({ tickets: [makeTicket({ id: 7 })], deleteReply: jsonReply(TICKET_NOT_FOUND, 404) })
    const { user } = renderPage()

    await user.click(await screen.findByRole('button', { name: /Delete ticket 7/ }))
    await user.click(screen.getByRole('button', { name: 'Delete ticket' }))

    expect(await screen.findByText('Ticket #7 had already been deleted.')).toBeInTheDocument()
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
  })

  it('keeps the dialog open and shows the reason when deleting fails', async () => {
    installFakeTicketApi({ tickets: [makeTicket({ id: 7 })], deleteReply: serviceUnavailableReply() })
    const { user } = renderPage()

    await user.click(await screen.findByRole('button', { name: /Delete ticket 7/ }))
    await user.click(screen.getByRole('button', { name: 'Delete ticket' }))

    const dialog = within(screen.getByRole('dialog', { name: 'Delete this ticket?' }))
    expect(await dialog.findByRole('alert')).toHaveTextContent('The ticket service is not responding.')
  })
})

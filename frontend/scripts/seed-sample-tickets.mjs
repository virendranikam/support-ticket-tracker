// Creates a handful of sample tickets through the API, so the list, the pagination and the
// summary have something to show. Optional: the application works without it.
//
//   npm run seed                              (API on http://localhost:5080)
//   API_URL=http://localhost:3000 npm run seed

const apiUrl = process.env.API_URL ?? 'http://localhost:5080'

const sampleTickets = [
  { title: 'Outlook calendar shows the wrong time zone', status: 'closed', priority: 'low' },
  { title: 'Password reset email never arrives', priority: 'high' },
  {
    title: 'Shared drive is 100% full',
    description: 'Marketing cannot save files.',
    status: 'in_progress',
    priority: 'high',
  },
  { title: 'Request: second monitor for reception', priority: 'low' },
  {
    title: 'CRM export times out for large accounts',
    description: 'Exports over roughly 50,000 rows fail with a gateway timeout.',
    status: 'in_progress',
    priority: 'medium',
  },
  { title: 'Wi-Fi is slow in meeting room B', status: 'closed', priority: 'medium' },
  { title: 'Licence expired for the design tool', priority: 'medium' },
  { title: 'Phone line 204 has no dial tone', status: 'closed', priority: 'high' },
  {
    title: 'New starter needs a laptop',
    description: 'Starts on Monday. Standard developer build.',
    priority: 'low',
  },
  {
    title: 'VPN drops every 10 minutes',
    description: 'Started after the router firmware update. Affects the whole finance team.',
    status: 'in_progress',
    priority: 'high',
  },
  {
    title: 'Cannot print invoices from the billing app',
    description: 'The print dialog opens, then nothing happens.',
    priority: 'medium',
  },
  {
    title: 'Printer on floor 3 is offline',
    description: 'The paper jam light is blinking and the queue is stuck.',
    priority: 'medium',
  },
  {
    title: 'Customer portal shows a blank page after login',
    description: 'Reported by three customers this morning. Chrome and Edge are both affected.',
    status: 'in_progress',
    priority: 'high',
  },
]

for (const ticket of sampleTickets) {
  const response = await fetch(`${apiUrl}/api/tickets`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(ticket),
  })

  if (!response.ok) {
    console.error(`Could not create "${ticket.title}": HTTP ${response.status} ${await response.text()}`)
    process.exit(1)
  }
}

console.log(`Created ${sampleTickets.length} sample tickets at ${apiUrl}.`)

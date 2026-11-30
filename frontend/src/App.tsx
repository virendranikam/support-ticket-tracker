import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { TicketsPage } from './features/tickets/TicketsPage.tsx'

const queryClient = new QueryClient({
  defaultOptions: {
    // One retry covers a brief network blip without keeping the user waiting long for an error.
    queries: { retry: 1 },
  },
})

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TicketsPage />
    </QueryClientProvider>
  )
}

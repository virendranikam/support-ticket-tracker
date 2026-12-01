import { QueryClientProvider } from '@tanstack/react-query'
import { createQueryClient } from './api/queryClient.ts'
import { ToastProvider } from './components/ToastProvider.tsx'
import { TicketsPage } from './features/tickets/TicketsPage.tsx'

const queryClient = createQueryClient(1)

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <TicketsPage />
      </ToastProvider>
    </QueryClientProvider>
  )
}

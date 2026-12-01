import { TICKET_PRIORITIES, type TicketPriority } from '../../api/ticketContracts.ts'

interface TicketPriorityIconProps {
  priority: TicketPriority
}

const BARS = [
  { x: 1, y: 10, height: 5 },
  { x: 6.5, y: 6, height: 9 },
  { x: 12, y: 1, height: 14 },
]

export function TicketPriorityIcon({ priority }: TicketPriorityIconProps) {
  const filledBars = TICKET_PRIORITIES.indexOf(priority) + 1

  return (
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      {BARS.map((bar, index) => (
        <rect
          key={bar.x}
          x={bar.x}
          y={bar.y}
          width="3.5"
          height={bar.height}
          rx="1"
          opacity={index < filledBars ? 1 : 0.28}
        />
      ))}
    </svg>
  )
}

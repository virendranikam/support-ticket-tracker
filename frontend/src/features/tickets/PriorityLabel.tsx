import type { TicketPriority } from '../../api/types.ts'
import { PriorityIcon } from './PriorityIcon.tsx'
import { PRIORITY_LABELS } from './ticketLabels.ts'

interface PriorityLabelProps {
  priority: TicketPriority
}

export function PriorityLabel({ priority }: PriorityLabelProps) {
  return (
    <span className={`priority priority--${priority}`}>
      <PriorityIcon priority={priority} />
      {PRIORITY_LABELS[priority]}
      <span className="visually-hidden"> priority</span>
    </span>
  )
}

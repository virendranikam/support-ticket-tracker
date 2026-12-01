import { CircleCheck, CircleDot, CircleDotDashed, type LucideIcon } from 'lucide-react'
import type { TicketPriority, TicketStatus } from '../../api/types.ts'

export const STATUS_LABELS: Record<TicketStatus, string> = {
  open: 'Open',
  in_progress: 'In progress',
  closed: 'Closed',
}

export const STATUS_ICONS: Record<TicketStatus, LucideIcon> = {
  open: CircleDot,
  in_progress: CircleDotDashed,
  closed: CircleCheck,
}

export const PRIORITY_LABELS: Record<TicketPriority, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
}

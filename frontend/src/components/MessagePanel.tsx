import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

interface MessagePanelProps {
  icon: LucideIcon
  title: string
  tone?: 'neutral' | 'error'
  children: ReactNode
}

export function MessagePanel({ icon: Icon, title, tone = 'neutral', children }: MessagePanelProps) {
  return (
    <div className={`message-panel message-panel--${tone}`} role={tone === 'error' ? 'alert' : undefined}>
      <span className="message-panel__icon">
        <Icon aria-hidden />
      </span>
      <h3>{title}</h3>
      {children}
    </div>
  )
}

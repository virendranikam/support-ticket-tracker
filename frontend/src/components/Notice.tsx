import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

interface NoticeProps {
  icon: LucideIcon
  title: string
  tone?: 'neutral' | 'danger'
  children: ReactNode
}

export function Notice({ icon: Icon, title, tone = 'neutral', children }: NoticeProps) {
  return (
    <div className={`notice notice--${tone}`} role={tone === 'danger' ? 'alert' : undefined}>
      <span className="notice__icon">
        <Icon aria-hidden />
      </span>
      <h3>{title}</h3>
      {children}
    </div>
  )
}

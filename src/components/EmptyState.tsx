import type { ReactNode } from 'react'
import { Card } from './Card'

type EmptyStateProps = {
  title: string
  children: ReactNode
  action?: ReactNode
}

export function EmptyState({ title, children, action }: EmptyStateProps) {
  return (
    <Card as="section" className="empty-state">
      <span className="empty-state-icon" aria-hidden="true">
        <svg
          viewBox="0 0 32 32"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="6.5" y="4.5" width="19" height="23" rx="3" />
          <path d="M11.5 11.5h9M11.5 16h9M11.5 20.5h5.5" />
        </svg>
      </span>
      <h2>{title}</h2>
      <p className="lead">{children}</p>
      {action}
    </Card>
  )
}

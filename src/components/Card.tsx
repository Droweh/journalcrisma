import type { HTMLAttributes, ReactNode } from 'react'

type CardTag = 'div' | 'section' | 'article' | 'li'

type CardProps = Omit<HTMLAttributes<HTMLElement>, 'children'> & {
  as?: CardTag
  children: ReactNode
}

export function Card({ as: Tag = 'div', className, children, ...props }: CardProps) {
  return (
    <Tag className={className ? `card ${className}` : 'card'} {...props}>
      {children}
    </Tag>
  )
}

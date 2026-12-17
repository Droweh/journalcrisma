import type { ReactNode } from 'react'

type FieldProps = {
  id: string
  label: ReactNode
  hint?: ReactNode
  className?: string
  children: ReactNode
}

export function Field({ id, label, hint, className, children }: FieldProps) {
  return (
    <div className={className ? `field ${className}` : 'field'}>
      <label htmlFor={id}>{label}</label>
      {children}
      {hint && <p className="field-hint">{hint}</p>}
    </div>
  )
}

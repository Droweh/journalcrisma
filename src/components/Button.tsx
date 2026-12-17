import type { ButtonHTMLAttributes } from 'react'
import { Link } from 'react-router-dom'
import type { LinkProps } from 'react-router-dom'

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'quiet'
export type ButtonSize = 'default' | 'compact'

type StyleProps = {
  variant?: ButtonVariant
  size?: ButtonSize
  className?: string
}

function buttonClassName(
  variant: ButtonVariant = 'primary',
  size: ButtonSize = 'default',
  className?: string,
) {
  const classes = [`button-${variant}`]
  if (size === 'compact') classes.push('button-compact')
  if (className) classes.push(className)
  return classes.join(' ')
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & StyleProps

export function Button({
  variant = 'primary',
  size = 'default',
  className,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonClassName(variant, size, className)}
      {...props}
    />
  )
}

type ButtonLinkProps = LinkProps & StyleProps

export function ButtonLink({
  variant = 'primary',
  size = 'default',
  className,
  ...props
}: ButtonLinkProps) {
  return <Link className={buttonClassName(variant, size, className)} {...props} />
}

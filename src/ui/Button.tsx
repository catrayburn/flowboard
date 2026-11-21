import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Icon } from './Icon'
import type { IconName } from './Icon'

export type ButtonVariant = 'primary' | 'accent' | 'secondary' | 'danger-text' | 'ghost-muted'

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  icon?: IconName
  block?: boolean
  children: ReactNode
}

export function Button({ variant = 'primary', icon, block, className = '', children, type = 'button', ...rest }: Props) {
  return (
    <button type={type} className={`btn btn-${variant}${block ? ' btn-block' : ''} ${className}`} {...rest}>
      {icon && <Icon name={icon} />}
      {children}
    </button>
  )
}

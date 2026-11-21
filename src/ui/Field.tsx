import type { ReactNode } from 'react'

interface Props {
  label: string
  /** "default" = 14px medium text; "muted-upper" = small uppercase muted label */
  labelStyle?: 'default' | 'muted-upper'
  children: ReactNode
}

export function Field({ label, labelStyle = 'default', children }: Props) {
  return (
    <label className="field">
      <span className={labelStyle === 'default' ? 'label text-label-sm' : 'label-muted-upper text-label-xs-upper'}>{label}</span>
      {children}
    </label>
  )
}

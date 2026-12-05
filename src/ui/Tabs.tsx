interface Props<T extends string> {
  tabs: { id: T; label: string }[]
  value: T
  onChange: (id: T) => void
  /** Names the group for screen readers, e.g. "Account". */
  label?: string
}

/**
 * Segmented toggle: a group of buttons where the selected one is aria-pressed.
 * (Not the ARIA tab pattern, which needs tab panels and arrow-key navigation.)
 */
export function Tabs<T extends string>({ tabs, value, onChange, label }: Props<T>) {
  return (
    <div className="tabs" role="group" aria-label={label}>
      {tabs.map((t) => (
        <button key={t.id} type="button" className="tab" aria-pressed={t.id === value} onClick={() => onChange(t.id)}>
          {t.label}
        </button>
      ))}
    </div>
  )
}

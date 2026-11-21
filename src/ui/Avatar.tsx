export function Avatar({ name, size = 'card' }: { name: string; size?: 'navbar' | 'card' }) {
  const initial = (name.trim()[0] ?? '?').toUpperCase()
  return (
    <span className={`avatar avatar-${size}${size === 'card' ? ' text-avatar-3xs' : ''}`} aria-hidden="true">
      {initial}
    </span>
  )
}

import { Icon } from './Icon'

export function LogoMark({ large }: { large?: boolean }) {
  return (
    <span className={`logo-mark${large ? ' logo-mark-lg' : ''}`}>
      <Icon name="logo" size={large ? 24 : 20} />
    </span>
  )
}

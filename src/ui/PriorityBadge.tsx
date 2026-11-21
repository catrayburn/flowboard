import type { Priority } from '../types'

export function PriorityBadge({ priority }: { priority: Priority }) {
  return <span className={`priority-badge priority-${priority.toLowerCase()} text-badge-2xs`}>{priority}</span>
}

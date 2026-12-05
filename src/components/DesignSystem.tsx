import { useState } from 'react'
import { useToast } from '../toast/useToast'
import { useDocumentTitle } from '../useDocumentTitle'
import { Avatar, Button, CountBadge, Field, Icon, LogoMark, PriorityBadge, Select, Tabs, TextInput, Textarea } from '../ui'
import type { ButtonVariant, IconName } from '../ui'

const COLORS: [string, string][] = [
  ['primary', 'Primary buttons, links, focus'],
  ['primary-hover', 'Hover for primary'],
  ['accent', 'Single primary CTA (New Board)'],
  ['accent-hover', 'Hover for accent'],
  ['danger', 'Destructive actions, errors'],
  ['danger-bg', 'Tint behind danger'],
  ['notice-bg', 'Notice banner'],
  ['text', 'Body and headings'],
  ['muted', 'Metadata'],
  ['border-strong', 'Interactive control borders'],
  ['white', 'Cards, modals'],
  ['page-bg', 'Page background'],
  ['column-bg', 'Kanban column'],
  ['avatar-bg', 'Avatars'],
  ['priority-medium-bg', 'Medium badge bg'],
  ['priority-medium-text', 'Medium badge text'],
  ['priority-low-bg', 'Low badge bg'],
  ['priority-low-text', 'Low badge text'],
]

const TEXT_STYLES = [
  ['text-heading-3xl', 'Heading/3xl · 32 Medium'],
  ['text-heading-2xl', 'Heading/2xl · 24 Medium'],
  ['text-heading-xl', 'Heading/xl · 18 Medium'],
  ['text-title-board-tile', 'Title/Board Tile · 18 Medium −0.4'],
  ['text-body-base', 'Body/base · 16 Regular'],
  ['text-body-base-medium', 'Body/base Medium · 16 Medium'],
  ['text-nav-base', 'Nav/base · 16 Regular −0.3'],
  ['text-body-sm', 'Body/sm · 14 Regular'],
  ['text-label-sm', 'Label/sm · 14 Medium'],
  ['text-card-title', 'Card/Title · 14 Regular −0.15'],
  ['text-column-name', 'Column/Name · 14 Medium −0.15'],
  ['text-caption-xs', 'Caption/xs · 12 Regular'],
  ['text-label-xs-upper', 'Label/xs Uppercase · 12 Medium +0.3'],
  ['text-badge-2xs', 'Badge/2xs · 11 Medium'],
  ['text-avatar-3xs', 'Avatar/3xs · 10 Medium'],
]

const VARIANTS: ButtonVariant[] = ['primary', 'accent', 'secondary', 'danger-text', 'ghost-muted']
const ICONS: IconName[] = ['plus', 'plus-white', 'upload', 'close', 'logo', 'chevron']

export default function DesignSystem() {
  const [tab, setTab] = useState<'a' | 'b'>('a')
  const toast = useToast()
  useDocumentTitle('Design System')
  return (
    <div className="ds-page">
      <div>
        <h1 className="text-heading-3xl">Design System</h1>
        <p className="muted">Tokens and components from the FlowBoard Figma file. Source: src/styles/tokens.css and src/ui.</p>
      </div>

      <section className="ds-section">
        <h2 className="text-heading-xl">Colors</h2>
        <div className="ds-swatches">
          {COLORS.map(([name, note]) => (
            <div key={name} className="ds-swatch">
              <div className="ds-swatch-chip" style={{ background: `var(--color-${name})` }} />
              <div className="ds-swatch-info">
                <span className="text-label-sm">color/{name}</span>
                <span className="text-caption-xs muted">var(--color-{name})</span>
                <span className="text-caption-xs muted">{note}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="ds-section">
        <h2 className="text-heading-xl">Typography</h2>
        {TEXT_STYLES.map(([cls, label]) => (
          <div key={cls} className="ds-row">
            <span className="text-caption-xs muted" style={{ width: 240 }}>
              {label}
            </span>
            <span className={cls}>The quick brown fox jumps over the lazy dog</span>
          </div>
        ))}
      </section>

      <section className="ds-section">
        <h2 className="text-heading-xl">Buttons</h2>
        {(['Default', 'Disabled'] as const).map((state) => (
          <div key={state} className="ds-row">
            {VARIANTS.map((v) => (
              <Button key={v} variant={v} disabled={state === 'Disabled'} icon={v === 'accent' ? 'plus-white' : v === 'ghost-muted' ? 'plus' : undefined}>
                {v}
              </Button>
            ))}
          </div>
        ))}
      </section>

      <section className="ds-section">
        <h2 className="text-heading-xl">Badges, avatars, logo, icons</h2>
        <div className="ds-row">
          <PriorityBadge priority="High" />
          <PriorityBadge priority="Medium" />
          <PriorityBadge priority="Low" />
          <CountBadge count={2} />
          <Avatar name="Jordan" size="navbar" />
          <Avatar name="Jordan" />
          <LogoMark />
          {ICONS.map((i) => (
            <span key={i} style={{ background: i === 'plus-white' || i === 'logo' ? 'var(--color-primary)' : undefined, padding: 4 }}>
              <Icon name={i} />
            </span>
          ))}
        </div>
      </section>

      <section className="ds-section">
        <h2 className="text-heading-xl">Form controls</h2>
        <div className="ds-demo-form">
          <Tabs tabs={[{ id: 'a', label: 'Password' }, { id: 'b', label: 'Sign up' }]} value={tab} onChange={setTab} label="Example toggle" />
          <Field label="Text input">
            <TextInput placeholder="Enter card name..." />
          </Field>
          <Field label="Textarea" labelStyle="muted-upper">
            <Textarea placeholder="Add a description..." />
          </Field>
          <Field label="Select" labelStyle="muted-upper">
            <Select defaultValue="Medium">
              <option>High</option>
              <option>Medium</option>
              <option>Low</option>
            </Select>
          </Field>
        </div>
      </section>

      <section className="ds-section">
        <h2 className="text-heading-xl">Toasts</h2>
        <p className="text-body-sm muted">Success toasts clear after 5 s, undo toasts after 7 s, errors stay until dismissed. Max 4 visible.</p>
        <div className="ds-row">
          <Button variant="secondary" onClick={() => toast.success('Card added to Backlog')}>
            Success
          </Button>
          <Button variant="secondary" onClick={() => toast.undo('Card deleted', { onUndo: () => toast.success('Undo clicked') })}>
            Undo
          </Button>
          <Button
            variant="secondary"
            onClick={() => toast.error("Couldn't save your changes", { key: 'ds-error', action: { label: 'Retry', onClick: () => toast.success('Retried') } })}
          >
            Error with Retry
          </Button>
        </div>
      </section>
    </div>
  )
}

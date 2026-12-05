/**
 * Regression tests for the SEO/GEO audit (high-priority fixes, Dec 5 2026).
 */
import { render, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import indexHtml from '../../../index.html?raw'
import robotsTxt from '../../../public/robots.txt?raw'
import App from '../../App'
import { ToastProvider } from '../../toast/ToastProvider'
import { authState } from '../../test/fakeSupabase'
import { OWNER } from '../../test/render'

const html = new DOMParser().parseFromString(indexHtml, 'text/html')

describe('index.html (what crawlers see before any JavaScript runs)', () => {
  it('has a specific title of a sensible length', () => {
    const title = html.title
    expect(title).toMatch(/FlowBoard/)
    expect(title).not.toBe('flowboard')
    expect(title.length).toBeGreaterThanOrEqual(30)
    expect(title.length).toBeLessThanOrEqual(60)
  })

  it('has a meta description of 70–160 characters', () => {
    const description = html.querySelector('meta[name="description"]')?.getAttribute('content') ?? ''
    expect(description.length).toBeGreaterThanOrEqual(70)
    expect(description.length).toBeLessThanOrEqual(160)
  })

  it('has readable content inside #root: an h1 and a description', () => {
    const root = html.getElementById('root')!
    expect(root.querySelector('h1')?.textContent).toBe('FlowBoard')
    expect(root.querySelector('p')?.textContent).toMatch(/Kanban board/)
    expect(root.querySelectorAll('li').length).toBeGreaterThan(0)
  })

  it('has a canonical link filled from VITE_SITE_URL, and an indexable robots default', () => {
    expect(html.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe('%VITE_SITE_URL%/')
    expect(html.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe('index, follow')
    expect(html.documentElement.getAttribute('lang')).toBe('en')
  })
})

describe('robots.txt', () => {
  it('keeps private pages out of search', () => {
    expect(robotsTxt).toMatch(/^User-agent: \*$/m)
    expect(robotsTxt).toMatch(/^Disallow: \/boards\/$/m)
    expect(robotsTxt).toMatch(/^Disallow: \/design-system$/m)
    expect(robotsTxt).not.toMatch(/^Disallow: \/$/m)
  })
})

describe('robots meta tag at runtime', () => {
  const robots = () => document.querySelector('meta[name="robots"]')?.getAttribute('content')
  const renderApp = (route: string) =>
    render(
      <MemoryRouter initialEntries={[route]}>
        <ToastProvider>
          <App />
        </ToastProvider>
      </MemoryRouter>,
    )

  it('keeps the signed-out home page indexable', async () => {
    renderApp('/')
    await waitFor(() => expect(document.title).toBe('Sign in · FlowBoard'))
    expect(robots()).toBe('index, follow')
  })

  it('marks a private board link as noindex, even when it shows the sign-in screen', async () => {
    renderApp('/boards/b1')
    await waitFor(() => expect(robots()).toBe('noindex, nofollow'))
  })

  it('marks signed-in pages as noindex', async () => {
    authState.session = { user: { id: OWNER, email: 'ada@example.com' } }
    renderApp('/')
    await waitFor(() => expect(robots()).toBe('noindex, nofollow'))
  })
})

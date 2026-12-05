import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach, vi } from 'vitest'
import { resetFake } from './fakeSupabase'
import { setViewport } from './viewport'

// Every import of src/supabase.ts in every test gets the in-memory fake instead of the real client.
vi.mock('../supabase', () => import('./fakeSupabase'))

// Belt and braces: no test may make a network request (e.g. to the real Supabase project).
globalThis.fetch = () => Promise.reject(new Error('Network access is disabled in tests'))

// jsdom has no modal <dialog> support; this is enough for the app's Modal (open/close + attribute).
if (typeof HTMLDialogElement.prototype.showModal !== 'function') {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '')
  }
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    this.removeAttribute('open')
    this.dispatchEvent(new Event('close'))
  }
}

beforeEach(() => {
  resetFake()
  setViewport('desktop')
  document.title = ''
  document.head.innerHTML = '<meta name="robots" content="index, follow">'
})

afterEach(() => {
  cleanup()
})

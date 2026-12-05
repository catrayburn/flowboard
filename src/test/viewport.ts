/** Fake window.matchMedia (jsdom has none). Only the app's mobile breakpoint query is ever true. */
let mobile = false

export function setViewport(size: 'mobile' | 'desktop') {
  mobile = size === 'mobile'
}

window.matchMedia = (query: string) =>
  ({
    matches: mobile && query.includes('max-width: 720px'),
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }) as MediaQueryList

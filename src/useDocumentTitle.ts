import { useEffect } from 'react'

/** Sets the browser tab title for the current page (WCAG 2.4.2 Page Titled). */
export function useDocumentTitle(title: string) {
  useEffect(() => {
    document.title = title ? `${title} · FlowBoard` : 'FlowBoard'
  }, [title])
}

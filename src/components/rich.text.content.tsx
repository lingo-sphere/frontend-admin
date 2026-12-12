// Component hiển thị nội dung Rich Text HTML đã làm sạch an toàn trong Admin.

import { useMemo } from 'react'
import { hasHtmlMarkup, sanitizeRichTextHtml } from '@/lib/html.utils'

interface RichTextContentProps {
  html?: string | null
  className?: string
}

export function RichTextContent({ html, className = '' }: RichTextContentProps) {
  const trimmed = html?.trim() ?? ''
  const isHtml = hasHtmlMarkup(trimmed)
  const safeHtml = useMemo(
    () => (isHtml ? sanitizeRichTextHtml(trimmed) : ''),
    [isHtml, trimmed],
  )

  if (!trimmed) return null

  if (!isHtml) {
    return (
      <p className={`whitespace-pre-wrap break-words ${className}`.trim()}>
        {trimmed}
      </p>
    )
  }

  return (
    <div
      className={`lingo-rich-text ${className}`.trim()}
      dangerouslySetInnerHTML={{ __html: safeHtml }}
    />
  )
}

// Trình soạn thảo văn bản Rich Text dùng chung trên nền tảng react-quill-new.

import { useMemo } from 'react'
import ReactQuill from 'react-quill-new'
import 'react-quill-new/dist/quill.snow.css'
import { normalizeRichTextValue } from '@/lib/html.utils'

interface RichTextEditorProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  minHeight?: number
  className?: string
}

const FORMATS = [
  'header',
  'bold',
  'italic',
  'underline',
  'strike',
  'color',
  'background',
  'list',
  'align',
  'blockquote',
  'link',
]

export function RichTextEditor({
  value,
  onChange,
  placeholder,
  minHeight = 160,
  className = '',
}: RichTextEditorProps) {
  const modules = useMemo(
    () => ({
      toolbar: [
        [{ header: [1, 2, 3, false] }],
        ['bold', 'italic', 'underline', 'strike'],
        [{ color: [] }, { background: [] }],
        [{ list: 'ordered' }, { list: 'bullet' }],
        [{ align: [] }],
        ['blockquote', 'link'],
        ['clean'],
      ],
    }),
    [],
  )

  return (
    <div
      className={`lingo-quill-editor ${className}`}
      style={{ '--lingo-quill-min-height': `${minHeight}px` } as React.CSSProperties}
    >
      <ReactQuill
        theme="snow"
        value={value}
        onChange={(nextValue) => onChange(normalizeRichTextValue(nextValue))}
        modules={modules}
        formats={FORMATS}
        placeholder={placeholder}
      />
    </div>
  )
}

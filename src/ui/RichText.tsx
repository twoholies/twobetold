import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState, type KeyboardEvent } from 'react'

export type RichTextHandle = { focus: (atEnd?: boolean) => void; el: HTMLDivElement | null }

type Props = {
  html: string
  onChange: (html: string) => void
  placeholder?: string
  className?: string
  /** Enter without Shift. Return true to prevent the default newline. */
  onEnter?: () => boolean | void
  /** Backspace on an empty editor. */
  onBackspaceEmpty?: () => void
  onFocus?: () => void
  singleLine?: boolean
}

/** Keep only bold / italic / strike formatting and line breaks. */
export function cleanHtml(html: string) {
  const tpl = document.createElement('template')
  tpl.innerHTML = html
  const walk = (node: Node): string => {
    if (node.nodeType === Node.TEXT_NODE) {
      return (node.textContent ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    }
    if (!(node instanceof Element)) return ''
    const inner = Array.from(node.childNodes).map(walk).join('')
    const tag = node.tagName.toLowerCase()
    const style = (node as HTMLElement).style
    if (tag === 'br') return '<br>'
    if (tag === 'b' || tag === 'strong' || style?.fontWeight === 'bold' || Number(style?.fontWeight) >= 600) return inner && `<b>${inner}</b>`
    if (tag === 'i' || tag === 'em' || style?.fontStyle === 'italic') return inner && `<i>${inner}</i>`
    if (tag === 's' || tag === 'strike' || tag === 'del' || style?.textDecoration?.includes('line-through')) return inner && `<s>${inner}</s>`
    if (tag === 'div' || tag === 'p') return `<div>${inner || '<br>'}</div>`
    return inner
  }
  const out = Array.from(tpl.content.childNodes).map(walk).join('')
  return out === '<br>' || out === '<div><br></div>' ? '' : out
}

/** Plain text of stored rich text (for previews and counts). */
export function htmlToText(html: string) {
  const tpl = document.createElement('template')
  tpl.innerHTML = html.replace(/<br>/g, '\n').replace(/<\/div>/g, '\n')
  return (tpl.content.textContent ?? '').trim()
}

/**
 * Uncontrolled contentEditable editor. `html` is read on mount only (remount with a key to reset);
 * edits are reported through a debounced `onChange` and flushed on blur/unmount.
 */
export const RichText = forwardRef<RichTextHandle, Props>(function RichText(
  { html, onChange, placeholder, className = '', onEnter, onBackspaceEmpty, onFocus, singleLine },
  ref,
) {
  const el = useRef<HTMLDivElement>(null)
  const timer = useRef<number | undefined>(undefined)
  const changeRef = useRef(onChange)
  changeRef.current = onChange
  const [empty, setEmpty] = useState(!html)

  useEffect(() => {
    if (el.current) el.current.innerHTML = html
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const flush = useCallback(() => {
    if (timer.current === undefined || !el.current) return
    clearTimeout(timer.current)
    timer.current = undefined
    changeRef.current(cleanHtml(el.current.innerHTML))
  }, [])
  useEffect(() => flush, [flush])

  useImperativeHandle(ref, () => ({
    el: el.current,
    focus: (atEnd = true) => {
      const node = el.current
      if (!node) return
      node.focus()
      if (atEnd) {
        const r = document.createRange()
        r.selectNodeContents(node)
        r.collapse(false)
        const s = getSelection()
        s?.removeAllRanges()
        s?.addRange(r)
      }
    },
  }))

  const onInput = () => {
    const node = el.current!
    setEmpty(!node.textContent && !node.querySelector('img'))
    clearTimeout(timer.current)
    timer.current = window.setTimeout(flush, 350)
  }

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey && (singleLine || onEnter)) {
      if (onEnter?.() !== false) {
        e.preventDefault()
        flush()
      }
    } else if (e.key === 'Backspace' && onBackspaceEmpty && !el.current?.textContent) {
      e.preventDefault()
      onBackspaceEmpty()
    }
  }

  return (
    <div className={`relative ${className}`}>
      {empty && placeholder && (
        <div className="pointer-events-none absolute inset-0 select-none text-black/25">{placeholder}</div>
      )}
      <div
        ref={el}
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-multiline={!singleLine}
        className="rich min-h-[1.4em] outline-none"
        onInput={onInput}
        onBlur={flush}
        onFocus={onFocus}
        onKeyDown={onKeyDown}
        onPaste={(e) => {
          e.preventDefault()
          document.execCommand('insertText', false, e.clipboardData.getData('text/plain'))
        }}
      />
    </div>
  )
})

/* ---------- formatting toolbar ---------- */

const FORMATS = [
  { cmd: 'bold', label: <b>B</b>, name: 'Bold' },
  { cmd: 'italic', label: <i className="font-serif">I</i>, name: 'Italic' },
  { cmd: 'strikeThrough', label: <s>S</s>, name: 'Strikethrough' },
] as const

/** Distance between the bottom of the layout viewport and the top of the on-screen keyboard. */
export function useKeyboardInset() {
  const [inset, setInset] = useState(0)
  useEffect(() => {
    const vv = window.visualViewport
    if (!vv) return
    const update = () => setInset(Math.max(0, window.innerHeight - vv.height - vv.offsetTop))
    vv.addEventListener('resize', update)
    vv.addEventListener('scroll', update)
    return () => {
      vv.removeEventListener('resize', update)
      vv.removeEventListener('scroll', update)
    }
  }, [])
  return inset
}

/** "Aa" toolbar for the focused RichText; sits above the keyboard when it's open. */
export function FormatBar() {
  const inset = useKeyboardInset()
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState<Record<string, boolean>>({})

  useEffect(() => {
    const update = () =>
      setActive(Object.fromEntries(FORMATS.map((f) => [f.cmd, document.queryCommandState(f.cmd)])))
    document.addEventListener('selectionchange', update)
    return () => document.removeEventListener('selectionchange', update)
  }, [])

  const keep = (e: React.PointerEvent | React.MouseEvent) => e.preventDefault() // don't steal focus from the editor

  return (
    <div
      className="absolute inset-x-0 bottom-0 z-20 px-3 transition-transform duration-150"
      style={{
        transform: `translateY(-${inset}px)`,
        paddingBottom: inset ? 8 : 'calc(env(safe-area-inset-bottom) + 8px)',
      }}
    >
      <div className="glass flex items-center gap-1 rounded-full bg-white/75 p-1.5 text-black" onPointerDown={keep} onMouseDown={keep}>
        <button
          type="button"
          aria-label="Text format"
          onClick={() => setOpen((v) => !v)}
          className={`h-10 min-w-12 rounded-full px-3 text-[19px] ${open ? 'bg-black text-[var(--color-white)]' : 'active:bg-black/10'}`}
        >
          Aa
        </button>
        {open &&
          FORMATS.map((f) => (
            <button
              key={f.cmd}
              type="button"
              aria-label={f.name}
              aria-pressed={!!active[f.cmd]}
              onClick={() => {
                document.execCommand(f.cmd)
                document.activeElement?.dispatchEvent(new Event('input', { bubbles: true }))
                setActive((a) => ({ ...a, [f.cmd]: document.queryCommandState(f.cmd) }))
              }}
              className={`fade-up h-10 w-12 rounded-full text-[19px] ${active[f.cmd] ? 'bg-[var(--ui-ink)] text-[var(--ui-on-ink)]' : 'active:bg-black/10'}`}
            >
              {f.label}
            </button>
          ))}
        {!open && <span className="pl-1 text-[13px] text-black/40">Format text</span>}
      </div>
    </div>
  )
}

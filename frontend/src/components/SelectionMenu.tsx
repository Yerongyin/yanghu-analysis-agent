import { useEffect, useState, type RefObject } from 'react'
import { IconCopy, IconSpark } from './icons'

interface MenuState {
  x: number
  y: number
  text: string
}

export function SelectionMenu({
  containerRef,
  onQuote,
}: {
  containerRef: RefObject<HTMLElement | null>
  onQuote: (text: string) => void
}) {
  const [menu, setMenu] = useState<MenuState | null>(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    const handle = () => {
      const sel = window.getSelection()
      if (!sel || sel.rangeCount === 0 || sel.isCollapsed) {
        setMenu(null)
        return
      }
      const text = sel.toString().trim()
      if (!text) {
        setMenu(null)
        return
      }
      const range = sel.getRangeAt(0)
      const node = range.commonAncestorContainer
      if (!containerRef.current || !containerRef.current.contains(node)) {
        setMenu(null)
        return
      }
      const rect = range.getBoundingClientRect()
      setMenu({
        x: Math.min(Math.max(rect.left + rect.width / 2, 120), window.innerWidth - 120),
        y: Math.max(rect.top, 60),
        text,
      })
      setCopied(false)
    }
    const hide = (e: MouseEvent) => {
      const t = e.target as HTMLElement | null
      if (t && t.closest('.sel-menu')) return
      setMenu(null)
    }
    document.addEventListener('mouseup', handle)
    document.addEventListener('keyup', handle)
    document.addEventListener('mousedown', hide)
    return () => {
      document.removeEventListener('mouseup', handle)
      document.removeEventListener('keyup', handle)
      document.removeEventListener('mousedown', hide)
    }
  }, [containerRef])

  if (!menu) return null

  const copy = () => {
    try {
      navigator.clipboard.writeText(menu.text)
    } catch {
      /* ignore */
    }
    setCopied(true)
    window.setTimeout(() => setMenu(null), 500)
  }

  const ask = () => {
    onQuote(menu.text)
    setMenu(null)
    window.getSelection()?.removeAllRanges()
  }

  return (
    <div className="sel-menu" style={{ left: menu.x, top: menu.y - 46 }} onMouseDown={(e) => e.preventDefault()}>
      <button onClick={copy}>
        <IconCopy size={13} /> {copied ? '已复制' : '复制'}
      </button>
      <span className="sel-sep" />
      <button onClick={ask}>
        <IconSpark size={13} /> 问AI
      </button>
    </div>
  )
}

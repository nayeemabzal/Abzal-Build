import { useEffect, useRef } from 'react'

/* ------------------------------------------------------------------ */
/*  Shortcut data                                                      */
/* ------------------------------------------------------------------ */

interface ShortcutEntry {
  keys: string[]
  label: string
}

interface ShortcutGroup {
  title: string
  shortcuts: ShortcutEntry[]
}

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.userAgent)
const MOD = isMac ? '⌘' : 'Ctrl'

const SHORTCUT_GROUPS: ShortcutGroup[] = [
  {
    title: 'Navigation',
    shortcuts: [
      { keys: [`${MOD}`, 'K'], label: 'Open command palette' },
      { keys: [`${MOD}`, '/'], label: 'Open global search' },
      { keys: [`${MOD}`, '?'], label: 'Show keyboard shortcuts' },
      { keys: ['Esc'], label: 'Close modal / panel' },
    ],
  },
  {
    title: 'Command Palette',
    shortcuts: [
      { keys: ['↑'], label: 'Previous item' },
      { keys: ['↓'], label: 'Next item' },
      { keys: ['↵'], label: 'Select item' },
      { keys: ['Esc'], label: 'Close palette' },
    ],
  },
  {
    title: 'Global Search',
    shortcuts: [
      { keys: ['↑'], label: 'Previous result' },
      { keys: ['↓'], label: 'Next result' },
      { keys: ['↵'], label: 'Open result' },
      { keys: ['Esc'], label: 'Close search' },
    ],
  },
  {
    title: 'Pages',
    shortcuts: [
      { keys: [`${MOD}`, 'P'], label: 'Print current page' },
    ],
  },
]

/* ------------------------------------------------------------------ */
/*  Component                                                          */
/* ------------------------------------------------------------------ */

interface KeyboardShortcutsProps {
  open: boolean
  onClose: () => void
}

export default function KeyboardShortcuts({ open, onClose }: KeyboardShortcutsProps) {
  const panelRef = useRef<HTMLDivElement>(null)

  // Close on Escape
  useEffect(() => {
    if (!open) return

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [open, onClose])

  // Close on outside click
  useEffect(() => {
    if (!open) return

    function handleClickOutside(event: MouseEvent) {
      if (panelRef.current && !panelRef.current.contains(event.target as Node)) {
        onClose()
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="keyboard-shortcuts-backdrop" aria-hidden={!open}>
      <div
        className="keyboard-shortcuts"
        role="dialog"
        aria-label="Keyboard shortcuts"
        ref={panelRef}
      >
        <div className="keyboard-shortcuts-header">
          <strong>Keyboard Shortcuts</strong>
          <button
            type="button"
            className="keyboard-shortcuts-close"
            onClick={onClose}
            aria-label="Close"
          >
            &times;
          </button>
        </div>

        <div className="keyboard-shortcuts-body">
          {SHORTCUT_GROUPS.map((group) => (
            <div key={group.title} className="keyboard-shortcuts-group">
              <h4 className="keyboard-shortcuts-group-title">{group.title}</h4>
              <div className="keyboard-shortcuts-list">
                {group.shortcuts.map((shortcut) => (
                  <div key={shortcut.label} className="keyboard-shortcuts-row">
                    <span className="keyboard-shortcuts-label">{shortcut.label}</span>
                    <span className="keyboard-shortcuts-keys">
                      {shortcut.keys.map((key, index) => (
                        <span key={index}>
                          <kbd className="keyboard-shortcuts-kbd">{key}</kbd>
                          {index < shortcut.keys.length - 1 && (
                            <span className="keyboard-shortcuts-plus">+</span>
                          )}
                        </span>
                      ))}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="keyboard-shortcuts-footer">
          <span>Press <kbd className="keyboard-shortcuts-kbd">Esc</kbd> to close</span>
        </div>
      </div>
    </div>
  )
}

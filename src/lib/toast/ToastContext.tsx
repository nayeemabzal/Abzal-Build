import React, { createContext, useCallback, useContext, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

export type ToastTone = 'success' | 'error' | 'info' | 'warning'

export interface Toast {
  id: string
  message: string
  tone: ToastTone
  dismissAfter: number
}

interface ToastContextValue {
  show: (message: string, tone?: ToastTone, dismissAfter?: number) => void
  success: (message: string) => void
  error: (message: string) => void
  info: (message: string) => void
  warning: (message: string) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

/* ------------------------------------------------------------------ */
/*  Provider                                                           */
/* ------------------------------------------------------------------ */

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const counterRef = useRef(0)

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id))
  }, [])

  const show = useCallback(
    (message: string, tone: ToastTone = 'info', dismissAfter = 4000) => {
      const id = `toast-${++counterRef.current}`
      const toast: Toast = { id, message, tone, dismissAfter }
      setToasts((prev) => [...prev.slice(-4), toast]) // Keep max 5

      if (dismissAfter > 0) {
        setTimeout(() => dismiss(id), dismissAfter)
      }
    },
    [dismiss],
  )

  const success = useCallback((message: string) => show(message, 'success'), [show])
  const error = useCallback((message: string) => show(message, 'error', 6000), [show])
  const info = useCallback((message: string) => show(message, 'info'), [show])
  const warning = useCallback((message: string) => show(message, 'warning', 5000), [show])

  const value: ToastContextValue = { show, success, error, info, warning }

  return (
    <ToastContext.Provider value={value}>
      {children}
      {toasts.length > 0
        ? createPortal(
            <div className="toast-stack" role="status" aria-live="polite">
              {toasts.map((toast) => (
                <div key={toast.id} className={`toast toast-${toast.tone}`}>
                  <span className="toast-icon">
                    {toast.tone === 'success'
                      ? '✓'
                      : toast.tone === 'error'
                        ? '!'
                        : toast.tone === 'warning'
                          ? '⚠'
                          : 'ℹ'}
                  </span>
                  <span className="toast-message">{toast.message}</span>
                  <button
                    className="toast-dismiss"
                    type="button"
                    onClick={() => dismiss(toast.id)}
                    aria-label="Dismiss"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>,
            document.body,
          )
        : null}
    </ToastContext.Provider>
  )
}

/* ------------------------------------------------------------------ */
/*  Hook                                                               */
/* ------------------------------------------------------------------ */

let warnedAboutMissingProvider = false

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext)
  if (!context) {
    // Return no-ops if outside provider (e.g. auth pages). In development,
    // warn once so a misplaced ToastProvider does not silently swallow every
    // toast in the app.
    if (import.meta.env.DEV && !warnedAboutMissingProvider) {
      warnedAboutMissingProvider = true
      // eslint-disable-next-line no-console
      console.warn(
        '[useToast] Called outside <ToastProvider>. Toasts will be no-ops. ' +
          'This is intentional on auth/login routes; otherwise check the provider tree.',
      )
    }
    return {
      show: () => {},
      success: () => {},
      error: () => {},
      info: () => {},
      warning: () => {},
    }
  }
  return context
}

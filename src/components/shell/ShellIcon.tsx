import React from 'react'
import type { ShellIconName } from '../../config/shell'

type ShellChromeIconName =
  | ShellIconName
  | 'menu'
  | 'close'
  | 'collapse'
  | 'expand'
  | 'plus'
  | 'search'
  | 'bell'

export default function ShellIcon({
  icon,
  className = '',
}: {
  icon: ShellChromeIconName
  className?: string
}) {
  const sharedProps = {
    className,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.9,
    'aria-hidden': true as const,
    focusable: 'false' as const,
  } as const

  switch (icon) {
    case 'dashboard':
      return (
        <svg {...sharedProps}>
          <rect x="3.5" y="3.5" width="7" height="7" rx="1.6" />
          <rect x="13.5" y="3.5" width="7" height="4.2" rx="1.6" />
          <rect x="13.5" y="10.5" width="7" height="10" rx="1.6" />
          <rect x="3.5" y="13.5" width="7" height="7" rx="1.6" />
        </svg>
      )
    case 'projects':
      return (
        <svg {...sharedProps}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M3.5 8.5h17v9.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2v-9.5Z"
          />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M8 8.5V6.7a1.7 1.7 0 0 1 1.7-1.7h4.6A1.7 1.7 0 0 1 16 6.7v1.8"
          />
        </svg>
      )
    case 'operations':
      return (
        <svg {...sharedProps}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M6.2 6.4h11.6"
          />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M6.2 12h11.6"
          />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M6.2 17.6h11.6"
          />
          <circle cx="4.2" cy="6.4" r="1" />
          <circle cx="4.2" cy="12" r="1" />
          <circle cx="4.2" cy="17.6" r="1" />
        </svg>
      )
    case 'clients':
      return (
        <svg {...sharedProps}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M8.2 11a3.1 3.1 0 1 0 0-6.2 3.1 3.1 0 0 0 0 6.2Z"
          />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M15.9 10a2.4 2.4 0 1 0 0-4.8 2.4 2.4 0 0 0 0 4.8Z"
          />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M3.8 19.2a4.8 4.8 0 0 1 8.8 0"
          />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M14.1 18.2a3.9 3.9 0 0 1 6 0"
          />
        </svg>
      )
    case 'people':
      return (
        <svg {...sharedProps}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M8 10.4a2.8 2.8 0 1 0 0-5.6 2.8 2.8 0 0 0 0 5.6Z"
          />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M16.2 10.1a2.2 2.2 0 1 0 0-4.4 2.2 2.2 0 0 0 0 4.4Z"
          />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M4.3 19a4.4 4.4 0 0 1 7.5-2.7A4.1 4.1 0 0 1 19.7 19"
          />
        </svg>
      )
    case 'finance':
      return (
        <svg {...sharedProps}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M4 7.2h16a1.7 1.7 0 0 1 1.7 1.7v6.8A1.7 1.7 0 0 1 20 17.4H4a1.7 1.7 0 0 1-1.7-1.7V8.9A1.7 1.7 0 0 1 4 7.2Z"
          />
          <path strokeLinecap="round" strokeLinejoin="round" d="M6.7 11.2h6.6M6.7 14.2h3.8" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M17.3 13.2h.01" />
        </svg>
      )
    case 'financials':
      return (
        <svg {...sharedProps}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M4 7.2h16a1.7 1.7 0 0 1 1.7 1.7v6.8A1.7 1.7 0 0 1 20 17.4H4a1.7 1.7 0 0 1-1.7-1.7V8.9A1.7 1.7 0 0 1 4 7.2Z"
          />
          <path strokeLinecap="round" strokeLinejoin="round" d="M6.7 11.2h6.6M6.7 14.2h3.8" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M17.3 13.2h.01" />
        </svg>
      )
    case 'documents':
      return (
        <svg {...sharedProps}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M7 3.8h7.3l3.7 3.7v12.7a1.8 1.8 0 0 1-1.8 1.8H7A1.8 1.8 0 0 1 5.2 20.2V5.6A1.8 1.8 0 0 1 7 3.8Z"
          />
          <path strokeLinecap="round" strokeLinejoin="round" d="M14.3 3.8V8h4.2" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M8.2 12.1h7.1M8.2 15.4h7.1" />
        </svg>
      )
    case 'team':
      return (
        <svg {...sharedProps}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M8.1 10.6a2.9 2.9 0 1 0 0-5.8 2.9 2.9 0 0 0 0 5.8Z"
          />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M16.4 10.2a2.3 2.3 0 1 0 0-4.6 2.3 2.3 0 0 0 0 4.6Z"
          />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M4.4 18.8a4.6 4.6 0 0 1 7.4-2.8 4.6 4.6 0 0 1 7.8 2.8"
          />
        </svg>
      )
    case 'company':
      return (
        <svg {...sharedProps}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M4.4 20.2V5.6a1.6 1.6 0 0 1 1.6-1.6h8.3a1.6 1.6 0 0 1 1.6 1.6v14.6"
          />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M15.9 20.2V9.8h2.5A1.6 1.6 0 0 1 20 11.4v8.8"
          />
          <path strokeLinecap="round" strokeLinejoin="round" d="M8.1 8.3h3.8M8.1 11.6h3.8M8.1 14.9h3.8" />
        </svg>
      )
    case 'workspace':
      return (
        <svg {...sharedProps}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M4.4 20.2V5.6a1.6 1.6 0 0 1 1.6-1.6h8.3a1.6 1.6 0 0 1 1.6 1.6v14.6"
          />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M15.9 20.2V9.8h2.5A1.6 1.6 0 0 1 20 11.4v8.8"
          />
          <path strokeLinecap="round" strokeLinejoin="round" d="M8.1 8.3h3.8M8.1 11.6h3.8M8.1 14.9h3.8" />
        </svg>
      )
    case 'audit':
      return (
        <svg {...sharedProps}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 3.6 18.8 6v5.3c0 4.2-2.9 7.4-6.8 9.1-3.9-1.7-6.8-4.9-6.8-9.1V6L12 3.6Z"
          />
          <path strokeLinecap="round" strokeLinejoin="round" d="m9.1 12.4 1.9 1.9 4-4.2" />
        </svg>
      )
    case 'learning':
      return (
        <svg {...sharedProps}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M3.8 9.4 12 5l8.2 4.4L12 13.8 3.8 9.4Z"
          />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M6.8 11.2v4.3c0 1.8 2.3 3.3 5.2 3.3s5.2-1.5 5.2-3.3v-4.3"
          />
          <path strokeLinecap="round" strokeLinejoin="round" d="M20.2 9.6v4.2" />
        </svg>
      )
    case 'settings':
      return (
        <svg {...sharedProps}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 7h14" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 17h14" />
          <circle cx="9" cy="7" r="2.2" />
          <circle cx="15" cy="17" r="2.2" />
        </svg>
      )
    case 'admin':
      return (
        <svg {...sharedProps}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 3.6 18.8 6v5.3c0 4.2-2.9 7.4-6.8 9.1-3.9-1.7-6.8-4.9-6.8-9.1V6L12 3.6Z"
          />
          <rect x="9" y="11.4" width="6" height="5.2" rx="1.2" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M10.2 11.4V10a1.8 1.8 0 1 1 3.6 0v1.4" />
        </svg>
      )
    case 'signout':
      return (
        <svg {...sharedProps}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M10 5H6.6A1.6 1.6 0 0 0 5 6.6v10.8A1.6 1.6 0 0 0 6.6 19H10"
          />
          <path strokeLinecap="round" strokeLinejoin="round" d="M14 8.2 18.8 13 14 17.8" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M10.6 13h8" />
        </svg>
      )
    case 'menu':
      return (
        <svg {...sharedProps}>
          <path strokeLinecap="round" d="M4.5 7.5h15" />
          <path strokeLinecap="round" d="M4.5 12h15" />
          <path strokeLinecap="round" d="M4.5 16.5h15" />
        </svg>
      )
    case 'close':
      return (
        <svg {...sharedProps}>
          <path strokeLinecap="round" d="m6 6 12 12" />
          <path strokeLinecap="round" d="M18 6 6 18" />
        </svg>
      )
    case 'collapse':
      return (
        <svg {...sharedProps}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M14.8 6.6 9.4 12l5.4 5.4" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M19.2 6.6 13.8 12l5.4 5.4" />
        </svg>
      )
    case 'expand':
      return (
        <svg {...sharedProps}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9.2 6.6 14.6 12l-5.4 5.4" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M4.8 6.6 10.2 12l-5.4 5.4" />
        </svg>
      )
    case 'plus':
      return (
        <svg {...sharedProps}>
          <path strokeLinecap="round" d="M12 5.2v13.6" />
          <path strokeLinecap="round" d="M5.2 12h13.6" />
        </svg>
      )
    case 'search':
      return (
        <svg {...sharedProps}>
          <circle cx="11" cy="11" r="6.5" />
          <path strokeLinecap="round" d="m15.6 15.6 4.2 4.2" />
        </svg>
      )
    case 'bell':
      return (
        <svg {...sharedProps}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M13.7 21a1.9 1.9 0 0 1-3.4 0"
          />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9Z"
          />
        </svg>
      )
  }
}

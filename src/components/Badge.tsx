import React from 'react'
import type { Tone } from '../data'

interface BadgeProps {
  children: React.ReactNode
  tone?: Tone
}

export default function Badge({ children, tone = 'neutral' }: BadgeProps) {
  return <span className={`badge badge-${tone}`}>{children}</span>
}

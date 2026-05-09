import React from 'react'
import type { Tone } from '../data'

interface StatProps {
  label: string
  value: React.ReactNode
  detail: string
  tone?: Tone
}

export default function Stat({
  label,
  value,
  detail,
  tone = 'neutral',
}: StatProps) {
  return (
    <div className={`stat stat-${tone}`}>
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
      <p className="stat-detail">{detail}</p>
    </div>
  )
}

import React from 'react'

interface ProgressBarProps {
  value: number
  label?: string
}

export default function ProgressBar({ value, label }: ProgressBarProps) {
  return (
    <div className="progress-block">
      <div className="progress-meta">
        <span>{label ?? 'Progress'}</span>
        <strong>{Math.round(value)}%</strong>
      </div>
      <div className="progress-track">
        <div className="progress-fill" style={{ width: `${Math.min(value, 100)}%` }} />
      </div>
    </div>
  )
}

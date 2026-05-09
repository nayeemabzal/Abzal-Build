import React from 'react'
import type { Phase } from '../data'
import Badge from './Badge'
import ProgressBar from './ProgressBar'
import { formatLongDate } from '../utils/format'

export default function PhaseList({ phases }: { phases: Phase[] }) {
  return (
    <div className="stack">
      {phases.map((phase) => (
        <div key={phase.name} className="list-row list-row-block">
          <div className="list-main">
            <div className="row-title">
              <strong>{phase.name}</strong>
              <Badge
                tone={
                  phase.status === 'Complete'
                    ? 'success'
                    : phase.status === 'In Progress'
                      ? 'info'
                      : 'neutral'
                }
              >
                {phase.status}
              </Badge>
            </div>
            <div className="list-kicker">
              {formatLongDate(phase.startDate)} to {formatLongDate(phase.targetDate)}
            </div>
            <p className="helper-text">{phase.notes}</p>
          </div>
          <div className="list-meta list-meta-wide">
            <ProgressBar
              label="Phase completion"
              value={
                phase.status === 'Complete' ? 100 : phase.status === 'In Progress' ? 58 : 0
              }
            />
            <span>{phase.taskCount} tasks</span>
            <span>{phase.uploadCount} uploads</span>
          </div>
        </div>
      ))}
    </div>
  )
}

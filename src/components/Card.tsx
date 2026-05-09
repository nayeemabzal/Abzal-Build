import React from 'react'

interface CardProps {
  title?: string
  subtitle?: string
  action?: React.ReactNode
  className?: string
  children: React.ReactNode
}

export default function Card({
  title,
  subtitle,
  action,
  className = '',
  children,
}: CardProps) {
  return (
    <section className={`card ${className}`}>
      {title || subtitle || action ? (
        <div className="card-header">
          <div className="card-header-copy">
            {title ? <h2 className="card-title">{title}</h2> : null}
            {subtitle ? <p className="card-subtitle">{subtitle}</p> : null}
          </div>
          {action ? <div className="card-header-action">{action}</div> : null}
        </div>
      ) : null}
      <div className="card-content">{children}</div>
    </section>
  )
}

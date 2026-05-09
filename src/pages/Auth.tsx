import React, { useState } from 'react'
import { Link } from 'react-router-dom'

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

type AuthMode = 'login' | 'signup' | 'forgot'

interface AuthFieldState {
  email: string
  password: string
  confirmPassword: string
  fullName: string
  companyName: string
  phone: string
  agreedToTerms: boolean
}

const INITIAL_FIELDS: AuthFieldState = {
  email: '',
  password: '',
  confirmPassword: '',
  fullName: '',
  companyName: '',
  phone: '',
  agreedToTerms: false,
}

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

function getAuthTitle(mode: AuthMode): string {
  switch (mode) {
    case 'login':
      return 'Sign in to Build'
    case 'signup':
      return 'Create your account'
    case 'forgot':
      return 'Reset your password'
  }
}

function getAuthSubtitle(mode: AuthMode): string {
  switch (mode) {
    case 'login':
      return 'Enter your credentials to access your workspace.'
    case 'signup':
      return 'Set up your account and start managing projects in minutes.'
    case 'forgot':
      return 'Enter your email and we\'ll send you a password reset link.'
  }
}

/* ------------------------------------------------------------------ */
/*  Component                                                          */
/* ------------------------------------------------------------------ */

export default function Auth() {
  const [mode, setMode] = useState<AuthMode>('login')
  const [fields, setFields] = useState<AuthFieldState>({ ...INITIAL_FIELDS })
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function set(key: keyof AuthFieldState, value: string | boolean) {
    setFields((prev) => ({ ...prev, [key]: value }))
    if (error) setError(null)
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    setError(null)

    // Basic validation
    if (!fields.email.trim()) {
      setError('Email is required.')
      return
    }

    if (mode !== 'forgot' && !fields.password.trim()) {
      setError('Password is required.')
      return
    }

    if (mode === 'signup') {
      if (!fields.fullName.trim()) {
        setError('Full name is required.')
        return
      }
      if (fields.password.length < 8) {
        setError('Password must be at least 8 characters.')
        return
      }
      if (fields.password !== fields.confirmPassword) {
        setError('Passwords do not match.')
        return
      }
      if (!fields.agreedToTerms) {
        setError('You must agree to the terms to continue.')
        return
      }
    }

    // Simulate submission
    setSubmitting(true)
    setTimeout(() => {
      setSubmitting(false)
      if (mode === 'forgot') {
        setSubmitted(true)
      } else {
        // In a real app this would call supabase.auth.signInWithPassword or signUp
        setSubmitted(true)
      }
    }, 1200)
  }

  function switchMode(next: AuthMode) {
    setMode(next)
    setFields({ ...INITIAL_FIELDS })
    setError(null)
    setSubmitted(false)
  }

  return (
    <div className="auth-page">
      <div className="auth-container">
        {/* Brand header */}
        <div className="auth-brand">
          <div className="auth-logo">
            <span className="auth-logo-icon">B</span>
            <strong>Abzal Build</strong>
          </div>
          <span className="auth-brand-tagline">Construction management, simplified</span>
        </div>

        {/* Auth card */}
        <div className="auth-card">
          <div className="auth-card-header">
            <h1 className="auth-card-title">{getAuthTitle(mode)}</h1>
            <p className="auth-card-subtitle">{getAuthSubtitle(mode)}</p>
          </div>

          {submitted && mode === 'forgot' ? (
            <div className="auth-success">
              <span className="auth-success-icon">✓</span>
              <strong>Check your email</strong>
              <p>
                If an account exists for <strong>{fields.email}</strong>, we sent a password reset
                link. Check your inbox and spam folder.
              </p>
              <button className="button" type="button" onClick={() => switchMode('login')}>
                Back to Sign In
              </button>
            </div>
          ) : submitted && mode === 'signup' ? (
            <div className="auth-success">
              <span className="auth-success-icon">✓</span>
              <strong>Account created</strong>
              <p>
                Welcome, <strong>{fields.fullName}</strong>. Your workspace is being provisioned.
                You'll be redirected to the onboarding guide in a moment.
              </p>
              <Link className="button" to="/get-started">
                Get Started
              </Link>
            </div>
          ) : submitted && mode === 'login' ? (
            <div className="auth-success">
              <span className="auth-success-icon">✓</span>
              <strong>Signed in</strong>
              <p>Loading your workspace...</p>
              <Link className="button" to="/">
                Go to Dashboard
              </Link>
            </div>
          ) : (
            <form className="auth-form" onSubmit={handleSubmit}>
              {error ? <div className="auth-error">{error}</div> : null}

              {mode === 'signup' ? (
                <div className="auth-field">
                  <label className="auth-label" htmlFor="auth-fullname">
                    Full Name
                  </label>
                  <input
                    id="auth-fullname"
                    className="auth-input"
                    type="text"
                    placeholder="Jane Smith"
                    value={fields.fullName}
                    onChange={(event) => set('fullName', event.target.value)}
                    autoComplete="name"
                  />
                </div>
              ) : null}

              <div className="auth-field">
                <label className="auth-label" htmlFor="auth-email">
                  Email
                </label>
                <input
                  id="auth-email"
                  className="auth-input"
                  type="email"
                  placeholder="you@company.com"
                  value={fields.email}
                  onChange={(event) => set('email', event.target.value)}
                  autoComplete="email"
                  autoFocus
                />
              </div>

              {mode !== 'forgot' ? (
                <div className="auth-field">
                  <label className="auth-label" htmlFor="auth-password">
                    Password
                  </label>
                  <input
                    id="auth-password"
                    className="auth-input"
                    type="password"
                    placeholder={mode === 'signup' ? 'At least 8 characters' : 'Your password'}
                    value={fields.password}
                    onChange={(event) => set('password', event.target.value)}
                    autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                  />
                </div>
              ) : null}

              {mode === 'signup' ? (
                <>
                  <div className="auth-field">
                    <label className="auth-label" htmlFor="auth-confirm-password">
                      Confirm Password
                    </label>
                    <input
                      id="auth-confirm-password"
                      className="auth-input"
                      type="password"
                      placeholder="Re-enter your password"
                      value={fields.confirmPassword}
                      onChange={(event) => set('confirmPassword', event.target.value)}
                      autoComplete="new-password"
                    />
                  </div>
                  <div className="auth-field">
                    <label className="auth-label" htmlFor="auth-company">
                      Company Name <span className="auth-optional">(optional)</span>
                    </label>
                    <input
                      id="auth-company"
                      className="auth-input"
                      type="text"
                      placeholder="Your company or trade name"
                      value={fields.companyName}
                      onChange={(event) => set('companyName', event.target.value)}
                      autoComplete="organization"
                    />
                  </div>
                  <div className="auth-field">
                    <label className="auth-label" htmlFor="auth-phone">
                      Phone <span className="auth-optional">(optional)</span>
                    </label>
                    <input
                      id="auth-phone"
                      className="auth-input"
                      type="tel"
                      placeholder="(555) 123-4567"
                      value={fields.phone}
                      onChange={(event) => set('phone', event.target.value)}
                      autoComplete="tel"
                    />
                  </div>
                  <label className="auth-checkbox-row">
                    <input
                      type="checkbox"
                      checked={fields.agreedToTerms}
                      onChange={(event) => set('agreedToTerms', event.target.checked)}
                    />
                    <span>
                      I agree to the{' '}
                      <a href="/pricing" target="_blank" rel="noopener noreferrer">
                        Terms of Service
                      </a>{' '}
                      and{' '}
                      <a href="/pricing" target="_blank" rel="noopener noreferrer">
                        Privacy Policy
                      </a>
                    </span>
                  </label>
                </>
              ) : null}

              {mode === 'login' ? (
                <div className="auth-field-actions">
                  <button
                    className="auth-link-button"
                    type="button"
                    onClick={() => switchMode('forgot')}
                  >
                    Forgot your password?
                  </button>
                </div>
              ) : null}

              <button className="button auth-submit" type="submit" disabled={submitting}>
                {submitting
                  ? 'Processing...'
                  : mode === 'login'
                    ? 'Sign In'
                    : mode === 'signup'
                      ? 'Create Account'
                      : 'Send Reset Link'}
              </button>

              {/* Divider */}
              <div className="auth-divider">
                <span>or</span>
              </div>

              {/* Social auth placeholder */}
              <button className="button button-secondary auth-social" type="button" disabled>
                Continue with Google
              </button>
            </form>
          )}

          {/* Mode switcher */}
          <div className="auth-footer">
            {mode === 'login' ? (
              <span>
                Don&apos;t have an account?{' '}
                <button className="auth-link-button" type="button" onClick={() => switchMode('signup')}>
                  Sign up
                </button>
              </span>
            ) : mode === 'signup' ? (
              <span>
                Already have an account?{' '}
                <button className="auth-link-button" type="button" onClick={() => switchMode('login')}>
                  Sign in
                </button>
              </span>
            ) : (
              <span>
                Remember your password?{' '}
                <button className="auth-link-button" type="button" onClick={() => switchMode('login')}>
                  Sign in
                </button>
              </span>
            )}
          </div>
        </div>

        {/* Bottom links */}
        <div className="auth-bottom">
          <Link to="/pricing">Plans &amp; Pricing</Link>
          <Link to="/demo">See Demo</Link>
          <Link to="/get-started">Get Started Guide</Link>
        </div>
      </div>
    </div>
  )
}

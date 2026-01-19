'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import { Eye, EyeOff, AlertCircle, CheckCircle2, Loader2 } from 'lucide-react'
import { supabase } from '@/lib/supabase'

type FieldErrors = Partial<{
  email: string
  password: string
  confirmPassword: string
  general: string
}>

function isValidEmail(email: string) {
  // Basit ama yeterli email kontrolü
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

function getPasswordHint(password: string) {
  const hasMin = password.length >= 8
  const hasUpper = /[A-Z]/.test(password)
  const hasLower = /[a-z]/.test(password)
  const hasNum = /[0-9]/.test(password)

  const score = [hasMin, hasUpper, hasLower, hasNum].filter(Boolean).length

  return { hasMin, hasUpper, hasLower, hasNum, score }
}

export default function RegisterPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const [showPw, setShowPw] = useState(false)
  const [showPw2, setShowPw2] = useState(false)

  const [touched, setTouched] = useState<{ [k: string]: boolean }>({})
  const [errors, setErrors] = useState<FieldErrors>({})
  const [loading, setLoading] = useState(false)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)

  const pwHint = useMemo(() => getPasswordHint(password), [password])

  const validate = (): FieldErrors => {
    const e: FieldErrors = {}

    if (!email.trim()) e.email = 'Email is required.'
    else if (!isValidEmail(email.trim())) e.email = 'Please enter a valid email address.'

    if (!password) e.password = 'Password is required.'
    else if (password.length < 8) e.password = 'Password must be at least 8 characters.'

    if (!confirmPassword) e.confirmPassword = 'Please confirm your password.'
    else if (confirmPassword !== password) e.confirmPassword = "Passwords don't match."

    return e
  }

  const onSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault()
    setSuccessMsg(null)

    const e = validate()
    setErrors(e)
    setTouched({ email: true, password: true, confirmPassword: true })

    if (Object.keys(e).length > 0) return

    try {
      setLoading(true)
      setErrors({})

      const { error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        // options: { emailRedirectTo: `${location.origin}/auth/callback` },
      })

      if (error) {
        setErrors({ general: error.message })
        return
      }

      setSuccessMsg(
        'Account created! Please check your email to verify your account.'
      )
      setEmail('')
      setPassword('')
      setConfirmPassword('')
      setTouched({})
    } finally {
      setLoading(false)
    }
  }

  const fieldError = (name: keyof FieldErrors) => {
    if (!touched[name]) return ''
    return errors[name] || ''
  }

  return (
    <div className="min-h-screen bg-black flex items-center justify-center px-4">
      <div className="w-full max-w-md rounded-2xl bg-white shadow-xl border border-white/10">
        <div className="p-6 sm:p-8">
          <h1 className="text-2xl font-bold text-gray-900">Create account</h1>
          <p className="mt-1 text-sm text-gray-600">
            Sign up with your email and password.
          </p>

          {/* General alert */}
          {errors.general ? (
            <div className="mt-4 flex gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              <AlertCircle className="h-5 w-5 mt-0.5" />
              <div>{errors.general}</div>
            </div>
          ) : null}

          {successMsg ? (
            <div className="mt-4 flex gap-2 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
              <CheckCircle2 className="h-5 w-5 mt-0.5" />
              <div>{successMsg}</div>
            </div>
          ) : null}

          <form onSubmit={onSubmit} className="mt-6 space-y-4">
            {/* Email */}
            <div>
              <label className="text-sm font-medium text-gray-800">Email</label>
              <input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onBlur={() => setTouched((t) => ({ ...t, email: true }))}
                type="email"
                placeholder="you@example.com"
                className={[
                  'mt-1 w-full rounded-lg border px-3 py-2 text-sm outline-none',
                  fieldError('email')
                    ? 'border-red-300 focus:border-red-500'
                    : 'border-gray-200 focus:border-gray-900',
                ].join(' ')}
              />
              {fieldError('email') ? (
                <p className="mt-1 text-xs text-red-600">{fieldError('email')}</p>
              ) : null}
            </div>

            {/* Password */}
            <div>
              <label className="text-sm font-medium text-gray-800">Password</label>

              <div
                className={[
                  'mt-1 flex items-center rounded-lg border px-3',
                  fieldError('password')
                    ? 'border-red-300 focus-within:border-red-500'
                    : 'border-gray-200 focus-within:border-gray-900',
                ].join(' ')}
              >
                <input
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onBlur={() => setTouched((t) => ({ ...t, password: true }))}
                  type={showPw ? 'text' : 'password'}
                  placeholder="••••••••"
                  className="w-full py-2 text-sm outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  className="p-1 text-gray-500 hover:text-gray-800"
                  aria-label={showPw ? 'Hide password' : 'Show password'}
                >
                  {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>

              {fieldError('password') ? (
                <p className="mt-1 text-xs text-red-600">{fieldError('password')}</p>
              ) : null}

              {/* Password rules (nice UI) */}
              <div className="mt-2 rounded-lg bg-gray-50 border border-gray-200 p-3">
                <p className="text-xs font-medium text-gray-700 mb-2">Password should include:</p>
                <ul className="space-y-1 text-xs">
                  <Rule ok={pwHint.hasMin} text="At least 8 characters" />
                  <Rule ok={pwHint.hasUpper} text="One uppercase letter" />
                  <Rule ok={pwHint.hasLower} text="One lowercase letter" />
                  <Rule ok={pwHint.hasNum} text="One number" />
                </ul>
              </div>
            </div>

            {/* Confirm password */}
            <div>
              <label className="text-sm font-medium text-gray-800">
                Confirm password
              </label>

              <div
                className={[
                  'mt-1 flex items-center rounded-lg border px-3',
                  fieldError('confirmPassword')
                    ? 'border-red-300 focus-within:border-red-500'
                    : 'border-gray-200 focus-within:border-gray-900',
                ].join(' ')}
              >
                <input
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  onBlur={() =>
                    setTouched((t) => ({ ...t, confirmPassword: true }))
                  }
                  type={showPw2 ? 'text' : 'password'}
                  placeholder="••••••••"
                  className="w-full py-2 text-sm outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPw2((v) => !v)}
                  className="p-1 text-gray-500 hover:text-gray-800"
                  aria-label={showPw2 ? 'Hide password' : 'Show password'}
                >
                  {showPw2 ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>

              {fieldError('confirmPassword') ? (
                <p className="mt-1 text-xs text-red-600">
                  {fieldError('confirmPassword')}
                </p>
              ) : null}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-gray-900 py-2.5 text-sm font-semibold text-white hover:bg-gray-800 disabled:opacity-60 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Creating...
                </>
              ) : (
                'Create account'
              )}
            </button>

            <p className="text-center text-sm text-gray-600">
              or{' '}
              <Link href="/login" className="font-semibold text-gray-900 hover:underline">
                Log in
              </Link>
            </p>
          </form>
        </div>
      </div>
    </div>
  )
}

function Rule({ ok, text }: { ok: boolean; text: string }) {
  return (
    <li className="flex items-center gap-2">
      <span
        className={[
          'inline-flex h-4 w-4 items-center justify-center rounded-full border',
          ok ? 'border-green-300 bg-green-50 text-green-700' : 'border-gray-200 bg-white text-gray-400',
        ].join(' ')}
      >
        {ok ? '✓' : '•'}
      </span>
      <span className={ok ? 'text-gray-800' : 'text-gray-500'}>{text}</span>
    </li>
  )
}

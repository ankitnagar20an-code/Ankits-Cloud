'use client'

import { useState } from 'react'
import { signIn } from 'next-auth/react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/Button'

export function LoginForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const callbackUrl = searchParams.get('callbackUrl') ?? '/dashboard'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!email || !password) {
      setError('Please enter your email and password.')
      return
    }
    setError(null)
    setLoading(true)

    const result = await signIn('credentials', {
      email: email.trim(),
      password,
      redirect: false,
    })

    setLoading(false)

    if (result?.error) {
      setError('Invalid email or password. Please try again.')
    } else {
      router.push(callbackUrl)
      router.refresh()
    }
  }

  return (
    <div className="min-h-screen bg-nearBlack flex flex-col items-center justify-center px-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <Link href="/" className="flex items-center justify-center mb-10 text-2xl font-bold text-white">
          Luma<span className="text-amber">.</span>
        </Link>

        <div className="bg-charcoal rounded p-8">
          <h1 className="text-xl font-bold text-white mb-1">Client Portal</h1>
          <p className="text-sm text-muted mb-8">Sign in to access your dashboard.</p>

          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            {/* Email */}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="login-email" className="text-sm font-semibold text-white">
                Email <span className="text-amber" aria-hidden="true">*</span>
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                placeholder="you@company.com"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-12 px-4 rounded bg-charcoal text-white placeholder-muted text-base border border-charcoal focus:border-amber focus:outline-none transition-colors duration-200"
              />
            </div>

            {/* Password */}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="login-password" className="text-sm font-semibold text-white">
                Password <span className="text-amber" aria-hidden="true">*</span>
              </label>
              <input
                id="login-password"
                type="password"
                autoComplete="current-password"
                placeholder="••••••••"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-12 px-4 rounded bg-charcoal text-white placeholder-muted text-base border border-charcoal focus:border-amber focus:outline-none transition-colors duration-200"
              />
            </div>

            {error && (
              <p role="alert" aria-live="assertive" className="text-sm text-error">
                {error}
              </p>
            )}

            <Button
              type="submit"
              loading={loading}
              className="w-full justify-center"
            >
              Sign In
            </Button>
          </form>

          <div className="mt-8 pt-6 border-t border-nearBlack">
            <p className="text-xs text-muted text-center">
              Not a client yet?{' '}
              <Link href="/contact" className="text-amber hover:text-amber-light transition-colors">
                Start with a Diagnosis
              </Link>
            </p>
          </div>
        </div>

        {/* Demo credentials — click to fill */}
        <div className="mt-4 p-4 bg-charcoal/50 rounded text-xs text-muted text-center space-y-2">
          <p className="font-semibold text-white">Demo credentials</p>
          <button
            type="button"
            onClick={() => { setEmail('rohan@democlient.com'); setPassword('LumaDemo2026!') }}
            className="block w-full text-left hover:text-amber transition-colors px-2 py-1 rounded"
          >
            rohan@democlient.com / LumaDemo2026!
          </button>
          <button
            type="button"
            onClick={() => { setEmail('priya@nexusops.in'); setPassword('FounderPass99!') }}
            className="block w-full text-left hover:text-amber transition-colors px-2 py-1 rounded"
          >
            priya@nexusops.in / FounderPass99!
          </button>
        </div>
      </div>
    </div>
  )
}

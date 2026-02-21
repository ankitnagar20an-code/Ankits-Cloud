'use client'

import { useState } from 'react'
import { signIn } from 'next-auth/react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'

export function LoginForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const callbackUrl = searchParams.get('callbackUrl') ?? '/dashboard'
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    setLoading(true)

    const formData = new FormData(e.currentTarget)
    const email = formData.get('email') as string
    const password = formData.get('password') as string

    const result = await signIn('credentials', {
      email,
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
            <Input
              label="Email"
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="you@company.com"
            />
            <Input
              label="Password"
              name="password"
              type="password"
              required
              autoComplete="current-password"
              placeholder="••••••••"
            />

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

        {/* Demo credentials hint */}
        <div className="mt-4 p-4 bg-charcoal/50 rounded text-xs text-muted text-center">
          <p className="font-semibold text-white mb-1">Demo credentials</p>
          <p>rohan@democlient.com / LumaDemo2026!</p>
          <p>priya@nexusops.in / FounderPass99!</p>
        </div>
      </div>
    </div>
  )
}

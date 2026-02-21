'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { changePasswordSchema, type ChangePasswordData } from '@/lib/validations/client'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { signOut } from 'next-auth/react'

interface SettingsFormProps {
  clientId: string
}

export function SettingsForm({ clientId }: SettingsFormProps) {
  const [saved, setSaved] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordData>({
    resolver: zodResolver(changePasswordSchema),
  })

  async function onSubmit(data: ChangePasswordData) {
    setServerError(null)
    setSaved(false)
    try {
      const res = await fetch('/api/dashboard/password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clientId, ...data }),
      })
      if (!res.ok) {
        const json = await res.json().catch(() => ({}))
        throw new Error(json.error ?? 'Password change failed.')
      }
      setSaved(true)
      reset()
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Failed to change password.')
    }
  }

  return (
    <div className="space-y-8">
      {/* Password change */}
      <form onSubmit={handleSubmit(onSubmit)} className="bg-charcoal rounded p-8 space-y-5" noValidate>
        <h2 className="text-base font-bold text-white mb-1">Change Password</h2>
        <p className="text-xs text-muted mb-5">Use a strong password of at least 8 characters.</p>

        <Input
          label="Current password"
          type="password"
          required
          autoComplete="current-password"
          {...register('currentPassword')}
          error={errors.currentPassword?.message}
        />
        <Input
          label="New password"
          type="password"
          required
          autoComplete="new-password"
          {...register('newPassword')}
          error={errors.newPassword?.message}
        />
        <Input
          label="Confirm new password"
          type="password"
          required
          autoComplete="new-password"
          {...register('confirmPassword')}
          error={errors.confirmPassword?.message}
        />

        {serverError && (
          <p role="alert" aria-live="assertive" className="text-sm text-error">{serverError}</p>
        )}
        {saved && (
          <p role="status" aria-live="polite" className="text-sm text-green-400">✓ Password changed successfully.</p>
        )}

        <Button type="submit" loading={isSubmitting}>
          {isSubmitting ? 'Saving...' : 'Change password'}
        </Button>
      </form>

      {/* Sign out */}
      <div className="bg-charcoal rounded p-8">
        <h2 className="text-base font-bold text-white mb-2">Sign Out</h2>
        <p className="text-xs text-muted mb-5">Sign out of your portal session on this device.</p>
        <Button
          type="button"
          variant="muted"
          onClick={() => signOut({ callbackUrl: '/' })}
        >
          Sign out
        </Button>
      </div>
    </div>
  )
}

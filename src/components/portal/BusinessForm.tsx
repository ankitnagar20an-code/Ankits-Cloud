'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { businessProfileSchema, type BusinessProfile } from '@/lib/validations/client'
import { Input, Select, Textarea } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'

const teamSizeOptions = [
  { value: '1–10', label: '1–10' },
  { value: '11–50', label: '11–50' },
  { value: '51–200', label: '51–200' },
  { value: '201–500', label: '201–500' },
  { value: '500+', label: '500+' },
]

const revenueOptions = [
  { value: 'Under ₹50L', label: 'Under ₹50L' },
  { value: '₹50L–1Cr', label: '₹50L – ₹1Cr' },
  { value: '₹1–5Cr', label: '₹1Cr – ₹5Cr' },
  { value: '₹5–20Cr', label: '₹5Cr – ₹20Cr' },
  { value: '₹20Cr+', label: '₹20Cr+' },
]

interface BusinessFormProps {
  clientId: string
  initialData?: Partial<BusinessProfile>
}

export function BusinessForm({ clientId, initialData }: BusinessFormProps) {
  const [saved, setSaved] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<BusinessProfile>({
    resolver: zodResolver(businessProfileSchema),
    defaultValues: {
      clientId,
      companyName: initialData?.companyName ?? '',
      website: initialData?.website ?? '',
      industry: initialData?.industry ?? '',
      teamSize: initialData?.teamSize ?? '',
      currentRevenue: initialData?.currentRevenue ?? '',
      primaryGoal: initialData?.primaryGoal ?? '',
      updatedAt: initialData?.updatedAt ?? '',
    },
  })

  async function onSubmit(data: BusinessProfile) {
    setServerError(null)
    setSaved(false)
    try {
      const res = await fetch('/api/dashboard/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      if (!res.ok) {
        const json = await res.json().catch(() => ({}))
        throw new Error(json.error ?? 'Save failed. Please try again.')
      }
      setSaved(true)
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Save failed.')
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 bg-charcoal rounded p-8" noValidate>
      <input type="hidden" {...register('clientId')} />
      <input type="hidden" {...register('updatedAt')} />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <Input
          label="Company name"
          required
          {...register('companyName')}
          error={errors.companyName?.message}
        />
        <Input
          label="Website"
          type="url"
          {...register('website')}
          error={errors.website?.message}
        />
      </div>

      <Input
        label="Industry"
        required
        placeholder="e.g. B2B SaaS, Logistics, Fintech"
        {...register('industry')}
        error={errors.industry?.message}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <Select
          label="Team size"
          required
          placeholder="Select..."
          options={teamSizeOptions}
          {...register('teamSize')}
          error={errors.teamSize?.message}
        />
        <Select
          label="Current revenue"
          required
          placeholder="Select..."
          options={revenueOptions}
          {...register('currentRevenue')}
          error={errors.currentRevenue?.message}
        />
      </div>

      <Textarea
        label="Primary goal"
        required
        rows={4}
        placeholder="What's the one thing you most want to achieve in the next 6 months?"
        {...register('primaryGoal')}
        error={errors.primaryGoal?.message}
      />

      {serverError && (
        <p role="alert" aria-live="assertive" className="text-sm text-error">{serverError}</p>
      )}

      {saved && (
        <p role="status" aria-live="polite" className="text-sm text-green-400">
          ✓ Profile saved successfully.
        </p>
      )}

      <Button
        type="submit"
        loading={isSubmitting}
        disabled={!isDirty}
      >
        {isSubmitting ? 'Saving...' : 'Save changes'}
      </Button>
    </form>
  )
}

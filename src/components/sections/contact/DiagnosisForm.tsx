'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { diagnosisFormSchema, type DiagnosisFormData } from '@/lib/validations/contact'
import { Input, Select, Textarea } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'

const revenueOptions = [
  { value: 'Under ₹50L', label: 'Under ₹50L' },
  { value: '₹50L–1Cr', label: '₹50L – ₹1Cr' },
  { value: '₹1–5Cr', label: '₹1Cr – ₹5Cr' },
  { value: '₹5–20Cr', label: '₹5Cr – ₹20Cr' },
  { value: '₹20Cr+', label: '₹20Cr+' },
]

export function DiagnosisForm() {
  const [submitted, setSubmitted] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<DiagnosisFormData>({
    resolver: zodResolver(diagnosisFormSchema),
  })

  async function onSubmit(data: DiagnosisFormData) {
    setServerError(null)
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      if (!res.ok) {
        const json = await res.json().catch(() => ({}))
        throw new Error(json.error ?? 'Something went wrong. Please try again.')
      }
      setSubmitted(true)
      reset()
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Something went wrong.')
    }
  }

  if (submitted) {
    return (
      <div
        role="alert"
        aria-live="polite"
        className="bg-charcoal rounded p-10 text-center animate-fade-in"
      >
        <div className="w-14 h-14 rounded-full bg-amber/10 flex items-center justify-center mx-auto mb-5">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#FCA311" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-7 h-7" aria-hidden="true">
            <polyline points="20 6 9 17 4 12" />
          </svg>
        </div>
        <h2 className="text-xl font-bold text-white mb-3">We've received your submission.</h2>
        <p className="text-muted text-sm leading-relaxed max-w-sm mx-auto">
          We'll review it personally and get back to you within 48 hours. Keep an eye on your inbox.
        </p>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6" aria-label="Growth Diagnosis form">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <Input
          label="Your name"
          required
          autoComplete="name"
          placeholder="Priya Sharma"
          {...register('name')}
          error={errors.name?.message}
        />
        <Input
          label="Company"
          required
          autoComplete="organization"
          placeholder="Acme Technologies"
          {...register('company')}
          error={errors.company?.message}
        />
      </div>

      <Input
        label="Website"
        type="url"
        autoComplete="url"
        placeholder="https://yourcompany.com"
        hint="Optional — helps us do our homework before the call."
        {...register('website')}
        error={errors.website?.message}
      />

      <Textarea
        label="What you sell"
        required
        rows={2}
        placeholder="B2B SaaS for HR teams in manufacturing companies."
        {...register('whatYouSell')}
        error={errors.whatYouSell?.message}
      />

      <Select
        label="Monthly revenue range"
        required
        placeholder="Select a range..."
        options={revenueOptions}
        {...register('revenueRange')}
        error={errors.revenueRange?.message}
      />

      <Textarea
        label="Main growth problem"
        required
        rows={3}
        placeholder="In one line — what's the single biggest thing holding your growth back right now?"
        {...register('mainProblem')}
        error={errors.mainProblem?.message}
      />

      <Input
        label="Primary channel today"
        required
        placeholder="e.g. Referrals, Google Ads, LinkedIn outbound"
        {...register('primaryChannel')}
        error={errors.primaryChannel?.message}
      />

      <Input
        label="Your email"
        type="email"
        required
        autoComplete="email"
        placeholder="you@company.com"
        {...register('email')}
        error={errors.email?.message}
      />

      {serverError && (
        <p role="alert" aria-live="assertive" className="text-sm text-error">
          {serverError}
        </p>
      )}

      <Button
        type="submit"
        loading={isSubmitting}
        className="w-full sm:w-auto"
      >
        {isSubmitting ? 'Submitting...' : 'Submit Diagnosis →'}
      </Button>

      <p className="text-xs text-muted">
        <span className="text-amber">*</span> Required fields. We read every submission personally.
      </p>
    </form>
  )
}

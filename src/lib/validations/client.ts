import { z } from 'zod'

export const clientSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string().email(),
  hashedPassword: z.string(),
  plan: z.enum(['diagnosis', 'systems-build', 'ongoing-partner']),
  createdAt: z.string(),
})

export const businessProfileSchema = z.object({
  clientId: z.string(),
  companyName: z.string().min(1, 'Company name is required'),
  website: z.string().optional(),
  industry: z.string().min(1, 'Industry is required'),
  teamSize: z.string().min(1, 'Team size is required'),
  currentRevenue: z.string().min(1, 'Current revenue is required'),
  primaryGoal: z.string().min(5, 'Please describe your primary goal').max(500),
  updatedAt: z.string(),
})

export const metricsPointSchema = z.object({
  date: z.string(),
  leads: z.number(),
  qualified: z.number(),
  pipeline: z.number(),
  closed: z.number(),
})

export const metricsSchema = z.object({
  clientId: z.string(),
  dataPoints: z.array(metricsPointSchema),
  updatedAt: z.string(),
})

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z.string().min(8, 'New password must be at least 8 characters'),
    confirmPassword: z.string().min(1, 'Please confirm your new password'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })

export type Client = z.infer<typeof clientSchema>
export type BusinessProfile = z.infer<typeof businessProfileSchema>
export type MetricsPoint = z.infer<typeof metricsPointSchema>
export type Metrics = z.infer<typeof metricsSchema>
export type ChangePasswordData = z.infer<typeof changePasswordSchema>

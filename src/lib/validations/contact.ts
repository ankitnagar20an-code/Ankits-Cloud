import { z } from 'zod'

export const diagnosisFormSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100),
  company: z.string().min(1, 'Company name is required').max(100),
  website: z
    .string()
    .optional()
    .refine(
      (val) => !val || /^https?:\/\/.+\..+/.test(val),
      'Please enter a valid URL (e.g. https://yoursite.com)'
    ),
  whatYouSell: z.string().min(5, 'Please describe what you sell').max(200),
  revenueRange: z.enum(
    ['Under ₹50L', '₹50L–1Cr', '₹1–5Cr', '₹5–20Cr', '₹20Cr+'],
    { required_error: 'Please select a revenue range' }
  ),
  mainProblem: z.string().min(10, 'Please describe your main problem in a bit more detail').max(500),
  primaryChannel: z.string().min(2, 'Please enter your primary channel').max(100),
  email: z.string().email('Please enter a valid email address'),
})

export type DiagnosisFormData = z.infer<typeof diagnosisFormSchema>

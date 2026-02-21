import type { Client, BusinessProfile, Metrics } from '@/lib/validations/client'
import type { DiagnosisFormData } from '@/lib/validations/contact'

export interface Lead extends DiagnosisFormData {
  id: string
  createdAt: string
}

export interface IDataAdapter {
  getClientByEmail(email: string): Promise<Client | null>
  getClientById(id: string): Promise<Client | null>
  getMetrics(clientId: string): Promise<Metrics | null>
  getBusinessProfile(clientId: string): Promise<BusinessProfile | null>
  updateBusinessProfile(clientId: string, data: Partial<BusinessProfile>): Promise<void>
  updatePassword(clientId: string, hashedPassword: string): Promise<void>
  createLead(data: DiagnosisFormData): Promise<Lead>
}

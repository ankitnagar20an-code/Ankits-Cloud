import fs from 'fs'
import path from 'path'
import { v4 as uuidv4 } from 'uuid'
import type { IDataAdapter, Lead } from './adapter'
import type { Client, BusinessProfile, Metrics } from '@/lib/validations/client'
import type { DiagnosisFormData } from '@/lib/validations/contact'

const DATA_DIR = path.join(process.cwd(), 'src', 'data', 'seed')

function readJson<T>(filename: string): T {
  const filepath = path.join(DATA_DIR, filename)
  const raw = fs.readFileSync(filepath, 'utf-8')
  return JSON.parse(raw) as T
}

function writeJson<T>(filename: string, data: T): void {
  const filepath = path.join(DATA_DIR, filename)
  fs.writeFileSync(filepath, JSON.stringify(data, null, 2), 'utf-8')
}

export class LocalAdapter implements IDataAdapter {
  async getClientByEmail(email: string): Promise<Client | null> {
    const clients = readJson<Client[]>('clients.json')
    return clients.find((c) => c.email === email) ?? null
  }

  async getClientById(id: string): Promise<Client | null> {
    const clients = readJson<Client[]>('clients.json')
    return clients.find((c) => c.id === id) ?? null
  }

  async getMetrics(clientId: string): Promise<Metrics | null> {
    const all = readJson<Metrics[]>('metrics.json')
    return all.find((m) => m.clientId === clientId) ?? null
  }

  async getBusinessProfile(clientId: string): Promise<BusinessProfile | null> {
    const all = readJson<BusinessProfile[]>('business.json')
    return all.find((b) => b.clientId === clientId) ?? null
  }

  async updateBusinessProfile(clientId: string, data: Partial<BusinessProfile>): Promise<void> {
    const all = readJson<BusinessProfile[]>('business.json')
    const idx = all.findIndex((b) => b.clientId === clientId)
    if (idx === -1) throw new Error(`Business profile not found for clientId: ${clientId}`)
    all[idx] = { ...all[idx], ...data, updatedAt: new Date().toISOString() }
    writeJson('business.json', all)
  }

  async updatePassword(clientId: string, hashedPassword: string): Promise<void> {
    const clients = readJson<Client[]>('clients.json')
    const idx = clients.findIndex((c) => c.id === clientId)
    if (idx === -1) throw new Error(`Client not found: ${clientId}`)
    clients[idx].hashedPassword = hashedPassword
    writeJson('clients.json', clients)
  }

  async createLead(data: DiagnosisFormData): Promise<Lead> {
    const leads = readJson<Lead[]>('leads.json')
    const lead: Lead = { ...data, id: uuidv4(), createdAt: new Date().toISOString() }
    leads.push(lead)
    writeJson('leads.json', leads)
    return lead
  }
}

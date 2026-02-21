import { v4 as uuidv4 } from 'uuid'
import type { IDataAdapter, Lead } from './adapter'
import type { Client, BusinessProfile, Metrics } from '@/lib/validations/client'
import type { DiagnosisFormData } from '@/lib/validations/contact'

const BASE = 'https://api.github.com'

interface GitHubAdapterConfig {
  token: string
  owner: string
  repo: string
  branch: string
}

function getConfig(): GitHubAdapterConfig {
  const token = process.env.GITHUB_TOKEN
  const owner = process.env.GITHUB_OWNER
  const repo = process.env.GITHUB_REPO
  const branch = process.env.GITHUB_BRANCH ?? 'main'
  if (!token || !owner || !repo) {
    throw new Error('GitHub adapter requires GITHUB_TOKEN, GITHUB_OWNER, GITHUB_REPO env vars')
  }
  return { token, owner, repo, branch }
}

async function ghGet<T>(config: GitHubAdapterConfig, filePath: string): Promise<{ data: T; sha: string } | null> {
  const url = `${BASE}/repos/${config.owner}/${config.repo}/contents/${filePath}?ref=${config.branch}`
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${config.token}`, Accept: 'application/vnd.github.v3+json' },
  })
  if (res.status === 404) return null
  if (!res.ok) throw new Error(`GitHub GET ${filePath} failed: ${res.status}`)
  const json = await res.json()
  const content = Buffer.from(json.content, 'base64').toString('utf-8')
  return { data: JSON.parse(content) as T, sha: json.sha }
}

async function ghPut<T>(config: GitHubAdapterConfig, filePath: string, data: T, sha?: string): Promise<void> {
  const url = `${BASE}/repos/${config.owner}/${config.repo}/contents/${filePath}`
  const body = {
    message: `chore: update ${filePath}`,
    content: Buffer.from(JSON.stringify(data, null, 2)).toString('base64'),
    branch: config.branch,
    ...(sha ? { sha } : {}),
  }
  const res = await fetch(url, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${config.token}`,
      Accept: 'application/vnd.github.v3+json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  })
  if (!res.ok) throw new Error(`GitHub PUT ${filePath} failed: ${res.status}`)
}

export class GitHubAdapter implements IDataAdapter {
  private config = getConfig()

  async getClientByEmail(email: string): Promise<Client | null> {
    const result = await ghGet<Client[]>(this.config, 'data/clients.json')
    if (!result) return null
    return result.data.find((c) => c.email === email) ?? null
  }

  async getClientById(id: string): Promise<Client | null> {
    const result = await ghGet<Client[]>(this.config, 'data/clients.json')
    if (!result) return null
    return result.data.find((c) => c.id === id) ?? null
  }

  async getMetrics(clientId: string): Promise<Metrics | null> {
    const result = await ghGet<Metrics[]>(this.config, 'data/metrics.json')
    if (!result) return null
    return result.data.find((m) => m.clientId === clientId) ?? null
  }

  async getBusinessProfile(clientId: string): Promise<BusinessProfile | null> {
    const result = await ghGet<BusinessProfile[]>(this.config, 'data/business.json')
    if (!result) return null
    return result.data.find((b) => b.clientId === clientId) ?? null
  }

  async updateBusinessProfile(clientId: string, data: Partial<BusinessProfile>): Promise<void> {
    const result = await ghGet<BusinessProfile[]>(this.config, 'data/business.json')
    const all = result?.data ?? []
    const idx = all.findIndex((b) => b.clientId === clientId)
    if (idx === -1) throw new Error(`Business profile not found: ${clientId}`)
    all[idx] = { ...all[idx], ...data, updatedAt: new Date().toISOString() }
    await ghPut(this.config, 'data/business.json', all, result?.sha)
  }

  async updatePassword(clientId: string, hashedPassword: string): Promise<void> {
    const result = await ghGet<Client[]>(this.config, 'data/clients.json')
    const clients = result?.data ?? []
    const idx = clients.findIndex((c) => c.id === clientId)
    if (idx === -1) throw new Error(`Client not found: ${clientId}`)
    clients[idx].hashedPassword = hashedPassword
    await ghPut(this.config, 'data/clients.json', clients, result?.sha)
  }

  async createLead(data: DiagnosisFormData): Promise<Lead> {
    const result = await ghGet<Lead[]>(this.config, 'data/leads.json')
    const leads = result?.data ?? []
    const lead: Lead = { ...data, id: uuidv4(), createdAt: new Date().toISOString() }
    leads.push(lead)
    await ghPut(this.config, 'data/leads.json', leads, result?.sha)
    return lead
  }
}

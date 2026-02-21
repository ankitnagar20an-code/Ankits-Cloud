import type { IDataAdapter } from './adapter'

let adapter: IDataAdapter | null = null

export function getDataAdapter(): IDataAdapter {
  if (adapter) return adapter

  const provider = process.env.DATA_PROVIDER ?? 'local'

  if (provider === 'github') {
    // Dynamic import to avoid loading fs in github mode
    const { GitHubAdapter } = require('./githubAdapter')
    adapter = new GitHubAdapter()
  } else {
    const { LocalAdapter } = require('./localAdapter')
    adapter = new LocalAdapter()
  }

  return adapter!
}

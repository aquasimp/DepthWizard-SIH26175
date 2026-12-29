import { afterEach, describe, expect, it, vi } from 'vitest'
import { checkBackendHealth, getApiBase, setApiBase } from './utils/apiConfig'

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('Backend selection', () => {
  it('uses the browser engine without contacting a default remote server', async () => {
    vi.stubEnv('DEV', false)
    vi.stubEnv('VITE_API_BASE_URL', '')
    vi.stubEnv('VITE_API_URL', '')
    const request = vi.fn()
    vi.stubGlobal('fetch', request)
    expect(getApiBase()).toBe('')
    expect((await checkBackendHealth()).ok).toBe(false)
    expect(request).not.toHaveBeenCalled()
  })

  it('uses the Docker proxy unless a different endpoint is explicitly saved', () => {
    const saved = new Map<string, string>()
    vi.stubGlobal('window', { location: { origin: 'http://localhost:8080' } })
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => saved.get(key) ?? null,
      setItem: (key: string, value: string) => saved.set(key, value),
      removeItem: (key: string) => saved.delete(key),
    })
    vi.stubEnv('VITE_API_BASE_URL', 'same-origin')
    expect(getApiBase()).toBe('http://localhost:8080')
    setApiBase('https://api.example.org/')
    expect(getApiBase()).toBe('https://api.example.org')
    setApiBase('')
    expect(getApiBase()).toBe('http://localhost:8080')
  })
})

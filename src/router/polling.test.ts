import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import HttpUtils from '@/plugins/httputil'
import { clearAuthenticated, setAuthenticated } from '@/plugins/auth'
import Data from '@/store/modules/data'
import router, { startDataPolling, stopDataPolling } from './index'

vi.mock('@/plugins/httputil', () => ({
  default: {
    get: vi.fn(async () => ({ success: true, msg: '', obj: {} })),
    post: vi.fn(async () => ({ success: true, msg: '', obj: {} })),
  },
}))

vi.mock('notivue', () => ({
  push: { error: vi.fn(), success: vi.fn() },
}))

interface Deferred<T> {
  promise: Promise<T>
  resolve: (value: T) => void
}

function deferred<T>(): Deferred<T> {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((r) => { resolve = r })
  return { promise, resolve }
}

function setDocumentHidden(hidden: boolean) {
  Object.defineProperty(document, 'hidden', { configurable: true, value: hidden })
  document.dispatchEvent(new Event('visibilitychange'))
}

beforeEach(() => {
  vi.useFakeTimers()
  stopDataPolling()
  setActivePinia(createPinia())
  vi.mocked(HttpUtils.get).mockReset()
  localStorage.clear()
  Object.defineProperty(document, 'hidden', { configurable: true, value: false })
})

afterEach(() => {
  stopDataPolling()
  clearAuthenticated()
  vi.useRealTimers()
  vi.restoreAllMocks()
  Object.defineProperty(document, 'hidden', { configurable: true, value: false })
})

describe('Data().loadData() deduplication & reloadItems parsing', () => {
  it('deduplicates concurrent in-flight loadData calls', async () => {
    const req = deferred<{ success: boolean, msg: string, obj: Record<string, unknown> }>()
    vi.mocked(HttpUtils.get).mockReturnValueOnce(req.promise as never)

    const store = Data()
    const p1 = store.loadData()
    const p2 = store.loadData()
    expect(HttpUtils.get).toHaveBeenCalledTimes(1)

    req.resolve({ success: true, msg: '', obj: { maintenance: true } })
    await Promise.all([p1, p2])
    expect(store.maintenance).toBe(true)

    // Subsequent call after completion fires a fresh request
    vi.mocked(HttpUtils.get).mockResolvedValueOnce({ success: true, msg: '', obj: { maintenance: false } })
    await store.loadData()
    expect(HttpUtils.get).toHaveBeenCalledTimes(2)
    expect(store.maintenance).toBe(false)
  })

  it('drops empty reloadItems entries from localStorage', () => {
    localStorage.setItem('reloadItems', '')
    setActivePinia(createPinia())
    expect(Data().reloadItems).toEqual([])

    localStorage.setItem('reloadItems', 'g-cpu,,i-sys,')
    setActivePinia(createPinia())
    expect(Data().reloadItems).toEqual(['g-cpu', 'i-sys'])
  })
})

describe('router data polling controller', () => {
  it('pauses on document.hidden, refreshes on visible, and stops completely on /login', async () => {
    vi.mocked(HttpUtils.get).mockResolvedValue({ success: true, msg: '', obj: {} })

    startDataPolling()
    await flushPromises()
    expect(HttpUtils.get).toHaveBeenCalledTimes(1)

    // Chained 10s timeout fires once per 10s
    await vi.advanceTimersByTimeAsync(10000)
    await flushPromises()
    expect(HttpUtils.get).toHaveBeenCalledTimes(2)

    // Hidden tab pauses polling completely
    setDocumentHidden(true)
    await vi.advanceTimersByTimeAsync(30000)
    await flushPromises()
    expect(HttpUtils.get).toHaveBeenCalledTimes(2)

    // Returning to tab triggers an immediate refresh and resumes 10s chain
    setDocumentHidden(false)
    await flushPromises()
    expect(HttpUtils.get).toHaveBeenCalledTimes(3)

    await vi.advanceTimersByTimeAsync(10000)
    await flushPromises()
    expect(HttpUtils.get).toHaveBeenCalledTimes(4)

    // Navigating to /login tears down timer and visibilitychange listener
    clearAuthenticated()
    await router.push('/login')
    await flushPromises()

    await vi.advanceTimersByTimeAsync(30000)
    setDocumentHidden(true)
    setDocumentHidden(false)
    await flushPromises()
    expect(HttpUtils.get).toHaveBeenCalledTimes(4)
  })

  it('does not overlap slow in-flight api/load polls', async () => {
    const slow = deferred<{ success: boolean, msg: string, obj: Record<string, unknown> }>()
    vi.mocked(HttpUtils.get)
      .mockReturnValueOnce(slow.promise as never)
      .mockResolvedValue({ success: true, msg: '', obj: {} })

    setAuthenticated()
    startDataPolling()
    expect(HttpUtils.get).toHaveBeenCalledTimes(1)

    // Even after 25s while slow poll is still pending, no second poll is sent
    await vi.advanceTimersByTimeAsync(25000)
    expect(HttpUtils.get).toHaveBeenCalledTimes(1)

    slow.resolve({ success: true, msg: '', obj: {} })
    await flushPromises()

    await vi.advanceTimersByTimeAsync(10000)
    await flushPromises()
    expect(HttpUtils.get).toHaveBeenCalledTimes(2)
  })
})

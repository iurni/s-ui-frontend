import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { defineComponent } from 'vue'
import { createVuetify } from 'vuetify'
import * as components from 'vuetify/components'
import * as directives from 'vuetify/directives'
import { i18n } from '@/locales'
import HttpUtils from '@/plugins/httputil'
import Sessions from './Sessions.vue'
import Stats from './Stats.vue'

vi.mock('vue-chartjs', () => ({
  Line: defineComponent({
    name: 'LineChartStub',
    props: {
      data: { type: Object, default: () => ({}) },
      options: { type: Object, default: () => ({}) },
    },
    template: '<div class="line-chart-stub" />',
  }),
}))

vi.mock('@/plugins/httputil', () => ({
  default: {
    get: vi.fn(async () => ({ success: true, msg: '', obj: [] })),
    post: vi.fn(async () => ({ success: true, msg: '', obj: {} })),
  },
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

const sampleStats = {
  stats: { '0': [1024, 2048], '1': [512, 1024] },
  startTime: 1700000000,
  bucketSpan: 60,
  numBuckets: 2,
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.mocked(HttpUtils.get).mockReset()
  vi.mocked(HttpUtils.post).mockReset()
  localStorage.clear()
  i18n.global.locale.value = 'en'
  Object.defineProperty(document, 'hidden', { configurable: true, value: false })
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  i18n.global.locale.value = 'en'
  Object.defineProperty(document, 'hidden', { configurable: true, value: false })
})

describe('Sessions.vue polling lifecycle', () => {
  it('stops polling permanently after unmount with autoRefresh enabled', async () => {
    localStorage.setItem('sessionsAutoRefresh', 'true')
    vi.mocked(HttpUtils.get).mockResolvedValue({ success: true, msg: '', obj: [] })

    const wrapper = mount(Sessions, {
      props: { modelValue: false, visible: false, resource: 'user', tag: 'alice' },
      global: { plugins: [createVuetify({ components, directives }), i18n] },
    })

    await wrapper.setProps({ visible: true })
    await flushPromises()
    expect(HttpUtils.get).toHaveBeenCalledTimes(1)

    await vi.advanceTimersByTimeAsync(5000)
    await flushPromises()
    expect(HttpUtils.get).toHaveBeenCalledTimes(2)

    wrapper.unmount()

    await vi.advanceTimersByTimeAsync(30000)
    await flushPromises()
    expect(HttpUtils.get).toHaveBeenCalledTimes(2)
  })

  it('pauses on document.hidden and resumes without overlapping an in-flight request', async () => {
    localStorage.setItem('sessionsAutoRefresh', 'true')
    const first = deferred<{ success: boolean, msg: string, obj: unknown[] }>()
    vi.mocked(HttpUtils.get)
      .mockReturnValueOnce(first.promise as never)
      .mockResolvedValue({ success: true, msg: '', obj: [] })

    const wrapper = mount(Sessions, {
      props: { modelValue: false, visible: false, resource: 'user', tag: 'alice' },
      global: { plugins: [createVuetify({ components, directives }), i18n] },
    })

    await wrapper.setProps({ visible: true })
    expect(HttpUtils.get).toHaveBeenCalledTimes(1)

    // Hide and unhide while request #1 is still in flight -> must NOT fire an overlapping request #2
    setDocumentHidden(true)
    await vi.advanceTimersByTimeAsync(15000)
    expect(HttpUtils.get).toHaveBeenCalledTimes(1)

    setDocumentHidden(false)
    await flushPromises()
    expect(HttpUtils.get).toHaveBeenCalledTimes(1)

    // Resolve request #1 -> chains the next 5s poll cleanly
    first.resolve({ success: true, msg: '', obj: [] })
    await flushPromises()

    await vi.advanceTimersByTimeAsync(5000)
    await flushPromises()
    expect(HttpUtils.get).toHaveBeenCalledTimes(2)

    // Hide while idle -> pauses; unhide -> immediately refreshes
    setDocumentHidden(true)
    await vi.advanceTimersByTimeAsync(20000)
    expect(HttpUtils.get).toHaveBeenCalledTimes(2)

    setDocumentHidden(false)
    await flushPromises()
    expect(HttpUtils.get).toHaveBeenCalledTimes(3)

    wrapper.unmount()
  })
})

describe('Stats.vue polling lifecycle & locale', () => {
  it('stops polling permanently after unmount with autoRefresh enabled', async () => {
    localStorage.setItem('statsAutoRefresh', 'true')
    vi.mocked(HttpUtils.get).mockResolvedValue({ success: true, msg: '', obj: sampleStats })

    const wrapper = mount(Stats, {
      props: { modelValue: false, visible: false, resource: 'user', tag: 'alice' },
      global: {
        plugins: [createVuetify({ components, directives }), i18n],
        stubs: { DatePick: true },
      },
    })

    await wrapper.setProps({ visible: true })
    await flushPromises()
    expect(HttpUtils.get).toHaveBeenCalledTimes(1)

    await vi.advanceTimersByTimeAsync(10000)
    await flushPromises()
    expect(HttpUtils.get).toHaveBeenCalledTimes(2)

    wrapper.unmount()

    await vi.advanceTimersByTimeAsync(30000)
    await flushPromises()
    expect(HttpUtils.get).toHaveBeenCalledTimes(2)
  })

  it('pauses on document.hidden and resumes without overlapping an in-flight stats query', async () => {
    localStorage.setItem('statsAutoRefresh', 'true')
    const slow = deferred<{ success: boolean, msg: string, obj: typeof sampleStats }>()
    vi.mocked(HttpUtils.get)
      .mockReturnValueOnce(slow.promise as never)
      .mockResolvedValue({ success: true, msg: '', obj: sampleStats })

    const wrapper = mount(Stats, {
      props: { modelValue: false, visible: false, resource: 'user', tag: 'alice' },
      global: {
        plugins: [createVuetify({ components, directives }), i18n],
        stubs: { DatePick: true },
      },
    })

    await wrapper.setProps({ visible: true })
    expect(HttpUtils.get).toHaveBeenCalledTimes(1)

    // Slow query (>10s) must never overlap itself
    await vi.advanceTimersByTimeAsync(25000)
    expect(HttpUtils.get).toHaveBeenCalledTimes(1)

    // Hide & resume while still in flight -> no overlap
    setDocumentHidden(true)
    setDocumentHidden(false)
    await flushPromises()
    expect(HttpUtils.get).toHaveBeenCalledTimes(1)

    slow.resolve({ success: true, msg: '', obj: sampleStats })
    await flushPromises()

    await vi.advanceTimersByTimeAsync(10000)
    await flushPromises()
    expect(HttpUtils.get).toHaveBeenCalledTimes(2)

    wrapper.unmount()
  })

  it('formats chart labels with fa-IR when locale is fa and ignores autoRefresh toggles while hidden', async () => {
    i18n.global.locale.value = 'fa'
    vi.mocked(HttpUtils.get).mockResolvedValue({ success: true, msg: '', obj: sampleStats })

    const wrapper = mount(Stats, {
      props: { modelValue: false, visible: false, resource: 'user', tag: 'alice' },
      global: {
        plugins: [createVuetify({ components, directives }), i18n],
        stubs: { DatePick: true },
      },
    })

    // Toggling autoRefresh while modal is closed (visible=false) must NOT start polling
    const vm = wrapper.vm as unknown as {
      autoRefresh: boolean
      usage: { labels?: string[] }
    }
    vm.autoRefresh = true
    await flushPromises()
    await vi.advanceTimersByTimeAsync(30000)
    expect(HttpUtils.get).toHaveBeenCalledTimes(0)

    // Opening modal loads stats using fa-IR locale formatting
    await wrapper.setProps({ visible: true })
    await flushPromises()
    expect(HttpUtils.get).toHaveBeenCalledTimes(1)

    const expectedFa = new Date(sampleStats.startTime * 1000).toLocaleString('fa-IR', {
      month: undefined,
      day: undefined,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    })
    expect(vm.usage.labels?.[0]).toBe(expectedFa)

    wrapper.unmount()
  })
})

describe('Logs.vue & Inbound.vue edge-case regressions', () => {
  it('clears loading state in Logs.vue when api/logs fails', async () => {
    const { default: Logs } = await import('./Logs.vue')
    const req = deferred<{ success: boolean, msg: string, obj: string[] }>()
    vi.mocked(HttpUtils.get).mockReturnValueOnce(req.promise as never)

    const wrapper = mount(Logs, {
      attachTo: document.body,
      props: { modelValue: true, visible: false, control: { visible: false } },
      global: { plugins: [createVuetify({ components, directives }), i18n] },
    })

    await wrapper.setProps({ visible: true, control: { visible: true } })
    const refreshBtn = wrapper.findComponent({ name: 'VBtn' })
    expect(refreshBtn.props('loading')).toBe(true)

    req.resolve({ success: false, msg: 'err', obj: [] })
    await flushPromises()
    expect(refreshBtn.props('loading')).toBe(false)
    wrapper.unmount()
  })

  it('rejects undefined listen_port for Mieru without listen_ports and accepts NoListen types in Inbound.vue', async () => {
    const { createPinia, setActivePinia } = await import('pinia')
    setActivePinia(createPinia())
    const { default: InboundModal } = await import('./Inbound.vue')

    const wrapper = mount(InboundModal, {
      props: { modelValue: false, visible: false, id: 0, inTags: [], tlsConfigs: [] },
      global: { plugins: [createVuetify({ components, directives }), i18n] },
    })

    const vm = wrapper.vm as unknown as {
      inbound: Record<string, unknown>
      validate: boolean
    }

    // Mieru with neither listen_ports nor listen_port must fail validation
    vm.inbound = { type: 'mieru', tag: 'm-1', tls_id: 0 }
    await flushPromises()
    expect(vm.validate).toBe(false)

    // Mieru with listen_ports passes validation without listen_port
    vm.inbound = { type: 'mieru', tag: 'm-1', listen_ports: ['2000-2010'], tls_id: 0 }
    await flushPromises()
    expect(vm.validate).toBe(true)

    // Tun (NoListen) passes validation without listen_port
    vm.inbound = { type: 'tun', tag: 'tun-in', tls_id: 0 }
    await flushPromises()
    expect(vm.validate).toBe(true)

    wrapper.unmount()
  })
})

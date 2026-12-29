import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { defineComponent } from 'vue'
import { createVuetify } from 'vuetify'
import * as components from 'vuetify/components'
import * as directives from 'vuetify/directives'
import { createPinia, setActivePinia } from 'pinia'
import { i18n, intlLocale } from '@/locales'
import HttpUtils from '@/plugins/httputil'
import Data from '@/store/modules/data'
import Main from './Main.vue'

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

function mountMain(reloadItems: string[]) {
  setActivePinia(createPinia())
  Data().reloadItems = [...reloadItems]
  const vuetify = createVuetify({ components, directives })
  return mount(Main, {
    global: {
      plugins: [vuetify, i18n],
      stubs: {
        LogVue: true,
        Backup: true,
        UsageStats: true,
      },
    },
  })
}

const sampleSys = {
  hostName: 'edge-node-01',
  cpuType: 'AMD EPYC',
  cpuCount: 4,
  ipv4: ['1.2.3.4'],
  ipv6: [],
  appVersion: '1.7.1',
  coreVersion: '1.12.0',
  bootTime: 1700000000,
}

const sampleCal = {
  billingMode: 'two_way',
  billingFactor: 2,
  since: 1700000000,
  interfaces: ['eth0'],
  nicRx: 1000,
  nicTx: 2000,
  nicBilled: 3000,
  rawProxy: 2800,
  billedUser: 2800,
  diffBytes: 200,
  diffPercent: 7,
  effectiveRate: 1.07,
  recommendedRate: 1.1,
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
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  i18n.global.locale.value = 'en'
  Object.defineProperty(document, 'hidden', { configurable: true, value: false })
})

describe('Main.vue dashboard polling & tiles', () => {
  it('omits sys on poll #2 while preserving sys in DOM, and sends 0 polls when only i-sys is enabled', async () => {
    vi.mocked(HttpUtils.get)
      .mockResolvedValueOnce({ success: true, msg: '', obj: { sys: sampleSys, cpu: 25 } })
      .mockResolvedValueOnce({ success: true, msg: '', obj: { cpu: 40 } })

    const wrapper = mountMain(['i-sys', 'g-cpu'])
    await flushPromises()

    expect(HttpUtils.get).toHaveBeenCalledTimes(1)
    expect(HttpUtils.get).toHaveBeenNthCalledWith(1, 'api/status', { r: 'sys,cpu' })
    expect(wrapper.text()).toContain('edge-node-01')
    expect(wrapper.text()).toContain('v1.7.1')

    await vi.advanceTimersByTimeAsync(2000)
    await flushPromises()

    expect(HttpUtils.get).toHaveBeenCalledTimes(2)
    expect(HttpUtils.get).toHaveBeenNthCalledWith(2, 'api/status', { r: 'cpu' })
    // sys must still be preserved after merging poll #2
    expect(wrapper.text()).toContain('edge-node-01')
    expect(wrapper.text()).toContain('40%')

    wrapper.unmount()

    // Now test standalone i-sys: poll #1 fetches sys, poll #2 makes 0 requests
    vi.mocked(HttpUtils.get).mockReset()
    vi.mocked(HttpUtils.get).mockResolvedValue({ success: true, msg: '', obj: { sys: sampleSys } })

    const sysOnly = mountMain(['i-sys'])
    await flushPromises()
    expect(HttpUtils.get).toHaveBeenCalledTimes(1)
    expect(HttpUtils.get).toHaveBeenCalledWith('api/status', { r: 'sys' })

    await vi.advanceTimersByTimeAsync(6000)
    await flushPromises()
    expect(HttpUtils.get).toHaveBeenCalledTimes(1)
    expect(sysOnly.text()).toContain('edge-node-01')

    sysOnly.unmount()
  })

  it('does not leak a 2s polling timer when unmounted while initial api/status is in flight', async () => {
    const initial = deferred<{ success: boolean, msg: string, obj: Record<string, unknown> }>()
    vi.mocked(HttpUtils.get).mockReturnValueOnce(initial.promise as never)

    const wrapper = mountMain(['g-cpu'])
    expect(HttpUtils.get).toHaveBeenCalledTimes(1)

    wrapper.unmount()
    initial.resolve({ success: true, msg: '', obj: { cpu: 55 } })
    await flushPromises()

    await vi.advanceTimersByTimeAsync(10000)
    await flushPromises()
    expect(HttpUtils.get).toHaveBeenCalledTimes(1)
  })

  it('pauses 2s polling when tab is hidden and immediately polls + resumes on visibility restore', async () => {
    vi.mocked(HttpUtils.get).mockResolvedValue({ success: true, msg: '', obj: { cpu: 15 } })

    const wrapper = mountMain(['g-cpu'])
    await flushPromises()
    expect(HttpUtils.get).toHaveBeenCalledTimes(1)

    setDocumentHidden(true)
    await vi.advanceTimersByTimeAsync(10000)
    await flushPromises()
    expect(HttpUtils.get).toHaveBeenCalledTimes(1)

    setDocumentHidden(false)
    await flushPromises()
    expect(HttpUtils.get).toHaveBeenCalledTimes(2)

    await vi.advanceTimersByTimeAsync(2000)
    await flushPromises()
    expect(HttpUtils.get).toHaveBeenCalledTimes(3)

    wrapper.unmount()
  })

  it('ignores stale in-flight api/status response after resetCalibration, guards double-click, and renders empty/zero i-cal UX cleanly', async () => {
    const initial = deferred<{ success: boolean, msg: string, obj: Record<string, unknown> }>()
    const stalePoll = deferred<{ success: boolean, msg: string, obj: Record<string, unknown> }>()
    const resetReq = deferred<{ success: boolean, msg: string, obj: Record<string, unknown> }>()
    vi.mocked(HttpUtils.get)
      .mockReturnValueOnce(initial.promise as never)
      .mockReturnValueOnce(stalePoll.promise as never)

    const resetResult = {
      ...sampleCal,
      nicRx: 0,
      nicTx: 0,
      nicBilled: 0,
      rawProxy: 0,
      billedUser: 0,
      diffBytes: 0,
      diffPercent: 0,
      recommendedRate: 0,
    }
    vi.mocked(HttpUtils.post).mockReturnValueOnce(resetReq.promise as never)
    vi.stubGlobal('confirm', vi.fn(() => true))

    const wrapper = mountMain(['i-cal'])
    // Before initial response lands, tilesData.cal is absent: must not claim One-way or 0%
    expect(wrapper.text()).not.toContain(i18n.global.t('setting.billingOneWay'))
    expect(wrapper.text()).not.toContain('0%')

    initial.resolve({ success: true, msg: '', obj: { cal: sampleCal } })
    await flushPromises()
    expect(wrapper.text()).toContain('+7%')

    // Trigger poll #2 so it is in-flight when user clicks resetCalibration
    await vi.advanceTimersByTimeAsync(2000)
    expect(HttpUtils.get).toHaveBeenCalledTimes(2)

    const resetIcon = wrapper.find(`[aria-label="${i18n.global.t('main.info.calReset')}"]`)
    await resetIcon.trigger('click')
    // Second click while reset is still in flight must be ignored
    await resetIcon.trigger('click')
    expect(HttpUtils.post).toHaveBeenCalledTimes(1)
    expect(HttpUtils.post).toHaveBeenCalledWith('api/resetCalibration', {})

    resetReq.resolve({ success: true, msg: '', obj: resetResult })
    await flushPromises()

    // Freshly reset with nicBilled === 0 -> neutral 'default' color chip
    const diffChip = wrapper.findAllComponents({ name: 'VChip' }).find(c => c.text() === '0%')
    expect(diffChip).toBeDefined()
    expect(diffChip!.props('color')).toBe('default')

    // Now the stale pre-reset api/status response resolves — it MUST be dropped!
    stalePoll.resolve({ success: true, msg: '', obj: { cal: { ...sampleCal, diffPercent: 42 } } })
    await flushPromises()
    expect(wrapper.text()).not.toContain('+42%')
    expect(wrapper.text()).toContain('0%')

    wrapper.unmount()
  })

  it('reactively updates tile titles and intlLocale when i18n locale changes', async () => {
    vi.mocked(HttpUtils.get).mockResolvedValue({ success: true, msg: '', obj: { cpu: 10 } })

    const wrapper = mountMain(['g-cpu'])
    await flushPromises()

    expect(wrapper.text()).toContain(i18n.global.t('main.gauge.cpu'))
    expect(intlLocale.value).toBe('en')

    i18n.global.locale.value = 'zhHans'
    await flushPromises()

    expect(intlLocale.value).toBe('zh-cn')
    expect(wrapper.text()).toContain(i18n.global.t('main.gauge.cpu'))

    wrapper.unmount()
  })
})

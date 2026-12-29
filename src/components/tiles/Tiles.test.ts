import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, nextTick } from 'vue'
import { createVuetify } from 'vuetify'
import * as components from 'vuetify/components'
import * as directives from 'vuetify/directives'
import { i18n } from '@/locales'
import Gauge from './Gauge.vue'
import History from './History.vue'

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

const vuetify = createVuetify({ components, directives })

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-01-01T00:00:00Z'))
})

afterEach(() => {
  vi.useRealTimers()
})

describe('Gauge.vue', () => {
  it('renders standalone g-dsk and g-swp without cpu or mem present', () => {
    const dsk = mount(Gauge, {
      props: { type: 'g-dsk', tilesData: { dsk: { current: 1024 * 1024, total: 4 * 1024 * 1024 } } },
      global: { plugins: [vuetify, i18n] },
    })
    expect(dsk.text()).toContain('1/4')
    expect(dsk.find('.gauge__fill').attributes('style')).toContain('rotate(0.125turn)')

    const swp = mount(Gauge, {
      props: { type: 'g-swp', tilesData: { swp: { current: 512 * 1024, total: 1024 * 1024 } } },
      global: { plugins: [vuetify, i18n] },
    })
    expect(swp.text()).toContain('512')
    expect(swp.find('.gauge__fill').attributes('style')).toContain('rotate(0.25turn)')
  })

  it('renders 0% for g-cpu when cpu is 0 and dash when cpu is absent', () => {
    const zero = mount(Gauge, {
      props: { type: 'g-cpu', tilesData: { cpu: 0 } },
      global: { plugins: [vuetify, i18n] },
    })
    expect(zero.text()).toBe('0%')
    expect(zero.find('.gauge__fill').attributes('style')).toContain('rotate(0turn)')

    const absent = mount(Gauge, {
      props: { type: 'g-cpu', tilesData: {} },
      global: { plugins: [vuetify, i18n] },
    })
    expect(absent.text()).toBe('-')
  })

  it('renders 0turn (never NaNturn) when total is 0', () => {
    const swapless = mount(Gauge, {
      props: { type: 'g-swp', tilesData: { swp: { current: 0, total: 0 } } },
      global: { plugins: [vuetify, i18n] },
    })
    const style = swapless.find('.gauge__fill').attributes('style') ?? ''
    expect(style).toContain('rotate(0turn)')
    expect(style).not.toContain('NaN')
    expect(swapless.text()).toBe('-')
  })
})

describe('History.vue', () => {
  it('does not throw when tilesData omits the section required by the chart type', async () => {
    for (const type of ['h-cpu', 'h-mem', 'h-net', 'hp-net', 'h-dio']) {
      const wrapper = mount(History, {
        props: { type, tilesData: {} },
        global: { plugins: [vuetify, i18n] },
      })
      await wrapper.setProps({ tilesData: { cpu: undefined } })
      await nextTick()
      expect(wrapper.findComponent({ name: 'LineChartStub' }).exists()).toBe(false)
      wrapper.unmount()
    }
  })

  it('computes real delta/dt rate, resets baseline on >10s tab resume gaps, and clamps negative deltas', async () => {
    const wrapper = mount(History, {
      props: { type: 'h-net', tilesData: {} },
      global: { plugins: [vuetify, i18n] },
    })

    // First sample establishes baseline
    await wrapper.setProps({ tilesData: { net: { recv: 1000, sent: 2000, precv: 10, psent: 20 } } })
    await nextTick()
    expect(wrapper.findComponent({ name: 'LineChartStub' }).exists()).toBe(false)

    // 4 seconds later -> real dt = 4s => down = 400/4 = 100, up = 800/4 = 200
    vi.advanceTimersByTime(4000)
    await wrapper.setProps({ tilesData: { net: { recv: 1400, sent: 2800, precv: 14, psent: 28 } } })
    await nextTick()

    const chart = wrapper.findComponent({ name: 'LineChartStub' })
    expect(chart.exists()).toBe(true)
    expect(chart.props('data').datasets[0].data).toEqual([200])
    expect(chart.props('data').datasets[1].data).toEqual([100])

    // 60 seconds hidden-tab gap with huge cumulative jump -> must reset baseline without plotting a spike
    vi.advanceTimersByTime(60000)
    await wrapper.setProps({ tilesData: { net: { recv: 10000000, sent: 20000000, precv: 1000, psent: 2000 } } })
    await nextTick()
    expect(chart.props('data').datasets[0].data).toEqual([200])
    expect(chart.props('data').datasets[1].data).toEqual([100])

    // 2 seconds after resume -> plots clean post-resume delta
    vi.advanceTimersByTime(2000)
    await wrapper.setProps({ tilesData: { net: { recv: 10000500, sent: 20000600, precv: 1005, psent: 2006 } } })
    await nextTick()
    expect(chart.props('data').datasets[0].data).toEqual([200, 300])
    expect(chart.props('data').datasets[1].data).toEqual([100, 250])

    // Counter reset (negative delta) clamps to 0
    vi.advanceTimersByTime(2000)
    await wrapper.setProps({ tilesData: { net: { recv: 100, sent: 100, precv: 1, psent: 1 } } })
    await nextTick()
    expect(chart.props('data').datasets[0].data).toEqual([200, 300, 0])
    expect(chart.props('data').datasets[1].data).toEqual([100, 250, 0])

    wrapper.unmount()
  })
})

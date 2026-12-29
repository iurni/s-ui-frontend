import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { reactive } from 'vue'
import { createVuetify } from 'vuetify'
import * as components from 'vuetify/components'
import * as directives from 'vuetify/directives'
import { i18n } from '@/locales'
import type { Inbound } from '@/types/inbounds'
import type { Outbound } from '@/types/outbounds'
import Tsubasa from './Tsubasa.vue'

const vuetify = createVuetify({ components, directives })

function mountTsubasa(direction: 'in' | 'out', initial: Record<string, unknown>) {
  const data = reactive<Record<string, unknown>>({ type: 'tsubasa', ...initial })
  const wrapper = mount(Tsubasa, {
    props: {
      direction,
      data: data as unknown as Inbound | Outbound,
    },
    global: { plugins: [vuetify, i18n] },
  })
  const field = (name: string, label: string) =>
    wrapper.findAllComponents({ name }).filter(c => c.props('label') === label)
  return { data, wrapper, field }
}

describe('Tsubasa protocol form', () => {
  it('deletes via.transport, via.obfs_prefix, and via.look_name keys when cleared instead of writing null', async () => {
    const { data, wrapper, field } = mountTsubasa('out', {
      via: {
        password: 'secret',
        transport: 'faketcp',
        obfs: true,
        obfs_prefix: 'tls',
      },
    })

    // Open expansion panels so VExpansionPanelText renders the relay inputs
    for (const panel of wrapper.findAllComponents({ name: 'VExpansionPanelTitle' })) {
      await panel.trigger('click')
    }

    const transportSelects = field('VSelect', i18n.global.t('types.tsubasa.transport'))
    const viaTransportSelect = transportSelects[transportSelects.length - 1]
    expect(viaTransportSelect).toBeDefined()
    viaTransportSelect.vm.$emit('update:modelValue', null)
    await wrapper.vm.$nextTick()
    expect(Object.hasOwn(data.via as object, 'transport')).toBe(false)

    const obfsPrefixSelects = field('VSelect', i18n.global.t('types.tsubasa.obfsPrefix'))
    const viaObfsPrefixSelect = obfsPrefixSelects[obfsPrefixSelects.length - 1]
    expect(viaObfsPrefixSelect).toBeDefined()
    viaObfsPrefixSelect.vm.$emit('update:modelValue', null)
    await wrapper.vm.$nextTick()
    expect(Object.hasOwn(data.via as object, 'obfs_prefix')).toBe(false)

    // Switch via from obfs to look mode so via.look_name is rendered
    const viaObj = data.via as Record<string, unknown>
    delete viaObj.obfs
    viaObj.look = 'tls'
    viaObj.look_name = 'example.com'
    await wrapper.vm.$nextTick()

    const lookNameInputs = field('VTextField', i18n.global.t('types.tsubasa.lookName'))
    const viaLookNameInput = lookNameInputs[lookNameInputs.length - 1]
    expect(viaLookNameInput).toBeDefined()
    viaLookNameInput.vm.$emit('update:modelValue', null)
    await wrapper.vm.$nextTick()
    expect(Object.hasOwn(data.via as object, 'look_name')).toBe(false)
  })

  it('deletes look_target when obfs is enabled on an inbound', async () => {
    const { data, wrapper, field } = mountTsubasa('in', {
      look_target: 'www.example.com:443',
    })

    const obfsSwitch = field('VSwitch', i18n.global.t('types.tsubasa.obfs'))[0]
    expect(obfsSwitch).toBeDefined()
    obfsSwitch.vm.$emit('update:modelValue', true)
    await wrapper.vm.$nextTick()

    expect(data.obfs).toBe(true)
    expect(Object.hasOwn(data, 'look_target')).toBe(false)
  })
})

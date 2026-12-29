import { describe, expect, it } from 'vitest'
import { sanitizeOutputFileName } from './outputFileName.mts'

describe('sanitizeOutputFileName', () => {
  it('strips leading underscores and dots produced for virtual modules', () => {
    expect(sanitizeOutputFileName('\0plugin-vue:export-helper')).toBe('plugin-vue_export-helper')
    expect(sanitizeOutputFileName('_plugin-vue_export-helper')).toBe('plugin-vue_export-helper')
    expect(sanitizeOutputFileName('..hidden.chunk')).toBe('hidden.chunk')
    expect(sanitizeOutputFileName('assets/_virtual:module')).toBe('assets/virtual_module')
  })

  it('preserves regular chunk names and middle dots', () => {
    expect(sanitizeOutputFileName('Default')).toBe('Default')
    expect(sanitizeOutputFileName('vue-vendor')).toBe('vue-vendor')
    expect(sanitizeOutputFileName('qrcode.vue.esm')).toBe('qrcode.vue.esm')
  })

  it('falls back to a non-empty chunk name when only invalid or leading characters exist', () => {
    expect(sanitizeOutputFileName('___')).toBe('chunk')
    expect(sanitizeOutputFileName('...')).toBe('chunk')
    expect(sanitizeOutputFileName('')).toBe('chunk')
  })

  it('preserves Windows drive letters while sanitizing unsafe characters', () => {
    expect(sanitizeOutputFileName('C:foo*bar?baz')).toBe('C:foo_bar_baz')
  })
})

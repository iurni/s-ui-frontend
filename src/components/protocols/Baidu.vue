<template>
  <v-card>
    <v-card-subtitle>
      Baidu
    </v-card-subtitle>
    <v-row>
      <v-col
        cols="12"
        sm="6"
        md="4"
      >
        <v-text-field
          v-model="data.secret"
          :label="$t('types.baidu.secret')"
          hide-details
          required
        />
      </v-col>
      <v-col
        cols="12"
        sm="6"
        md="4"
      >
        <v-text-field
          v-model="host"
          :label="$t('types.baidu.host')"
          placeholder="gateway.example:443"
          hide-details
          clearable
        />
      </v-col>
      <v-col
        cols="12"
        sm="6"
        md="4"
      >
        <v-text-field
          v-model="userAgent"
          :label="$t('types.baidu.userAgent')"
          placeholder="baiduboxapp"
          hide-details
          clearable
        />
      </v-col>
    </v-row>
    <v-row>
      <v-col
        cols="12"
        sm="8"
      >
        <v-text-field
          v-model="destAddrs"
          :label="$t('types.baidu.destAddrs') + ' ' + $t('commaSeparated')"
          placeholder="gateway1.example:443, gateway2.example:8443"
          hide-details
          clearable
        />
      </v-col>
    </v-row>
    <v-row>
      <v-col
        cols="12"
        sm="6"
        md="4"
      >
        <v-select
          v-model="fallback"
          :label="$t('types.baidu.fallback')"
          :items="fallbackTags"
          hide-details
          clearable
        />
      </v-col>
      <v-col
        cols="12"
        sm="6"
        md="4"
      >
        <v-text-field
          v-model="fallbackHostTTL"
          :label="$t('types.baidu.fallbackHostTTL')"
          type="number"
          placeholder="300"
          :suffix="$t('date.s')"
          hide-details
          clearable
        />
      </v-col>
    </v-row>
  </v-card>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Outbound } from '@/types/outbounds'

interface BaiduData {
  tag?: string
  secret: string
  host?: string
  user_agent?: string
  dest_addrs?: string[]
  fallback?: string
  fallback_host_ttl?: number
}

const model = defineModel<Outbound>('data', { required: true })
const data = computed(() => model.value as unknown as BaiduData)

const props = withDefaults(defineProps<{
  tags?: string[]
}>(), {
  tags: () => [],
})

const fallbackTags = computed((): string[] =>
  props.tags.filter(t => t && t !== data.value.tag)
)

const host = computed({
  get: (): string => data.value.host ?? '',
  set: (v: string | null) => {
    const trimmed = (v ?? '').trim()
    if (trimmed) data.value.host = trimmed
    else delete data.value.host
  },
})

const userAgent = computed({
  get: (): string => data.value.user_agent ?? '',
  set: (v: string | null) => {
    const trimmed = (v ?? '').trim()
    if (trimmed) data.value.user_agent = trimmed
    else delete data.value.user_agent
  },
})

const destAddrs = computed({
  get: (): string => data.value.dest_addrs?.join(', ') ?? '',
  set: (v: string | null) => {
    const list = (v ?? '').split(',').map(s => s.trim()).filter(Boolean)
    if (list.length > 0) data.value.dest_addrs = list
    else delete data.value.dest_addrs
  },
})

const fallback = computed({
  get: (): string | undefined => data.value.fallback,
  set: (v: string | null | undefined) => {
    const trimmed = (v ?? '').trim()
    if (trimmed) data.value.fallback = trimmed
    else delete data.value.fallback
  },
})

const fallbackHostTTL = computed({
  get: (): string => data.value.fallback_host_ttl !== undefined ? String(data.value.fallback_host_ttl) : '',
  set: (v: string | number | null) => {
    const raw = String(v ?? '').trim()
    if (!raw) {
      delete data.value.fallback_host_ttl
      return
    }
    const parsed = parseInt(raw, 10)
    if (!Number.isNaN(parsed) && parsed !== 0) data.value.fallback_host_ttl = parsed
    else delete data.value.fallback_host_ttl
  },
})
</script>

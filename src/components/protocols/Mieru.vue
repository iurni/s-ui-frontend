<template>
  <v-card>
    <v-card-subtitle v-if="direction != 'out_json'">
      Mieru
    </v-card-subtitle>
    <v-row v-if="direction != 'out_json'">
      <v-col
        cols="12"
        sm="6"
        md="4"
      >
        <v-select
          v-model="data.transport"
          :label="$t('types.mieru.transport')"
          :items="['TCP', 'UDP']"
          hide-details
        />
      </v-col>
      <v-col
        v-if="direction == 'in'"
        cols="12"
        sm="6"
        md="8"
      >
        <v-text-field
          v-model="listenPorts"
          :label="$t('types.mieru.portRanges') + ' ' + $t('commaSeparated')"
          placeholder="9000-9010, 9020-9030"
          hide-details
          clearable
        />
      </v-col>
      <template v-if="direction == 'out'">
        <v-col
          cols="12"
          sm="6"
          md="4"
        >
          <v-text-field
            v-model="data.username"
            :label="$t('types.un')"
            hide-details
          />
        </v-col>
        <v-col
          cols="12"
          sm="6"
          md="4"
        >
          <v-text-field
            v-model="data.password"
            :label="$t('types.pw')"
            hide-details
          />
        </v-col>
      </template>
    </v-row>
    <v-row v-if="direction == 'out'">
      <v-col
        cols="12"
        sm="8"
      >
        <v-text-field
          v-model="serverPorts"
          :label="$t('types.mieru.portRanges') + ' ' + $t('commaSeparated')"
          placeholder="9000-9010, 9020-9030"
          hide-details
          clearable
        />
      </v-col>
      <v-col
        cols="12"
        sm="6"
        md="4"
      >
        <Network :data="data" />
      </v-col>
    </v-row>
    <v-row v-if="direction != 'in'">
      <v-col
        cols="12"
        sm="6"
        md="4"
      >
        <v-select
          v-model="multiplexing"
          :label="$t('types.mieru.multiplexing')"
          :items="multiplexingModes"
          hide-details
          clearable
        />
      </v-col>
      <v-col
        cols="12"
        sm="6"
        md="4"
      >
        <v-select
          v-model="handshakeMode"
          :label="$t('types.mieru.handshakeMode')"
          :items="handshakeModes"
          hide-details
          clearable
        />
      </v-col>
    </v-row>
    <v-row v-if="direction != 'out_json'">
      <v-col
        cols="12"
        sm="6"
        md="4"
      >
        <v-text-field
          v-model="mtu"
          :label="$t('types.mieru.mtu')"
          type="number"
          min="1280"
          max="1500"
          placeholder="1400"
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
          v-model="trafficPattern"
          :label="$t('types.mieru.trafficPattern')"
          hide-details
          clearable
        />
      </v-col>
      <v-col
        v-if="direction == 'in'"
        cols="12"
        sm="6"
        md="4"
      >
        <v-text-field
          v-model="tcpIdleTimeout"
          :label="$t('types.mieru.tcpIdleTimeout')"
          placeholder="10m"
          hide-details
          clearable
        />
      </v-col>
    </v-row>
  </v-card>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Inbound } from '@/types/inbounds'
import { Outbound } from '@/types/outbounds'
import Network from '@/components/Network.vue'

interface MieruData {
  transport: 'TCP' | 'UDP'
  listen_ports?: string[]
  server_ports?: string[]
  network?: 'tcp' | 'udp'
  username?: string
  password?: string
  multiplexing?: string
  handshake_mode?: string
  mtu?: number
  traffic_pattern?: string
  tcp_idle_timeout?: string
}

const model = defineModel<Inbound | Outbound>('data', { required: true })
const data = computed(() => model.value as unknown as MieruData)

defineProps<{
  direction: 'in' | 'out' | 'out_json'
}>()

const multiplexingModes = [
  { title: 'Default', value: 'MULTIPLEXING_DEFAULT' },
  { title: 'Off', value: 'MULTIPLEXING_OFF' },
  { title: 'Low', value: 'MULTIPLEXING_LOW' },
  { title: 'Middle', value: 'MULTIPLEXING_MIDDLE' },
  { title: 'High', value: 'MULTIPLEXING_HIGH' },
]

const handshakeModes = [
  { title: 'Default', value: 'HANDSHAKE_DEFAULT' },
  { title: 'Standard (1-RTT)', value: 'HANDSHAKE_STANDARD' },
  { title: 'No Wait (0-RTT)', value: 'HANDSHAKE_NO_WAIT' },
]

const listenPorts = computed({
  get: (): string => data.value.listen_ports?.join(', ') ?? '',
  set: (v: string | null) => {
    const list = (v ?? '').split(',').map(s => s.trim()).filter(Boolean)
    if (list.length > 0) data.value.listen_ports = list
    else delete data.value.listen_ports
  },
})

const serverPorts = computed({
  get: (): string => data.value.server_ports?.join(', ') ?? '',
  set: (v: string | null) => {
    const list = (v ?? '').split(',').map(s => s.trim()).filter(Boolean)
    if (list.length > 0) data.value.server_ports = list
    else delete data.value.server_ports
  },
})

const multiplexing = computed({
  get: (): string | undefined => data.value.multiplexing,
  set: (v: string | null | undefined) => {
    if (v) data.value.multiplexing = v
    else delete data.value.multiplexing
  },
})

const handshakeMode = computed({
  get: (): string | undefined => data.value.handshake_mode,
  set: (v: string | null | undefined) => {
    if (v) data.value.handshake_mode = v
    else delete data.value.handshake_mode
  },
})

const mtu = computed({
  get: (): string => data.value.mtu ? String(data.value.mtu) : '',
  set: (v: string | number | null) => {
    const parsed = parseInt(String(v ?? '').trim(), 10)
    if (!Number.isNaN(parsed) && parsed > 0) data.value.mtu = parsed
    else delete data.value.mtu
  },
})

const trafficPattern = computed({
  get: (): string => data.value.traffic_pattern ?? '',
  set: (v: string | null) => {
    const trimmed = (v ?? '').trim()
    if (trimmed) data.value.traffic_pattern = trimmed
    else delete data.value.traffic_pattern
  },
})

const tcpIdleTimeout = computed({
  get: (): string => data.value.tcp_idle_timeout ?? '',
  set: (v: string | null) => {
    const trimmed = (v ?? '').trim()
    if (trimmed) data.value.tcp_idle_timeout = trimmed
    else delete data.value.tcp_idle_timeout
  },
})
</script>

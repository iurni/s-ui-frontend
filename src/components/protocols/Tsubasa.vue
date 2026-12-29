<template>
  <v-card>
    <v-card-subtitle v-if="direction != 'out_json'">
      Tsubasa
    </v-card-subtitle>
    <!-- Primary connection fields -->
    <v-row v-if="direction != 'out_json'">
      <v-col
        cols="12"
        sm="6"
        md="4"
      >
        <v-select
          v-model="transport"
          :label="$t('types.tsubasa.transport')"
          :items="transports"
          hide-details
        />
      </v-col>
      <v-col
        v-if="direction == 'in'"
        cols="12"
        sm="6"
        md="4"
      >
        <v-text-field
          v-model="listenPortEnd"
          :label="$t('types.tsubasa.listenPortEnd')"
          type="number"
          min="0"
          max="65535"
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
          v-model="password"
          :label="direction == 'in' ? $t('types.tsubasa.sharedPassword') : $t('types.pw')"
          :append-inner-icon="direction == 'in' ? 'mdi-refresh' : undefined"
          hide-details
          :clearable="direction == 'in'"
          @click:append-inner="generatePassword"
        />
      </v-col>
      <v-col
        v-if="direction == 'out'"
        cols="12"
        sm="6"
        md="4"
      >
        <Network :data="data" />
      </v-col>
    </v-row>

    <!-- Obfuscation & Look disguise -->
    <v-row>
      <template v-if="direction != 'out_json'">
        <v-col
          cols="12"
          sm="6"
          md="4"
        >
          <v-switch
            v-model="obfs"
            color="primary"
            :label="$t('types.tsubasa.obfs')"
            hide-details
          />
        </v-col>
        <v-col
          v-if="data.obfs"
          cols="12"
          sm="6"
          md="4"
        >
          <v-select
            v-model="obfsPrefix"
            :label="$t('types.tsubasa.obfsPrefix')"
            :items="obfsPrefixes"
            hide-details
            clearable
          />
        </v-col>
        <v-col
          v-if="direction == 'in' && !data.obfs"
          cols="12"
          sm="6"
          md="4"
        >
          <v-text-field
            v-model="lookTarget"
            :label="$t('types.tsubasa.lookTarget')"
            placeholder="www.example.com:443"
            hide-details
            clearable
          />
        </v-col>
      </template>
      <template v-if="direction != 'in' && !data.obfs">
        <v-col
          cols="12"
          sm="6"
          md="4"
        >
          <v-select
            v-model="look"
            :label="$t('types.tsubasa.look')"
            :items="lookModes"
            hide-details
            clearable
          />
        </v-col>
        <v-col
          v-if="data.look"
          cols="12"
          sm="6"
          md="4"
        >
          <v-text-field
            v-model="lookName"
            :label="$t('types.tsubasa.lookName')"
            placeholder="www.example.com"
            hide-details
            clearable
          />
        </v-col>
        <v-col
          v-if="data.look"
          cols="12"
          sm="6"
          md="4"
        >
          <v-switch
            v-model="twoKeys"
            color="primary"
            :label="$t('types.tsubasa.twoKeys')"
            hide-details
          />
        </v-col>
      </template>
    </v-row>

    <!-- Outbound & Client-side multi-path / timers -->
    <v-row v-if="direction != 'in'">
      <v-col
        cols="12"
        sm="6"
        md="4"
      >
        <v-text-field
          v-model="servers"
          :label="$t('types.tsubasa.servers') + ' ' + $t('commaSeparated')"
          placeholder="backup.example.com:15300"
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
          v-model="also"
          :label="$t('types.tsubasa.also') + ' ' + $t('commaSeparated')"
          placeholder="[2001:db8::1]"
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
          v-model="paths"
          :label="$t('types.tsubasa.paths')"
          type="number"
          min="1"
          placeholder="1"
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
          v-model="keepalive"
          :label="$t('types.tsubasa.keepalive')"
          placeholder="15s"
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
          v-model="hop"
          :label="$t('types.tsubasa.hop')"
          placeholder="15m"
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
          v-model="udpTimeout"
          :label="$t('types.tsubasa.udpTimeout')"
          placeholder="2m"
          hide-details
          clearable
        />
      </v-col>
      <v-col
        v-if="direction == 'out_json'"
        cols="12"
        sm="6"
        md="4"
      >
        <v-text-field
          v-model="maxRate"
          :label="$t('types.tsubasa.maxRate')"
          placeholder="200M"
          hide-details
          clearable
        />
      </v-col>
      <v-col
        cols="12"
        sm="6"
        md="4"
      >
        <v-switch
          v-model="calibrate"
          color="primary"
          :label="$t('types.tsubasa.calibrate')"
          hide-details
        />
      </v-col>
    </v-row>

    <!-- Basic inbound tuning -->
    <v-row v-if="direction == 'in'">
      <v-col
        cols="12"
        sm="6"
        md="4"
      >
        <v-text-field
          v-model="mtu"
          :label="$t('types.tsubasa.mtu')"
          type="number"
          min="576"
          placeholder="1452"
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
          v-model="workers"
          :label="$t('types.tsubasa.workers')"
          type="number"
          min="1"
          placeholder="1"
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
          v-model="idleTimeout"
          :label="$t('types.tsubasa.idleTimeout')"
          placeholder="2m"
          hide-details
          clearable
        />
      </v-col>
    </v-row>

    <!-- Advanced tuning (FEC, CC, Reorder, Windows, Via) -->
    <v-expansion-panels
      v-if="direction != 'out_json'"
      variant="accordion"
      class="mt-2"
    >
      <v-expansion-panel :title="$t('types.tsubasa.advanced')">
        <v-expansion-panel-text>
          <v-row>
            <v-col
              v-if="direction == 'out'"
              cols="12"
              sm="6"
              md="4"
            >
              <v-text-field
                v-model="mtu"
                :label="$t('types.tsubasa.mtu')"
                type="number"
                min="576"
                placeholder="1452"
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
                v-model="windowStr"
                :label="$t('types.tsubasa.window')"
                placeholder="0-0"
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
                v-model="policy"
                :label="$t('types.tsubasa.policy')"
                :items="policies"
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
                v-model="maxRate"
                :label="$t('types.tsubasa.maxRate')"
                placeholder="500M"
                hide-details
                clearable
              />
            </v-col>
            <v-col
              cols="12"
              sm="6"
              md="4"
            >
              <v-switch
                v-model="cc"
                color="primary"
                :label="$t('types.tsubasa.cc')"
                hide-details
              />
            </v-col>
            <v-col
              cols="12"
              sm="6"
              md="4"
            >
              <v-switch
                v-model="noTailRepair"
                color="primary"
                :label="$t('types.tsubasa.noTailRepair')"
                hide-details
              />
            </v-col>
          </v-row>

          <v-divider class="my-3" />
          <v-row>
            <v-col
              cols="12"
              sm="6"
              md="4"
            >
              <v-switch
                v-model="fecEnabled"
                color="primary"
                :label="$t('types.tsubasa.fecEnabled')"
                hide-details
              />
            </v-col>
            <v-col
              v-if="fecEnabled"
              cols="12"
              sm="6"
              md="4"
            >
              <v-switch
                v-model="fecHarq"
                color="primary"
                :label="$t('types.tsubasa.fecHarq')"
                hide-details
              />
            </v-col>
            <v-col
              v-if="fecEnabled"
              cols="12"
              sm="6"
              md="4"
            >
              <v-text-field
                v-model="fecResidualTarget"
                :label="$t('types.tsubasa.fecResidualTarget')"
                type="number"
                step="0.001"
                placeholder="0.001"
                hide-details
                clearable
              />
            </v-col>
            <v-col
              v-if="fecEnabled"
              cols="12"
              sm="6"
              md="4"
            >
              <v-text-field
                v-model="fecMaxGen"
                :label="$t('types.tsubasa.fecMaxGen')"
                type="number"
                min="0"
                hide-details
                clearable
              />
            </v-col>
            <v-col
              v-if="fecEnabled"
              cols="12"
              sm="6"
              md="4"
            >
              <v-text-field
                v-model="fecMinRedundancy"
                :label="$t('types.tsubasa.fecMinRedundancy')"
                type="number"
                min="0"
                hide-details
                clearable
              />
            </v-col>
            <v-col
              v-if="fecEnabled"
              cols="12"
              sm="6"
              md="4"
            >
              <v-text-field
                v-model="fecMaxRedundancy"
                :label="$t('types.tsubasa.fecMaxRedundancy')"
                type="number"
                min="0"
                hide-details
                clearable
              />
            </v-col>
          </v-row>

          <v-divider class="my-3" />
          <v-row>
            <v-col
              cols="12"
              sm="6"
              md="4"
            >
              <v-switch
                v-model="reorder"
                color="primary"
                :label="$t('types.tsubasa.reorder')"
                hide-details
              />
            </v-col>
            <v-col
              v-if="reorder"
              cols="12"
              sm="6"
              md="4"
            >
              <v-text-field
                v-model="reorderHold"
                :label="$t('types.tsubasa.reorderHold')"
                placeholder="40ms"
                hide-details
                clearable
              />
            </v-col>
            <v-col
              v-if="reorder"
              cols="12"
              sm="6"
              md="4"
            >
              <v-text-field
                v-model="reorderDepth"
                :label="$t('types.tsubasa.reorderDepth')"
                type="number"
                min="0"
                placeholder="256"
                hide-details
                clearable
              />
            </v-col>
          </v-row>

          <v-divider class="my-3" />
          <v-row>
            <v-col
              cols="12"
              sm="6"
              md="4"
            >
              <v-text-field
                v-model="streamWindow"
                :label="$t('types.tsubasa.streamWindow')"
                type="number"
                min="0"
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
                v-model="connWindow"
                :label="$t('types.tsubasa.connWindow')"
                type="number"
                min="0"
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
                v-model="streamSendBuffer"
                :label="$t('types.tsubasa.streamSendBuffer')"
                type="number"
                min="0"
                hide-details
                clearable
              />
            </v-col>
          </v-row>

          <template v-if="direction == 'out'">
            <v-divider class="my-3" />
            <v-row>
              <v-col
                cols="12"
                sm="6"
                md="4"
              >
                <v-switch
                  v-model="viaEnabled"
                  color="primary"
                  :label="$t('types.tsubasa.via')"
                  hide-details
                />
              </v-col>
            </v-row>
            <v-row v-if="viaEnabled && data.via">
              <v-col
                cols="12"
                sm="6"
                md="4"
              >
                <v-text-field
                  v-model="data.via.password"
                  :label="$t('types.pw')"
                  hide-details
                />
              </v-col>
              <v-col
                cols="12"
                sm="6"
                md="4"
              >
                <v-text-field
                  v-model="viaServers"
                  :label="$t('types.tsubasa.servers') + ' ' + $t('commaSeparated')"
                  placeholder="relay.example.com:15300"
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
                  v-model="viaTransport"
                  :label="$t('types.tsubasa.transport')"
                  :items="transports"
                  hide-details
                  clearable
                />
              </v-col>
              <v-col
                cols="12"
                sm="6"
                md="4"
              >
                <v-switch
                  v-model="viaObfs"
                  color="primary"
                  :label="$t('types.tsubasa.obfs')"
                  hide-details
                />
              </v-col>
              <v-col
                v-if="data.via.obfs"
                cols="12"
                sm="6"
                md="4"
              >
                <v-select
                  v-model="viaObfsPrefix"
                  :label="$t('types.tsubasa.obfsPrefix')"
                  :items="obfsPrefixes"
                  hide-details
                  clearable
                />
              </v-col>
              <template v-else>
                <v-col
                  cols="12"
                  sm="6"
                  md="4"
                >
                  <v-select
                    v-model="viaLook"
                    :label="$t('types.tsubasa.look')"
                    :items="lookModes"
                    hide-details
                    clearable
                  />
                </v-col>
                <v-col
                  v-if="data.via.look"
                  cols="12"
                  sm="6"
                  md="4"
                >
                  <v-text-field
                    v-model="viaLookName"
                    :label="$t('types.tsubasa.lookName')"
                    hide-details
                    clearable
                  />
                </v-col>
                <v-col
                  v-if="data.via.look"
                  cols="12"
                  sm="6"
                  md="4"
                >
                  <v-switch
                    v-model="viaTwoKeys"
                    color="primary"
                    :label="$t('types.tsubasa.twoKeys')"
                    hide-details
                  />
                </v-col>
              </template>
            </v-row>
          </template>
        </v-expansion-panel-text>
      </v-expansion-panel>
    </v-expansion-panels>
  </v-card>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import RandomUtil from '@/plugins/randomUtil'
import { Inbound, TsubasaFEC } from '@/types/inbounds'
import { Outbound, TsubasaVia } from '@/types/outbounds'
import Network from '@/components/Network.vue'

interface TsubasaData {
  listen_port_end?: number
  password?: string
  servers?: string[]
  network?: 'tcp' | 'udp'
  transport?: 'udp' | 'faketcp' | 'auto'
  obfs?: boolean
  obfs_prefix?: 'none' | 'tls'
  look?: '' | 'quic' | 'tls'
  look_name?: string
  two_keys?: boolean
  look_target?: string
  also?: string[]
  via?: TsubasaVia
  paths?: number
  mtu?: number
  window?: string
  policy?: 'auto' | 'padup' | 'split'
  calibrate?: boolean
  fec?: TsubasaFEC
  cc?: boolean
  max_rate?: string
  no_tail_repair?: boolean
  stream_window?: number
  conn_window?: number
  stream_send_buffer?: number
  reorder?: boolean
  reorder_hold?: string
  reorder_depth?: number
  workers?: number
  idle_timeout?: string
  keepalive?: string
  hop?: string
  udp_timeout?: string
}

const model = defineModel<Inbound | Outbound>('data', { required: true })
const data = computed(() => model.value as unknown as TsubasaData)

const props = defineProps<{
  direction: 'in' | 'out' | 'out_json'
}>()

const transports = [
  { title: 'UDP', value: 'udp' },
  { title: 'FakeTCP', value: 'faketcp' },
  { title: 'Auto', value: 'auto' },
]

const obfsPrefixes = [
  { title: 'None', value: 'none' },
  { title: 'TLS', value: 'tls' },
]

const lookModes = [
  { title: 'QUIC', value: 'quic' },
  { title: 'TLS', value: 'tls' },
]

const policies = [
  { title: 'Auto', value: 'auto' },
  { title: 'PadUp', value: 'padup' },
  { title: 'Split', value: 'split' },
]

function strField(key: keyof TsubasaData) {
  return computed({
    get: (): string => (data.value[key] as string | undefined) ?? '',
    set: (v: string | null) => {
      const trimmed = (v ?? '').trim()
      if (trimmed) (data.value as Record<string, unknown>)[key] = trimmed
      else delete data.value[key]
    },
  })
}

function intField(key: keyof TsubasaData) {
  return computed({
    get: (): string => data.value[key] ? String(data.value[key]) : '',
    set: (v: string | number | null) => {
      const parsed = parseInt(String(v ?? '').trim(), 10)
      if (!Number.isNaN(parsed) && parsed > 0) (data.value as Record<string, unknown>)[key] = parsed
      else delete data.value[key]
    },
  })
}

function listField(key: 'servers' | 'also') {
  return computed({
    get: (): string => data.value[key]?.join(', ') ?? '',
    set: (v: string | null) => {
      const list = (v ?? '').split(',').map(s => s.trim()).filter(Boolean)
      if (list.length > 0) data.value[key] = list
      else delete data.value[key]
    },
  })
}

const transport = computed({
  get: (): string => data.value.transport ?? 'udp',
  set: (v: string) => { data.value.transport = v as 'udp' | 'faketcp' | 'auto' },
})

const password = computed({
  get: (): string => data.value.password ?? '',
  set: (v: string | null) => {
    const val = v ?? ''
    if (val || props.direction === 'out') data.value.password = val
    else delete data.value.password
  },
})

const listenPortEnd = intField('listen_port_end')
const lookTarget = strField('look_target')
const lookName = strField('look_name')
const windowStr = strField('window')
const maxRate = strField('max_rate')
const reorderHold = strField('reorder_hold')
const idleTimeout = strField('idle_timeout')
const keepalive = strField('keepalive')
const hop = strField('hop')
const udpTimeout = strField('udp_timeout')
const mtu = intField('mtu')
const paths = intField('paths')
const workers = intField('workers')
const reorderDepth = intField('reorder_depth')
const streamWindow = intField('stream_window')
const connWindow = intField('conn_window')
const streamSendBuffer = intField('stream_send_buffer')
const servers = listField('servers')
const also = listField('also')

const obfs = computed({
  get: (): boolean => Boolean(data.value.obfs),
  set: (v: boolean) => {
    if (v) {
      data.value.obfs = true
      delete data.value.look
      delete data.value.look_name
      delete data.value.look_target
      delete data.value.two_keys
    } else {
      delete data.value.obfs
      delete data.value.obfs_prefix
    }
  },
})

const obfsPrefix = computed({
  get: (): string | undefined => data.value.obfs_prefix,
  set: (v: string | null | undefined) => {
    if (v) data.value.obfs_prefix = v as 'none' | 'tls'
    else delete data.value.obfs_prefix
  },
})

const look = computed({
  get: (): string | undefined => data.value.look || undefined,
  set: (v: string | null | undefined) => {
    if (v) {
      data.value.look = v as 'quic' | 'tls'
      delete data.value.obfs
      delete data.value.obfs_prefix
    } else {
      delete data.value.look
      delete data.value.look_name
      delete data.value.two_keys
    }
  },
})

const twoKeys = computed({
  get: (): boolean => Boolean(data.value.two_keys),
  set: (v: boolean) => {
    if (v) data.value.two_keys = true
    else delete data.value.two_keys
  },
})

const policy = computed({
  get: (): string | undefined => data.value.policy,
  set: (v: string | null | undefined) => {
    if (v) data.value.policy = v as 'auto' | 'padup' | 'split'
    else delete data.value.policy
  },
})

const cc = computed({
  get: (): boolean => Boolean(data.value.cc),
  set: (v: boolean) => {
    if (v) data.value.cc = true
    else delete data.value.cc
  },
})

const noTailRepair = computed({
  get: (): boolean => Boolean(data.value.no_tail_repair),
  set: (v: boolean) => {
    if (v) data.value.no_tail_repair = true
    else delete data.value.no_tail_repair
  },
})

const calibrate = computed({
  get: (): boolean => Boolean(data.value.calibrate),
  set: (v: boolean) => {
    if (v) data.value.calibrate = true
    else delete data.value.calibrate
  },
})

const reorder = computed({
  get: (): boolean => data.value.reorder ?? true,
  set: (v: boolean) => {
    if (!v) {
      data.value.reorder = false
      delete data.value.reorder_hold
      delete data.value.reorder_depth
    } else {
      delete data.value.reorder
    }
  },
})

function ensureFec(): TsubasaFEC {
  data.value.fec ??= {}
  return data.value.fec
}

function pruneFec() {
  if (data.value.fec && Object.keys(data.value.fec).length === 0) {
    delete data.value.fec
  }
}

const fecEnabled = computed({
  get: (): boolean => data.value.fec?.enabled ?? true,
  set: (v: boolean) => {
    if (!v) {
      data.value.fec = { enabled: false }
    } else if (data.value.fec) {
      delete data.value.fec.enabled
      pruneFec()
    }
  },
})

const fecHarq = computed({
  get: (): boolean => data.value.fec?.harq ?? true,
  set: (v: boolean) => {
    if (!v) {
      ensureFec().harq = false
    } else if (data.value.fec) {
      delete data.value.fec.harq
      pruneFec()
    }
  },
})

const fecResidualTarget = computed({
  get: (): string => data.value.fec?.residual_target !== undefined ? String(data.value.fec.residual_target) : '',
  set: (v: string | number | null) => {
    const parsed = parseFloat(String(v ?? '').trim())
    if (!Number.isNaN(parsed) && parsed > 0) {
      ensureFec().residual_target = parsed
    } else if (data.value.fec) {
      delete data.value.fec.residual_target
      pruneFec()
    }
  },
})

function fecIntField(key: 'max_gen' | 'min_redundancy' | 'max_redundancy') {
  return computed({
    get: (): string => data.value.fec?.[key] ? String(data.value.fec[key]) : '',
    set: (v: string | number | null) => {
      const parsed = parseInt(String(v ?? '').trim(), 10)
      if (!Number.isNaN(parsed) && parsed > 0) {
        ensureFec()[key] = parsed
      } else if (data.value.fec) {
        delete data.value.fec[key]
        pruneFec()
      }
    },
  })
}

const fecMaxGen = fecIntField('max_gen')
const fecMinRedundancy = fecIntField('min_redundancy')
const fecMaxRedundancy = fecIntField('max_redundancy')

const viaEnabled = computed({
  get: (): boolean => data.value.via != undefined,
  set: (v: boolean) => {
    if (v) data.value.via = { password: '' }
    else delete data.value.via
  },
})

const viaServers = computed({
  get: (): string => data.value.via?.servers?.join(', ') ?? '',
  set: (v: string | null) => {
    if (!data.value.via) return
    const list = (v ?? '').split(',').map(s => s.trim()).filter(Boolean)
    if (list.length > 0) data.value.via.servers = list
    else delete data.value.via.servers
  },
})

const viaTransport = computed({
  get: (): string | undefined => data.value.via?.transport,
  set: (v: string | null | undefined) => {
    if (!data.value.via) return
    if (v) data.value.via.transport = v as 'udp' | 'faketcp' | 'auto'
    else delete data.value.via.transport
  },
})

const viaObfs = computed({
  get: (): boolean => Boolean(data.value.via?.obfs),
  set: (v: boolean) => {
    if (!data.value.via) return
    if (v) {
      data.value.via.obfs = true
      delete data.value.via.look
      delete data.value.via.look_name
      delete data.value.via.two_keys
    } else {
      delete data.value.via.obfs
      delete data.value.via.obfs_prefix
    }
  },
})

const viaObfsPrefix = computed({
  get: (): string | undefined => data.value.via?.obfs_prefix,
  set: (v: string | null | undefined) => {
    if (!data.value.via) return
    if (v) data.value.via.obfs_prefix = v as 'none' | 'tls'
    else delete data.value.via.obfs_prefix
  },
})

const viaLook = computed({
  get: (): string | undefined => data.value.via?.look || undefined,
  set: (v: string | null | undefined) => {
    if (!data.value.via) return
    if (v) {
      data.value.via.look = v as 'quic' | 'tls'
      delete data.value.via.obfs
      delete data.value.via.obfs_prefix
    } else {
      delete data.value.via.look
      delete data.value.via.look_name
      delete data.value.via.two_keys
    }
  },
})

const viaLookName = computed({
  get: (): string => data.value.via?.look_name ?? '',
  set: (v: string | null | undefined) => {
    if (!data.value.via) return
    const trimmed = (v ?? '').trim()
    if (trimmed) data.value.via.look_name = trimmed
    else delete data.value.via.look_name
  },
})

const viaTwoKeys = computed({
  get: (): boolean => Boolean(data.value.via?.two_keys),
  set: (v: boolean) => {
    if (!data.value.via) return
    if (v) data.value.via.two_keys = true
    else delete data.value.via.two_keys
  },
})

function generatePassword() {
  data.value.password = RandomUtil.randomSeq(16)
}
</script>

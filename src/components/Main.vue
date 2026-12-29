<template>
  <LogVue
    v-model="logModal.visible"
    :control="logModal"
    :visible="logModal.visible"
  />
  <Backup
    v-model="backupModal.visible"
    :control="backupModal"
    :visible="backupModal.visible"
  />
  <UsageStats v-model:visible="usageStatsModal.visible" />
  <v-container
    class="fill-height"
    :loading="loading"
  >
    <v-responsive :class="reloadItems.length>0 ? 'fill-height text-center' : 'align-center'">
      <v-row class="d-flex align-center justify-center">
        <v-col cols="auto">
          <v-img
            src="@/assets/logo.svg"
            :width="reloadItems.length>0 ? 100 : 200"
          />
        </v-col>
      </v-row>
      <v-row class="d-flex align-center justify-center">
        <v-col cols="auto">
          <v-dialog
            v-model="menu"
            :close-on-content-click="false"
            transition="scale-transition"
            max-width="800"
          >
            <template #activator="{ props }">
              <v-btn
                v-bind="props"
                hide-details
                variant="tonal"
                elevation="3"
              >
                {{ $t('main.tiles') }} <v-icon icon="mdi-star-plus" />
              </v-btn>
            </template>
            <v-card rounded="xl">
              <v-card-title>
                <v-row>
                  <v-col>
                    {{ $t('main.tiles') }}
                  </v-col>
                  <v-spacer />
                  <v-col cols="auto">
                    <v-icon
                      :aria-label="$t('actions.close')"
                      icon="mdi-close"
                      @click="menu = false"
                    />
                  </v-col>
                </v-row>
              </v-card-title>
              <v-divider />
              <v-row
                v-for="(items, mi) in menuItems"
                :key="mi"
                density="compact"
              >
                <v-col cols="12">
                  <v-card
                    :subtitle="items.title"
                    variant="flat"
                  >
                    <v-card-text>
                      <v-row density="compact">
                        <v-col
                          v-for="item in items.value"
                          :key="item.value"
                          cols="12"
                          md="6"
                          lg="3"
                        >
                          <v-switch
                            v-model="reloadItems"
                            density="compact"
                            :value="item.value"
                            color="primary"
                            :label="item.title"
                            hide-details
                          />
                        </v-col>
                      </v-row>
                    </v-card-text>
                  </v-card>
                </v-col>
              </v-row>
            </v-card>
          </v-dialog>
          <v-btn
            variant="tonal"
            hide-details 
            style="margin-inline-start: 10px;"
            elevation="3"
            @click="backupModal.visible = true"
          >
            {{ $t('main.backup.title') }}<v-icon icon="mdi-backup-restore" />
          </v-btn>
          <v-btn
            variant="tonal"
            hide-details
            style="margin-inline-start: 10px;"
            elevation="3"
            @click="logModal.visible = true"
          >
            {{ $t('basic.log.title') }} <v-icon icon="mdi-list-box-outline" />
          </v-btn>
          <v-btn
            variant="tonal"
            hide-details
            style="margin-inline-start: 10px;"
            elevation="3"
            @click="usageStatsModal.visible = true"
          >
            {{ $t('main.stats.title') }} <v-icon icon="mdi-chart-box-outline" />
          </v-btn>
        </v-col>
      </v-row>
      <v-row>
        <v-col
          v-for="i in reloadItems"
          :key="i"
          cols="12"
          sm="6"
          md="3"
        >
          <v-card
            class="rounded-lg"
            variant="outlined"
            height="210px"
            elevation="5"
          >
            <v-card-title>
              {{ tileTitles[i] }}
              <template v-if="i == 'i-sys'">
                <v-icon
                  v-tooltip:top="$t('actions.update')"
                  :aria-label="$t('actions.update')"
                  icon="mdi-update"
                  color="primary"
                  size="small"
                  style="margin-inline-start: 10px;"
                  @click="reloadSys()"
                />
              </template>
              <template v-if="i == 'h-net'">
                <v-icon
                  v-tooltip:top="'↓' + 
                    HumanReadable.sizeFormat(tilesData.net?.recv) + ' - ' + 
                    HumanReadable.sizeFormat(tilesData.net?.sent) + '↑'"
                  icon="mdi-information"
                  color="primary"
                  size="small"
                  style="margin-inline-start: 10px;"
                />
              </template>
              <template v-if="i == 'i-cal'">
                <v-icon
                  v-tooltip:top="$t('main.info.calReset')"
                  :aria-label="$t('main.info.calReset')"
                  icon="mdi-restart"
                  color="warning"
                  size="small"
                  style="margin-inline-start: 10px; cursor: pointer;"
                  @click="resetCalibration()"
                />
              </template>
            </v-card-title>
            <v-card-text
              style="padding: 0 16px;"
              align="center"
              justify="center"
            >
              <Gauge
                v-if="i.charAt(0) == 'g'"
                :tiles-data="tilesData"
                :type="i"
              />
              <History
                v-if="i.charAt(0) == 'h'"
                :tiles-data="tilesData"
                :type="i"
              />
              <template v-if="i == 'i-sys'">
                <v-row>
                  <v-col cols="3">
                    {{ $t('main.info.host') }}
                  </v-col>
                  <v-col
                    cols="9"
                    style="text-wrap: nowrap; overflow: hidden"
                  >
                    {{ tilesData.sys?.hostName }}
                  </v-col>
                  <v-col cols="3">
                    {{ $t('main.info.cpu') }}
                  </v-col>
                  <v-col cols="9">
                    <v-chip
                      density="compact"
                      variant="flat"
                    >
                      <v-tooltip
                        activator="parent"
                        location="top"
                        style="direction: ltr;"
                      >
                        {{ tilesData.sys?.cpuType }}
                      </v-tooltip>
                      {{ tilesData.sys?.cpuCount }} {{ $t('main.info.core') }}
                    </v-chip>
                  </v-col>
                  <v-col cols="3">
                    IP
                  </v-col>
                  <v-col cols="9">
                    <v-chip
                      v-if="tilesData.sys?.ipv4?.length>0"
                      density="compact"
                      color="primary"
                      variant="flat"
                    >
                      <v-tooltip
                        activator="parent"
                        location="top"
                        style="direction: ltr;"
                      >
                        <span style="white-space: pre-line">{{ (tilesData.sys?.ipv4 ?? []).join('\n') }}</span>
                      </v-tooltip>
                      IPv4
                    </v-chip>
                    <v-chip
                      v-if="tilesData.sys?.ipv6?.length>0"
                      density="compact"
                      color="primary"
                      variant="flat"
                    >
                      <v-tooltip
                        activator="parent"
                        location="top"
                        style="direction: ltr;"
                      >
                        <span style="white-space: pre-line">{{ (tilesData.sys?.ipv6 ?? []).join('\n') }}</span>
                      </v-tooltip>
                      IPv6
                    </v-chip>
                  </v-col>
                  <v-col cols="3">
                    S-UI
                  </v-col>
                  <v-col cols="9">
                    <v-chip
                      v-tooltip:top="{ text: 'Sing-Box v' + tilesData.sys?.coreVersion, disabled: !tilesData.sys?.coreVersion }"
                      density="compact"
                      color="primary"
                    >
                      v{{ tilesData.sys?.appVersion }}
                    </v-chip>
                    <v-chip
                      v-if="Data().update"
                      v-tooltip:top="$t('update.hint', { current: Data().update?.current })"
                      density="compact"
                      color="info"
                      variant="flat"
                      prepend-icon="mdi-update"
                      class="ms-1"
                      @click="Data().updateVisible = true"
                    >
                      v{{ Data().update?.latest }}
                    </v-chip>
                  </v-col>
                  <v-col cols="3">
                    {{ $t('main.info.uptime') }}
                  </v-col>
                  <v-col
                    v-tooltip:top="{
                      text: $t('main.info.startupTime')
                        + ': ' + new Date((tilesData.sys?.bootTime || 0) * 1000).toLocaleString(intlLocale),
                      disabled: !tilesData.sys?.bootTime
                    }"
                    cols="9"
                  >
                    {{ tilesData.sys?.bootTime ? HumanReadable.formatSecond((Date.now() / 1000) - tilesData.sys.bootTime) : '-' }}
                  </v-col>
                </v-row>
              </template>
              <template v-if="i == 'i-sbd'">
                <v-row>
                  <v-col cols="4">
                    {{ $t('main.info.running') }}
                  </v-col>
                  <v-col cols="8">
                    <v-chip
                      v-if="tilesData.sbd?.running"
                      density="compact"
                      color="success"
                      variant="flat"
                    >
                      {{ $t('yes') }}
                    </v-chip> 
                    <!-- A core stopped on purpose reads the same as a crashed
                         one here, and the operator has to be able to tell. -->
                    <v-chip
                      v-else-if="tilesData.sbd?.maintenance"
                      density="compact"
                      color="warning"
                      variant="flat"
                    >
                      {{ $t('setting.maintenance') }}
                    </v-chip>
                    <v-chip
                      v-else
                      density="compact"
                      color="error"
                      variant="flat"
                    >
                      {{ $t('no') }}
                    </v-chip>
                    <v-chip
                      v-if="tilesData.sbd?.running && !loading"
                      density="compact"
                      color="transparent"
                      style="cursor: pointer;"
                      @click="restartSingbox()"
                    >
                      <v-tooltip
                        activator="parent"
                        location="top"
                      >
                        {{ $t('actions.restartSb') }}
                      </v-tooltip>
                      <v-icon
                        icon="mdi-restart"
                        color="warning"
                      />
                    </v-chip>
                  </v-col>
                  <v-col cols="4">
                    {{ $t('main.info.memory') }}
                  </v-col>
                  <v-col cols="8">
                    <v-chip
                      v-if="tilesData.sbd?.stats?.Alloc"
                      density="compact"
                      color="primary"
                      variant="flat"
                    >
                      {{ HumanReadable.sizeFormat(tilesData.sbd?.stats?.Alloc) }}
                    </v-chip> 
                  </v-col>
                  <v-col cols="4">
                    {{ $t('main.info.threads') }}
                  </v-col>
                  <v-col cols="8">
                    <v-chip
                      v-if="tilesData.sbd?.stats?.NumGoroutine"
                      density="compact"
                      color="primary"
                      variant="flat"
                    >
                      {{ tilesData.sbd?.stats?.NumGoroutine }}
                    </v-chip>
                  </v-col>
                  <v-col cols="4">
                    {{ $t('main.info.uptime') }}
                  </v-col>
                  <v-col cols="8">
                    {{ HumanReadable.formatSecond(tilesData.sbd?.stats?.Uptime) }}
                  </v-col>
                  <v-col cols="4">
                    {{ $t('online') }}
                  </v-col>
                  <v-col cols="8">
                    <template v-if="tilesData.sbd?.running">
                      <v-chip
                        v-if="Data().onlines.user"
                        density="compact"
                        color="primary"
                        variant="flat"
                      >
                        <v-tooltip
                          activator="parent"
                          location="top"
                          overflow="auto"
                        >
                          <span
                            style="font-weight: bold;"
                            v-text="$t('pages.clients')"
                          /><br>
                          <span
                            v-for="user in Data().onlines.user"
                            :key="user"
                          >{{ user }}<br></span>
                        </v-tooltip>
                        {{ Data().onlines.user?.length }}
                      </v-chip>
                      <v-chip
                        v-if="Data().onlines.inbound"
                        density="compact"
                        color="success"
                        variant="flat"
                      >
                        <v-tooltip
                          activator="parent"
                          location="top"
                          :text="$t('pages.inbounds')"
                        >
                          <span
                            style="font-weight: bold;"
                            v-text="$t('pages.inbounds')"
                          /><br>
                          <span
                            v-for="tag in Data().onlines.inbound"
                            :key="tag"
                          >{{ tag }}<br></span>
                        </v-tooltip>
                        {{ Data().onlines.inbound?.length }}
                      </v-chip>
                      <v-chip
                        v-if="Data().onlines.outbound"
                        density="compact"
                        color="info"
                        variant="flat"
                      >
                        <v-tooltip
                          activator="parent"
                          location="top"
                          :text="$t('pages.outbounds')"
                        >
                          <span
                            style="font-weight: bold;"
                            v-text="$t('pages.outbounds')"
                          /><br>
                          <span
                            v-for="o in Data().onlines.outbound"
                            :key="o"
                          >{{ o }}<br></span>
                        </v-tooltip>
                        {{ Data().onlines.outbound?.length }}
                      </v-chip>
                    </template>
                  </v-col>
                </v-row>
              </template>
              <template v-if="i == 'i-cal'">
                <v-row>
                  <v-col cols="4">
                    {{ $t('main.info.calMode') }}
                  </v-col>
                  <v-col cols="8">
                    <v-chip
                      v-if="tilesData.cal"
                      density="compact"
                      color="primary"
                      variant="flat"
                    >
                      {{ tilesData.cal.billingMode === 'two_way' ? $t('setting.billingTwoWay') : $t('setting.billingOneWay') }}
                    </v-chip>
                    <span v-else>-</span>
                    <v-chip
                      v-if="tilesData.cal?.interfaces?.length"
                      v-tooltip:top="(tilesData.cal?.interfaces ?? []).join(', ')"
                      density="compact"
                      variant="tonal"
                      class="ms-1"
                    >
                      {{ tilesData.cal.interfaces.length > 1 ? tilesData.cal.interfaces[0] + '+' + (tilesData.cal.interfaces.length - 1) : tilesData.cal.interfaces[0] }}
                    </v-chip>
                  </v-col>
                  <v-col cols="4">
                    {{ $t('main.info.calNic') }}
                  </v-col>
                  <v-col
                    v-tooltip:top="'↓' + HumanReadable.sizeFormat(tilesData.cal?.nicRx ?? 0)
                      + ' / ↑' + HumanReadable.sizeFormat(tilesData.cal?.nicTx ?? 0)
                      + (tilesData.cal?.since ? ' (' + $t('main.info.calSince') + ': ' + new Date(tilesData.cal.since * 1000).toLocaleString(intlLocale) + ')' : '')"
                    cols="8"
                  >
                    {{ HumanReadable.sizeFormat(tilesData.cal?.nicBilled ?? 0) }}
                  </v-col>
                  <v-col cols="4">
                    {{ $t('main.info.calPanel') }}
                  </v-col>
                  <v-col
                    v-tooltip:top="$t('main.info.calRaw') + ': ' + HumanReadable.sizeFormat(tilesData.cal?.rawProxy ?? 0)"
                    cols="8"
                  >
                    {{ HumanReadable.sizeFormat(tilesData.cal?.billedUser ?? 0) }}
                  </v-col>
                  <v-col cols="4">
                    {{ $t('main.info.calDiff') }}
                  </v-col>
                  <v-col cols="8">
                    <v-chip
                      v-tooltip:top="formatDiffBytes(tilesData.cal?.diffBytes)"
                      density="compact"
                      :color="diffColor(tilesData.cal?.diffPercent, tilesData.cal?.nicBilled)"
                      variant="flat"
                    >
                      {{ formatDiffPercent(tilesData.cal?.diffPercent) }}
                    </v-chip>
                  </v-col>
                  <v-col cols="4">
                    {{ $t('main.info.calRecommended') }}
                  </v-col>
                  <v-col cols="8">
                    <v-chip
                      v-if="(tilesData.cal?.recommendedRate ?? 0) > 0"
                      v-tooltip:top="$t('main.info.calEffective') + ': ' + tilesData.cal?.effectiveRate + '×'"
                      density="compact"
                      color="info"
                      variant="flat"
                    >
                      {{ tilesData.cal?.recommendedRate }}×
                    </v-chip>
                    <span v-else>-</span>
                  </v-col>
                </v-row>
              </template>
            </v-card-text>
          </v-card>
        </v-col>
      </v-row>
    </v-responsive>
  </v-container>
</template>

<script lang="ts" setup>
import HttpUtils from '@/plugins/httputil'
import { HumanReadable } from '@/plugins/utils'
import Data from '@/store/modules/data'
import Gauge from '@/components/tiles/Gauge.vue'
import History from '@/components/tiles/History.vue'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { i18n, intlLocale } from '@/locales'
import LogVue from '@/layouts/modals/Logs.vue'
import Backup from '@/layouts/modals/Backup.vue'
import UsageStats from '@/layouts/modals/UsageStats.vue'

const loading = ref(false)
const menu = ref(false)
const menuItems = computed(() => [
  { title: i18n.global.t('main.gauges'), value: [
    { title: i18n.global.t('main.gauge.cpu'), value: "g-cpu" },
    { title: i18n.global.t('main.gauge.mem'), value: "g-mem" },
    { title: i18n.global.t('main.gauge.dsk'), value: "g-dsk" },
    { title: i18n.global.t('main.gauge.swp'), value: "g-swp" },
    ]
  },
  { title: i18n.global.t('main.charts'), value: [
    { title: i18n.global.t('main.chart.cpu'), value: "h-cpu" },
    { title: i18n.global.t('main.chart.mem'), value: "h-mem" },
    { title: i18n.global.t('main.chart.net'), value: "h-net" },
    { title: i18n.global.t('main.chart.pnet'), value: "hp-net" },
    { title: i18n.global.t('main.chart.dio'), value: "h-dio" },
    ]
  },
  { title: i18n.global.t('main.infos'), value: [
    { title: i18n.global.t('main.info.sys'), value: "i-sys" },
    { title: i18n.global.t('main.info.sbd'), value: "i-sbd" },
    { title: i18n.global.t('main.info.cal'), value: "i-cal" },
    ]
  },
])

const tileTitles = computed(() =>
  Object.fromEntries(menuItems.value.flatMap(cat => cat.value).map(m => [m.value, m.title]))
)

// What api/status answers with. The panel asks for only the sections it is
// showing, so a section is absent until its first reload; every reader below
// and in the template guards with ?. before it reaches in.
interface Usage {
  current: number
  total: number
}

interface NetUsage {
  recv: number
  sent: number
  precv: number
  psent: number
}

interface DiskIo {
  read: number
  write: number
}

interface SysInfo {
  hostName: string
  cpuType: string
  cpuCount: number
  ipv4: string[]
  ipv6: string[]
  appVersion: string
  // The linked sing-box module; absent from a binary built without module info
  coreVersion?: string
  bootTime: number
}

interface SingBoxInfo {
  running: boolean
  maintenance: boolean
  stats: {
    Alloc: number
    NumGoroutine: number
    Uptime: number
  }
}

interface TrafficCalibration {
  billingMode: string
  billingFactor: number
  since: number
  interfaces: string[]
  nicRx: number
  nicTx: number
  nicBilled: number
  rawProxy: number
  billedUser: number
  diffBytes: number
  diffPercent: number
  effectiveRate: number
  recommendedRate: number
}

interface TilesData {
  cpu: number
  mem: Usage
  dsk: Usage
  swp: Usage
  net: NetUsage
  dio: DiskIo
  sys: SysInfo
  sbd: SingBoxInfo
  cal: TrafficCalibration
}

const tilesData = ref(<TilesData>{})

// The next poll is scheduled only once the previous one has answered. A fixed
// interval fired again while a slow api/status was still in flight, and the
// duplicate cancelled it. The generation stops a poll that was in flight
// across stopTimer/startTimer from starting a second chain, while dataGen drops
// stale responses (e.g. a pre-reset api/status landing after resetCalibration).
let timerId: ReturnType<typeof setTimeout> | null = null
let pollGen = 0
let dataGen = 0
let unmounted = false

const reloadItems = computed({
  get() { return Data().reloadItems },
  set(v: string[]) {
    const prev = Data().reloadItems
    Data().reloadItems = v
    if (v.length > 0) localStorage.setItem("reloadItems", v.join(','))
    else localStorage.removeItem("reloadItems")
    if (prev.includes('i-sys') && !v.includes('i-sys')) {
      const next = { ...tilesData.value }
      delete (next as Partial<TilesData>).sys
      tilesData.value = next
    }
    if (prev.length == 0 && v.length > 0) startTimer()
    if (prev.length > 0 && v.length == 0) stopTimer()
  }
})

const reloadData = async () => {
  if (unmounted) return
  let request = [...new Set(reloadItems.value.map(r => r.split('-')[1]).filter(Boolean))]
  if (tilesData.value?.sys?.appVersion) {
    request = request.filter(r => r !== 'sys')
  }
  if (request.length === 0) return
  const gen = ++dataGen
  const data = await HttpUtils.get<TilesData>('api/status', { r: request.join(',') })
  if (unmounted || gen !== dataGen) return
  if (data.success && data.obj) {
    tilesData.value = { ...tilesData.value, ...data.obj }
  }
}

const reloadSys = async () => {
  if (unmounted) return
  const gen = ++dataGen
  const data = await HttpUtils.get<TilesData>('api/status', { r: 'sys' })
  if (unmounted || gen !== dataGen) return
  if (data.success && data.obj) {
    tilesData.value = { ...tilesData.value, sys: data.obj.sys }
  }
}

const stopTimer = () => {
  pollGen++
  if (timerId !== null) {
    clearTimeout(timerId)
    timerId = null
  }
}

const startTimer = () => {
  stopTimer()
  if (unmounted || reloadItems.value.length === 0 || document.hidden) return
  const gen = pollGen
  const tick = () => {
    if (unmounted || gen !== pollGen || reloadItems.value.length === 0 || document.hidden) return
    timerId = setTimeout(async () => {
      timerId = null
      if (unmounted || gen !== pollGen || reloadItems.value.length === 0 || document.hidden) return
      await reloadData()
      if (!unmounted && gen === pollGen && reloadItems.value.length > 0 && !document.hidden) tick()
    }, 2000)
  }
  tick()
}

const onVisibilityChange = () => {
  if (document.hidden) {
    stopTimer()
  } else if (!unmounted && reloadItems.value.length > 0) {
    stopTimer()
    const gen = pollGen
    void reloadData().then(() => {
      if (!unmounted && gen === pollGen && reloadItems.value.length > 0 && !document.hidden) {
        startTimer()
      }
    })
  }
}

onMounted(async () => {
  document.addEventListener('visibilitychange', onVisibilityChange)
  loading.value = true
  if (Data().reloadItems.length != 0) {
    await reloadData()
    if (!unmounted && reloadItems.value.length > 0 && !document.hidden) {
      startTimer()
    }
  }
  if (!unmounted) loading.value = false
})

onBeforeUnmount(() => {
  unmounted = true
  stopTimer()
  document.removeEventListener('visibilitychange', onVisibilityChange)
})

const logModal = ref({ visible: false })

const backupModal = ref({ visible: false })

const usageStatsModal = ref({ visible: false })

const restartSingbox = async () => {
  loading.value = true
  await HttpUtils.post('api/restartSb',{})
  loading.value = false
}

const resetCalibration = async () => {
  if (loading.value) return
  if (!confirm(i18n.global.t('main.info.calResetConfirm'))) return
  loading.value = true
  stopTimer()
  const gen = ++dataGen
  try {
    const msg = await HttpUtils.post<TrafficCalibration>('api/resetCalibration', {})
    if (!unmounted && gen === dataGen && msg.success && msg.obj) {
      tilesData.value = { ...tilesData.value, cal: msg.obj }
    }
  } finally {
    if (!unmounted) {
      loading.value = false
      if (reloadItems.value.length > 0 && !document.hidden) {
        startTimer()
      }
    }
  }
}

const diffColor = (pct?: number, nicBilled?: number) => {
  if (pct == null || (nicBilled ?? 0) === 0) return 'default'
  const abs = Math.abs(pct)
  if (abs <= 5) return 'success'
  if (abs <= 15) return 'warning'
  return 'error'
}

const formatDiffPercent = (pct?: number) => {
  if (pct == null) return '-'
  return `${pct > 0 ? '+' : ''}${pct}%`
}

const formatDiffBytes = (bytes?: number) => {
  if (bytes == null) return '-'
  if (bytes === 0) return '0 B'
  const sign = bytes > 0 ? '+' : '-'
  return sign + HumanReadable.sizeFormat(Math.abs(bytes))
}
</script>

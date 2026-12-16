import { getTable, Div, P, Img, Spacer, quickOptions } from 'lib/scriptable-utils'
import { getConfig, getChargingLogConfig } from 'config'
import { t, getLocale } from 'lib/i18n'
import { statusColor } from 'lib/theme'
import { getBatteryHealth, buildBatteryHealthCsv, drawBatteryHealthChart, BatteryHealth } from 'lib/batteryHealth'
import { formatMonth } from 'lib/chargingLog'
import { buildResaleReport } from 'lib/resaleReport'
import {
  appendPassportObservation,
  exportBatteryPassport,
  readBatteryPassport,
  saveBatteryPassport,
  verifyBatteryPassport,
} from 'lib/batteryPassport'
import type { Bluelink } from 'lib/bluelink-regions/base'

const { present, connect } = getTable<{ health: BatteryHealth }>({ name: 'Battery Health' })

function percent(value: number, decimals = 0): string {
  return `${(value * 100).toLocaleString(getLocale(), { maximumFractionDigits: decimals })} %`
}

/**
 * Battery health screen: estimated SOH, trend, monthly chart and CSV export.
 */
export async function loadBatteryHealthScreen(bl: Bluelink) {
  return present({
    defaultState: { health: getBatteryHealth(getConfig()) },
    render: () => [
      title(),
      summary(),
      chart(),
      monthRows(),
      Spacer({ rowHeight: 20 }),
      note(),
      exportRow(),
      resaleRow(bl),
      passportRow(bl),
    ],
  })
}

const title = connect(() =>
  Div([P(t('soh.title'), { font: (n) => Font.boldSystemFont(n), fontSize: 28, align: 'left' })]),
)

const summary = connect(({ state: { health } }) => {
  if (health.currentSoh === undefined)
    return Div([P(t('soh.noData'), { align: 'left', fontSize: 15 })], { height: 100 })
  const nominal = getChargingLogConfig(getConfig()).batteryCapacityKwh
  const lines = [
    t('soh.current', {
      soh: percent(health.currentSoh),
      capacity: (health.currentSoh * nominal).toLocaleString(getLocale(), { maximumFractionDigits: 1 }),
      nominal,
      spread: health.spread !== undefined ? percent(health.spread, 1) : '?',
      count: health.estimates.length,
    }),
  ]
  if (health.trendPerYear !== undefined) lines.push(t('soh.trend', { trend: percent(health.trendPerYear, 1) }))
  return lines.map((line) => Div([P(line, { align: 'left', fontSize: 15 })], { height: 55 }))
})

const chart = connect(({ state: { health } }) => {
  if (health.monthly.length === 0) return Spacer()
  return Div([Img(drawBatteryHealthChart(health, statusColor('green')))], { height: 140 })
})

const monthRows = connect(({ state: { health } }) =>
  health.monthly
    .slice(-12)
    .reverse()
    .map((month) =>
      Div(
        [
          P(t('soh.month', { month: formatMonth(month.month), soh: percent(month.soh), samples: month.samples }), {
            align: 'left',
            fontSize: 14,
          }),
        ],
        {
          height: 35,
        },
      ),
    ),
)

const note = connect(() => Div([P(t('soh.note'), { align: 'left', fontSize: 12 })], { height: 90 }))

/** Resale file: printable HTML report (print to PDF from iOS) */
const resaleRow = connect((_props, bl: Bluelink) =>
  Div([P(t('resale.export'), { color: statusColor('blue'), align: 'left' })], {
    onTap: async () => {
      const choice = await quickOptions(
        [
          { label: t('resale.withoutVin'), value: 'without' },
          { label: t('resale.withVin'), value: 'with' },
        ],
        { title: t('resale.export'), message: t('resale.privacyNote') },
      )
      if (!choice) return
      await DocumentPicker.exportString(
        buildResaleReport(getConfig(), bl.getCachedStatus(), choice === 'with'),
        t('resale.fileName'),
      )
    },
  }),
)

const passportRow = connect((_props, bl: Bluelink) =>
  Div([P(t('passport.title'), { color: statusColor('blue'), align: 'left' })], {
    onTap: async () => {
      const passport = readBatteryPassport()
      const choice = await quickOptions(
        [
          { label: t('passport.record'), value: 'record' },
          { label: t('passport.verify'), value: 'verify' },
          ...(passport.entries.length > 0 ? [{ label: t('passport.export'), value: 'export' }] : []),
        ],
        { title: t('passport.title'), message: t('passport.summary', { count: passport.entries.length }) },
      )
      if (choice === 'record') {
        const status = bl.getCachedStatus()
        const health = getBatteryHealth(getConfig())
        const observation = appendPassportObservation(passport, {
          observedAt: status.status.lastRemoteStatusCheck,
          odometer: Math.max(status.status.odometer || 0, status.car.odometer || 0),
          socPercent: status.status.soc,
          range: status.status.range,
          estimatedSoh: health.currentSoh,
        })
        await quickOptions([], {
          title: t('passport.title'),
          message:
            observation && saveBatteryPassport(observation) ? t('passport.recorded') : t('passport.recordFailed'),
        })
      } else if (choice === 'verify') {
        const result = verifyBatteryPassport(passport)
        await quickOptions([], {
          title: t('passport.title'),
          message: result.valid
            ? t('passport.valid', { count: result.count, hash: result.headHash?.slice(0, 12) || '-' })
            : t('passport.invalid', { entry: result.brokenAt ?? 0 }),
        })
      } else if (choice === 'export') {
        const json = exportBatteryPassport(passport)
        if (json) await DocumentPicker.exportString(json, t('passport.fileName'))
      }
    },
  }),
)

const exportRow = connect(({ state: { health } }) => {
  if (health.estimates.length === 0) return Spacer()
  return Div([P(t('soh.export'), { color: statusColor('blue'), align: 'left' })], {
    onTap: async () => {
      const csv = buildBatteryHealthCsv(health, [t('log.csv.start'), t('soh.csv.capacity'), t('soh.csv.soh')])
      await DocumentPicker.exportString(csv, t('soh.fileName'))
    },
  })
})

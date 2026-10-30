import { getTable, Div, P, Spacer, destructiveConfirm, form, quickOptions, textInput } from 'lib/scriptable-utils'
import { getConfig, setConfig, getChargingLogConfig, ChargingLogConfig, Config } from 'config'
import { getVehicleDistanceUnit } from 'lib/format'
import { t, getLocale } from 'lib/i18n'
import { statusColor } from 'lib/theme'
import { getMonthCredits } from 'lib/carbonCredits'
import { getEcoTips } from 'lib/ecoCoach'
import { celsiusToUnit } from 'lib/weather'
import {
  ChargingSession,
  readChargingSessions,
  clearChargingLog,
  getSessionEnergy,
  getSessionCost,
  getSessionMinutes,
  getTemperatureBuckets,
  TemperatureBucket,
  getChargerStats,
  ChargerStats,
  setSessionPaid,
  setChargerName,
  nameUnknownChargers,
  getMonthlyReports,
  MonthlyReport,
  describeMonthlyReport,
  formatMonth,
  setSessionChargerKwh,
} from 'lib/chargingLog'

const RECENT_SESSIONS = 30
const BATTERY_CAPACITY_OPTIONS = [58, 63, 72.6, 74, 77.4, 84, 99.8, 110.3]
const CURRENCY_OPTIONS = ['CAD', 'USD', 'EUR', 'AUD', 'INR']

const { present, connect, setState } = getTable<{
  sessions: ChargingSession[]
}>({
  name: 'Charging Log',
})

function formatNumber(value: number, decimals = 1): string {
  return value.toLocaleString(getLocale(), { maximumFractionDigits: decimals, minimumFractionDigits: 0 })
}

function formatMoney(config: Config, value: number): string {
  return value.toLocaleString(getLocale(), { style: 'currency', currency: getChargingLogConfig(config).currency })
}

function formatDate(time: number): string {
  return new Date(time).toLocaleString(getLocale(), {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  })
}

function formatBucket(config: Config, bucket: TemperatureBucket): string {
  const unit = config.tempType
  const toUnit = (celsius: number) => Math.round(celsiusToUnit(celsius, unit))
  if (bucket.min === undefined && bucket.max !== undefined)
    return t('log.bucketBelow', { max: toUnit(bucket.max), unit })
  if (bucket.max === undefined && bucket.min !== undefined)
    return t('log.bucketAbove', { min: toUnit(bucket.min), unit })
  return t('log.bucketBetween', { min: toUnit(bucket.min || 0), max: toUnit(bucket.max || 0), unit })
}

/**
 * One line describing a session (ex: "jeu. 14 nov. 18 h 05 · 34 → 80 % · 35,6 kWh · 3,56 $ · -8 °C · CC 150 kW").
 */
function describeSession(config: Config, session: ChargingSession): string {
  const parts = [
    formatDate(session.start),
    `${session.startSoc} → ${session.endSoc} %`,
    `${formatNumber(getSessionEnergy(config, session))} kWh`,
    formatMoney(config, getSessionCost(config, session)),
  ]
  if (session.tempC !== undefined)
    parts.push(`${Math.round(celsiusToUnit(session.tempC, config.tempType))} °${config.tempType}`)
  parts.push(`${session.fast ? t('log.dc') : t('log.ac')} ${formatNumber(session.maxPowerKw, 0)} kW`)
  if (session.paid !== undefined) parts.push(t('log.paidMark'))
  if (session.open) parts.push(t('log.inProgress'))
  return parts.join(' · ')
}

/**
 * Builds the CSV export (comma separated, dot decimals, so any spreadsheet can import it).
 * @param config - App config
 * @param sessions - Charging sessions
 * @returns The CSV text
 */
export function buildChargingLogCsv(config: Config, sessions: ChargingSession[]): string {
  const csvValue = (value: string | number | undefined) =>
    value === undefined ? '' : typeof value === 'number' ? String(Math.round(value * 100) / 100) : `"${value}"`
  const header = [
    t('log.csv.start'),
    t('log.csv.end'),
    t('log.csv.minutes'),
    t('log.csv.type'),
    t('log.csv.socStart'),
    t('log.csv.socEnd'),
    t('log.csv.kwh'),
    t('log.csv.cost'),
    t('log.csv.temperature'),
    t('log.csv.maxPower'),
    t('log.csv.odometer'),
    t('log.csv.latitude'),
    t('log.csv.longitude'),
  ]
  const rows = sessions.map((session) =>
    [
      csvValue(new Date(session.start).toISOString()),
      csvValue(session.end ? new Date(session.end).toISOString() : undefined),
      csvValue(getSessionMinutes(session)),
      csvValue(session.fast ? 'DC' : 'AC'),
      csvValue(session.startSoc),
      csvValue(session.endSoc),
      csvValue(getSessionEnergy(config, session)),
      csvValue(getSessionCost(config, session)),
      csvValue(session.tempC),
      csvValue(session.maxPowerKw),
      csvValue(session.odometerStart),
      csvValue(session.latitude),
      csvValue(session.longitude),
    ].join(','),
  )
  return [header.map((value) => `"${value}"`).join(',')].concat(rows).join('\n')
}

export async function loadChargingLogScreen() {
  // name new public chargers (reverse geocoding) before showing the screen
  await nameUnknownChargers(getConfig(), getLocale())
  return present({
    defaultState: { sessions: readChargingSessions() },
    render: () => [
      pageTitle(),
      summary(),
      ecoSection(),
      monthlySection(),
      temperatureSection(),
      chargerSection(),
      recentSection(),
      Spacer({ rowHeight: 20 }),
      exportRow(),
      settingsRow(),
      clearRow(),
    ],
  })
}

const pageTitle = connect(() =>
  Div([P(t('log.title'), { font: (n) => Font.boldSystemFont(n), fontSize: 30, align: 'left' })]),
)

const summary = connect(({ state: { sessions } }) => {
  const config = getConfig()
  if (!getChargingLogConfig(config).enabled) {
    return Div([P(t('log.disabledHint'), { align: 'left', color: statusColor('orange') })], { height: 80 })
  }
  if (sessions.length === 0) return Div([P(t('log.empty'), { align: 'left' })], { height: 60 })
  const energy = sessions.reduce((total, session) => total + getSessionEnergy(config, session), 0)
  const cost = sessions.reduce((total, session) => total + getSessionCost(config, session), 0)
  return Div(
    [
      P(
        t('log.summary', {
          count: sessions.length,
          kwh: formatNumber(energy, 0),
          cost: formatMoney(config, cost),
        }),
        { align: 'left' },
      ),
    ],
    { height: 60 },
  )
})

/** Monthly report line, with the estimated carbon credits of the month when the credits are on */
function describeMonthWithCredits(config: Config, sessions: ChargingSession[], report: MonthlyReport): string {
  const credits = getMonthCredits(config, sessions, report.month)
  const base = `${formatMonth(report.month)} · ${describeMonthlyReport(config, report)}`
  return credits > 0 ? `${base} · ${t('report.credits', { credits: formatMoney(config, credits) })}` : base
}

const ecoSection = connect(({ state: { sessions } }) => {
  if (sessions.length < 2) return Spacer()
  return [
    Div([P(t('eco.title'), { font: (n) => Font.boldSystemFont(n), fontSize: 20, align: 'left' })]),
    ...getEcoTips(getConfig()).map((line) => Div([P(line, { align: 'left', fontSize: 14 })], { height: 55 })),
  ]
})

const monthlySection = connect(({ state: { sessions } }) => {
  const config = getConfig()
  const reports = getMonthlyReports(config).slice(0, 12)
  if (reports.length === 0 || sessions === undefined) return Spacer()
  return [
    Div([P(t('report.title'), { font: (n) => Font.boldSystemFont(n), fontSize: 20, align: 'left' })]),
    ...reports.map((report) =>
      Div([P(describeMonthWithCredits(config, sessions, report), { align: 'left', fontSize: 14 })], {
        height: 50,
      }),
    ),
  ]
})

const temperatureSection = connect(({ state: { sessions } }) => {
  const config = getConfig()
  const buckets = getTemperatureBuckets(config, sessions).filter((bucket) => bucket.samples > 0)
  if (buckets.length === 0) return Spacer()
  const per = getVehicleDistanceUnit(config) === 'mi' ? 'kWh/100 mi' : 'kWh/100 km'
  const rows = buckets.map((bucket) => {
    const parts = [formatBucket(config, bucket)]
    if (bucket.consumption !== undefined) parts.push(`${formatNumber(bucket.consumption)} ${per}`)
    if (bucket.rangeAtFull !== undefined)
      parts.push(
        t('log.rangeAtFull', { range: formatNumber(bucket.rangeAtFull, 0), unit: getVehicleDistanceUnit(config) }),
      )
    return P(parts.join(' · '), { align: 'left', fontSize: 15 })
  })
  return Div(
    [P(t('log.byTemperature'), { font: (n) => Font.boldSystemFont(n), fontSize: 20, align: 'left' })].concat(rows),
    { height: 40 + rows.length * 25 },
  )
})

/**
 * One line per public charger (ex: "Circuit électrique, Laval · 6 recharges · 0,42 $/kWh payé · moy. 72 kW · max 180 kW").
 */
function describeCharger(config: Config, charger: ChargerStats): string {
  const parts = [charger.name, t('log.chargerSessions', { count: charger.sessions })]
  parts.push(
    charger.paidRate !== undefined
      ? t('log.ratePaid', { rate: formatMoney(config, charger.paidRate) })
      : t('log.rateEstimated', { rate: formatMoney(config, charger.estimatedRate) }),
  )
  if (charger.averagePowerKw !== undefined) {
    parts.push(t('log.averagePower', { power: formatNumber(charger.averagePowerKw, 0) }))
  }
  parts.push(t('log.maxPower', { power: formatNumber(charger.maxPowerKw, 0) }))
  return parts.join(' · ')
}

const chargerSection = connect(({ state: { sessions } }) => {
  const config = getConfig()
  const chargers = getChargerStats(config, sessions)
  if (chargers.length === 0) return Spacer()
  return [
    Div([P(t('log.chargers'), { font: (n) => Font.boldSystemFont(n), fontSize: 20, align: 'left' })]),
    ...chargers.map((charger) =>
      Div([P(describeCharger(config, charger), { align: 'left', fontSize: 14 })], {
        height: 50,
        onTap: async () => {
          // rename the charger
          const name = await textInput(t('log.renameCharger'), { initValue: charger.name })
          if (name && name.trim()) {
            setChargerName(charger.key, name.trim())
            setState({ sessions: readChargingSessions() })
          }
        },
      }),
    ),
  ]
})

const recentSection = connect(({ state: { sessions } }) => {
  if (sessions.length === 0) return Spacer()
  const config = getConfig()
  const recent = sessions.slice(-RECENT_SESSIONS).reverse()
  return [
    Div([P(t('log.recent'), { font: (n) => Font.boldSystemFont(n), fontSize: 20, align: 'left' })]),
    ...recent.map((session) =>
      Div([P(describeSession(config, session), { align: 'left', fontSize: 14 })], {
        height: 50,
        onTap: () => editSessionPaid(session),
      }),
    ),
  ]
})

/**
 * Asks for the amount actually paid for a session (or removes it to use the estimate again).
 * @param session - Charging session
 */
async function editSessionPaid(session: ChargingSession) {
  const choice = await quickOptions(
    [
      { label: t('log.enterPaid'), value: 'enter' },
      ...(!session.fast ? [{ label: t('audit.enterChargerKwh'), value: 'charger' }] : []),
      ...(session.paid !== undefined ? [{ label: t('log.removePaid'), value: 'remove' }] : []),
    ],
    { title: describeSession(getConfig(), session) },
  )
  if (choice === 'charger') {
    // energy measured by the home charger (carbon credit reference)
    const value = await textInput(t('audit.enterChargerKwh'), {
      flavor: 'number',
      ...(session.chargerKwh !== undefined && { initValue: String(session.chargerKwh) }),
    })
    const kwh = value ? Number.parseFloat(value.replace(',', '.')) : NaN
    if (isNaN(kwh) || kwh < 0) return
    setSessionChargerKwh(session.start, kwh)
  } else if (choice === 'remove') {
    setSessionPaid(session.start, undefined)
  } else if (choice === 'enter') {
    const value = await textInput(t('log.enterPaid'), {
      flavor: 'number',
      ...(session.paid !== undefined && { initValue: String(session.paid) }),
    })
    // accept a comma as decimal separator
    const paid = value ? Number.parseFloat(value.replace(',', '.')) : NaN
    if (isNaN(paid) || paid < 0) return
    setSessionPaid(session.start, paid)
  } else {
    return
  }
  setState({ sessions: readChargingSessions() })
}

const exportRow = connect(({ state: { sessions } }) => {
  if (sessions.length === 0) return Spacer()
  return Div([P(t('log.export'), { color: statusColor('blue'), align: 'left' })], {
    onTap: async () => {
      // saved through the iOS document picker (Files app, iCloud Drive...)
      await DocumentPicker.exportString(buildChargingLogCsv(getConfig(), sessions), t('log.csvFileName'))
    },
  })
})

const settingsRow = connect(() =>
  Div([P(t('log.settings'), { color: statusColor('blue'), align: 'left' })], {
    onTap: async () => {
      await loadChargingLogConfigScreen()
      setState({ sessions: readChargingSessions() }) // re-render with the new rates / capacity
    },
  }),
)

const clearRow = connect(({ state: { sessions } }) => {
  if (sessions.length === 0) return Spacer()
  return Div([P(t('log.clear'), { color: statusColor('red'), align: 'left' })], {
    onTap: () => confirmClearChargingLog(() => setState({ sessions: [] })),
  })
})

/**
 * Charging log settings: on / off, battery capacity and rates.
 */
export async function loadChargingLogConfigScreen() {
  return await form<ChargingLogConfig>({
    title: t('config.log.title'),
    subtitle: t('config.log.subtitle'),
    onSubmit: (logConfig) => {
      const config = getConfig()
      config.chargingLogConfig = { ...getChargingLogConfig(config), ...logConfig }
      setConfig(config)
    },
    onStateChange: (state, _previousState): Partial<ChargingLogConfig> => {
      return state
    },
    isFormValid: ({ homeRate, publicDcRate, gasPrice, gasConsumption }) =>
      homeRate !== undefined &&
      homeRate >= 0 &&
      publicDcRate !== undefined &&
      publicDcRate >= 0 &&
      gasPrice !== undefined &&
      gasPrice >= 0 &&
      gasConsumption !== undefined &&
      gasConsumption > 0,
    submitButtonText: t('common.save'),
    fields: {
      enabled: {
        type: 'checkbox',
        label: t('config.log.enabled'),
        isRequired: false,
      },
      batteryCapacityKwh: {
        type: 'dropdown',
        label: t('config.log.capacity'),
        options: BATTERY_CAPACITY_OPTIONS,
        mapDisplayValue: (value) => `${value} kWh`,
        allowCustom: false,
        isRequired: true,
      },
      homeRate: {
        type: 'numberValue',
        label: t('config.log.homeRate'),
        isRequired: true,
      },
      publicDcRate: {
        type: 'numberValue',
        label: t('config.log.publicDcRate'),
        isRequired: true,
      },
      currency: {
        type: 'dropdown',
        label: t('config.log.currency'),
        options: CURRENCY_OPTIONS,
        allowCustom: false,
        isRequired: true,
      },
      gasPrice: {
        type: 'numberValue',
        label:
          getVehicleDistanceUnit(getConfig()) === 'mi' ? t('config.log.gasPriceGallon') : t('config.log.gasPriceLitre'),
        isRequired: true,
      },
      gasConsumption: {
        type: 'numberValue',
        label:
          getVehicleDistanceUnit(getConfig()) === 'mi'
            ? t('config.log.gasConsumptionMpg')
            : t('config.log.gasConsumptionL100'),
        isRequired: true,
      },
      monthlyNotification: {
        type: 'checkbox',
        label: t('config.log.monthlyNotification'),
        isRequired: false,
      },
    },
  })(getChargingLogConfig(getConfig()))
}

/**
 * Confirms then deletes the whole log.
 * @param onDone - Called after the log was deleted
 */
export function confirmClearChargingLog(onDone: () => void) {
  destructiveConfirm(t('log.confirmClear'), {
    confirmButtonTitle: t('log.clear'),
    onConfirm: () => {
      clearChargingLog()
      onDone()
    },
  })
}

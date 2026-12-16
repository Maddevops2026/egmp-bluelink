import { getTable, Div, P, Spacer, form } from 'lib/scriptable-utils'
import { getConfig, setConfig, getCarbonConfig, getChargingLogConfig, CarbonConfig, Config } from 'config'
import { t, getLocale } from 'lib/i18n'
import { statusColor } from 'lib/theme'
import { readChargingSessions, ChargingSession } from 'lib/chargingLog'
import {
  getProfitSummary,
  getCheapestPublicChargers,
  CREDIT_PROGRAMS,
  getProgramRates,
  setProgramRate,
  ProgramRate,
  getGainForecast,
  getChargerRoi,
} from 'lib/carbonCredits'
import { quickOptions, textInput, OK } from 'lib/scriptable-utils'
import { auditHomeSessions, importChargerCsv } from 'lib/sessionAudit'
import { scheduleClaimReminders, getNextClaimDate, buildClaimCsv, buildClaimHtml, formatClaimDate } from 'lib/claims'

const { present, connect, setState } = getTable<{
  sessions: ChargingSession[]
  programs: ProgramRate[]
}>({
  name: 'Charger Profitability',
})

function money(config: Config, value: number, perKwh = false): string {
  const text = value.toLocaleString(getLocale(), {
    style: 'currency',
    currency: getChargingLogConfig(config).currency,
    maximumFractionDigits: perKwh ? 3 : 2,
  })
  return perKwh ? `${text}/kWh` : text
}

function kwh(value: number): string {
  return `${Math.round(value).toLocaleString(getLocale())} kWh`
}

export async function loadProfitScreen() {
  return present({
    defaultState: { sessions: readChargingSessions(), programs: await getProgramRates(getConfig()) },
    render: () => [
      pageTitle(),
      credits(),
      recommendation(),
      roiSection(),
      forecastSection(),
      auditSection(),
      programSection(),
      claimSection(),
      Spacer({ rowHeight: 20 }),
      note(),
      settingsRow(),
    ],
  })
}

const pageTitle = connect(() =>
  Div([P(t('profit.title'), { font: (n) => Font.boldSystemFont(n), fontSize: 28, align: 'left' })]),
)

const credits = connect(({ state: { sessions } }) => {
  const config = getConfig()
  const carbon = getCarbonConfig(config)
  if (!carbon.enabled) {
    return Div([P(t('profit.disabledHint'), { align: 'left', color: statusColor('orange') })], { height: 80 })
  }
  const summary = getProfitSummary(config, sessions)
  const lines = [
    t('profit.program', { program: carbon.program, rate: money(config, carbon.creditRatePerKwh, true) }),
    t('profit.creditsThisYear', { credits: money(config, summary.creditsThisYear) }),
    t('profit.creditsForecast', { credits: money(config, summary.creditsYearForecast) }),
    t('profit.homeKwh', { kwh: kwh(summary.homeKwh), publicKwh: kwh(summary.publicKwh) }),
  ]
  return lines.map((line) => Div([P(line, { align: 'left', fontSize: 15 })], { height: 40 }))
})

const recommendation = connect(({ state: { sessions } }) => {
  const config = getConfig()
  if (!getCarbonConfig(config).enabled) return Spacer()
  const summary = getProfitSummary(config, sessions)
  const cheapest = getCheapestPublicChargers(config, sessions)
  const lines = [
    t('profit.advice', {
      home: money(config, summary.homeNetRate, true),
      public: money(config, summary.publicRate, true),
    }),
    t('profit.adviceWhen'),
  ]
  if (cheapest.length > 0) {
    lines.push(
      t('profit.cheapestPublic', {
        chargers: cheapest.map((x) => `${x.name} (${money(config, x.rate, true)})`).join(', '),
      }),
    )
  }
  return [
    Div([P(t('profit.recommendation'), { font: (n) => Font.boldSystemFont(n), fontSize: 20, align: 'left' })]),
    ...lines.map((line) => Div([P(line, { align: 'left', fontSize: 14 })], { height: 60 })),
  ]
})

/**
 * One line per program (ex: "Roulez Électrique : 0,130 $/kWh · actuel").
 */
function describeProgram(config: Config, program: ProgramRate): string {
  const parts = [
    `${program.name} : ${program.rate !== undefined ? money(config, program.rate, true) : t('credits.unknownRate')}`,
  ]
  if (program.name === getCarbonConfig(config).program) parts.push(t('credits.current'))
  else if (program.compatible) parts.push(t('credits.compatible'))
  if (program.promo) parts.push(program.promo)
  if (program.source === 'remote') parts.push(t('credits.fromSource'))
  return parts.join(' · ')
}

const roiSection = connect(({ state: { sessions } }) => {
  const config = getConfig()
  const carbon = getCarbonConfig(config)
  const roi = getChargerRoi(config, sessions)
  const header = Div([P(t('roi.title'), { font: (n) => Font.boldSystemFont(n), fontSize: 20, align: 'left' })])
  if (!roi) return [header, Div([P(t('roi.setup'), { align: 'left', fontSize: 14 })], { height: 50 })]
  const lines = [
    t('roi.cost', {
      net: money(config, roi.netCost),
      purchase: money(config, carbon.purchaseCost),
      install: money(config, carbon.installCost),
      subsidy: money(config, carbon.subsidy),
    }),
    t('roi.gains', {
      total: money(config, roi.credits + roi.savings),
      credits: money(config, roi.credits),
      savings: money(config, roi.savings),
    }),
    roi.paidBack
      ? t('roi.paidBack')
      : roi.paybackDate
        ? t('roi.payback', {
            date: roi.paybackDate.toLocaleDateString(getLocale(), { month: 'long', year: 'numeric' }),
          })
        : t('roi.noGainYet'),
  ]
  return [header, ...lines.map((line) => Div([P(line, { align: 'left', fontSize: 14 })], { height: 55 }))]
})

const forecastSection = connect(({ state: { sessions } }) => {
  const config = getConfig()
  if (!getCarbonConfig(config).enabled) return Spacer()
  const forecast = getGainForecast(config, sessions)
  if (!forecast) return Spacer()
  const lines = [
    t('forecast.yearly', {
      credits: money(config, forecast.creditsPerYear),
      kwh: kwh(forecast.homeKwhPerYear),
      days: Math.round(forecast.days),
    }),
    ...forecast.shifts
      .filter(() => forecast.publicKwhPerYear > 0)
      .map((shift) =>
        t('forecast.shift', {
          share: Math.round(shift.share * 100),
          total: money(config, shift.extraCredits + shift.extraSavings),
          credits: money(config, shift.extraCredits),
          savings: money(config, shift.extraSavings),
        }),
      ),
  ]
  return [
    Div([P(t('forecast.title'), { font: (n) => Font.boldSystemFont(n), fontSize: 20, align: 'left' })]),
    ...lines.map((line) => Div([P(line, { align: 'left', fontSize: 14 })], { height: 55 })),
  ]
})

const auditSection = connect(({ state: { sessions } }) => {
  const config = getConfig()
  if (!getCarbonConfig(config).enabled || sessions === undefined) return Spacer()
  const audit = auditHomeSessions(config)
  const missing = audit.filter((x) => x.issue === 'missing').length
  const inconsistent = audit.filter((x) => x.issue === 'inconsistent')
  const lines = [t('audit.summary', { total: audit.length, missing, inconsistent: inconsistent.length })]
  for (const entry of inconsistent.slice(0, 5)) {
    lines.push(
      t('audit.inconsistentSession', {
        date: new Date(entry.session.start).toLocaleDateString(getLocale(), { day: 'numeric', month: 'short' }),
        charger: kwh(entry.session.chargerKwh || 0),
        ratio: entry.ratio !== undefined ? entry.ratio.toLocaleString(getLocale(), { maximumFractionDigits: 2 }) : '?',
      }),
    )
  }
  return [
    Div([P(t('audit.title'), { font: (n) => Font.boldSystemFont(n), fontSize: 20, align: 'left' })]),
    ...lines.map((line) =>
      Div(
        [
          P(line, {
            align: 'left',
            fontSize: 14,
            ...(missing + inconsistent.length > 0 && { color: statusColor('orange') }),
          }),
        ],
        {
          height: 50,
        },
      ),
    ),
    Div([P(t('audit.import'), { color: statusColor('blue'), align: 'left' })], {
      onTap: async () => {
        const path = await DocumentPicker.openFile()
        let csv: string
        try {
          csv = FileManager.local().readString(path)
        } catch (_error) {
          csv = FileManager.iCloud().readString(path)
        }
        const result = importChargerCsv(getConfig(), csv)
        await OK(
          result.rows === 0
            ? t('audit.importNothing')
            : t('audit.importResult', {
                rows: result.rows,
                matched: result.matched,
                unmatched: result.unmatched.length,
              }),
        )
        setState({ sessions: readChargingSessions() })
      },
    }),
  ]
})

const programSection = connect(({ state: { programs } }) => {
  const config = getConfig()
  if (!getCarbonConfig(config).enabled) return Spacer()
  return [
    Div([P(t('credits.compareTitle'), { font: (n) => Font.boldSystemFont(n), fontSize: 20, align: 'left' })]),
    ...programs.map((program) =>
      Div([P(describeProgram(config, program), { align: 'left', fontSize: 14 })], {
        height: 45,
        onTap: () => editProgram(program),
      }),
    ),
  ]
})

/**
 * Lets the user enter a program rate, promotion and charger compatibility.
 * @param program - Program to edit
 */
async function editProgram(program: ProgramRate) {
  const choice = await quickOptions(
    [
      { label: t('credits.enterRate'), value: 'rate' },
      { label: t('credits.enterPromo'), value: 'promo' },
      { label: program.compatible ? t('credits.markIncompatible') : t('credits.markCompatible'), value: 'compatible' },
    ],
    { title: program.name },
  )
  let config = getConfig()
  if (choice === 'rate') {
    const value = await textInput(t('credits.enterRate'), {
      flavor: 'number',
      initValue: program.rate !== undefined ? String(program.rate) : '',
    })
    const rate = value ? Number.parseFloat(value.replace(',', '.')) : NaN
    if (isNaN(rate) || rate < 0) return
    config = setProgramRate(config, program.name, { rate })
  } else if (choice === 'promo') {
    const promo = await textInput(t('credits.enterPromo'), { initValue: program.promo || '' })
    config = setProgramRate(config, program.name, { promo: promo ? promo.trim() : undefined })
  } else if (choice === 'compatible') {
    config = setProgramRate(config, program.name, { compatible: !program.compatible })
  } else {
    return
  }
  setConfig(config)
  setState({ programs: await getProgramRates(config) })
}

const claimSection = connect(({ state: { sessions } }) => {
  const config = getConfig()
  const carbon = getCarbonConfig(config)
  if (!carbon.enabled || sessions === undefined) return Spacer()
  const year = new Date().getFullYear()
  const exportYear = async (format: 'csv' | 'html', forYear: number) => {
    const content = format === 'csv' ? buildClaimCsv(getConfig(), forYear) : buildClaimHtml(getConfig(), forYear)
    await DocumentPicker.exportString(content, `${t('claims.fileName', { year: forYear })}.${format}`)
  }
  const exportRow = (label: string, onTap: () => void) =>
    Div([P(label, { color: statusColor('blue'), align: 'left', fontSize: 15 })], { onTap })
  return [
    Div([P(t('claims.sectionTitle'), { font: (n) => Font.boldSystemFont(n), fontSize: 20, align: 'left' })]),
    Div(
      [
        P(
          carbon.claimReminders
            ? t('claims.next', {
                date: formatClaimDate(getNextClaimDate(config)),
                days: carbon.claimReminderDays,
              })
            : t('claims.off'),
          { align: 'left', fontSize: 14 },
        ),
      ],
      { height: 50 },
    ),
    exportRow(t('claims.exportCsv', { year }), () => exportYear('csv', year)),
    exportRow(t('claims.exportCsv', { year: year - 1 }), () => exportYear('csv', year - 1)),
    exportRow(t('claims.exportReport', { year: year - 1 }), () => exportYear('html', year - 1)),
  ]
})

const note = connect(() => Div([P(t('profit.note'), { align: 'left', fontSize: 12 })], { height: 80 }))

const settingsRow = connect(() =>
  Div([P(t('profit.settings'), { color: statusColor('blue'), align: 'left' })], {
    onTap: async () => {
      await loadCarbonConfigScreen()
      await scheduleClaimReminders(getConfig())
      setState({ sessions: readChargingSessions(), programs: await getProgramRates(getConfig()) })
    },
  }),
)

/**
 * Carbon credit settings: program, rate per kWh and charger brand.
 */
export async function loadCarbonConfigScreen() {
  return await form<Omit<CarbonConfig, 'programRates'>>({
    title: t('profit.settings'),
    subtitle: t('profit.settingsSubtitle'),
    onSubmit: (carbonConfig) => {
      const config = getConfig()
      config.carbonConfig = { ...getCarbonConfig(config), ...carbonConfig }
      setConfig(config)
    },
    onStateChange: (state, previousState): Partial<Omit<CarbonConfig, 'programRates'>> => {
      // choosing a program with a published rate fills the rate (it stays editable)
      if (state.program !== previousState.program) {
        const preset = CREDIT_PROGRAMS.find((x) => x.name === state.program)
        if (preset && preset.rate !== undefined) state.creditRatePerKwh = preset.rate
      }
      return state
    },
    isFormValid: ({ creditRatePerKwh }) => creditRatePerKwh !== undefined && creditRatePerKwh >= 0,
    submitButtonText: t('common.save'),
    fields: {
      enabled: { type: 'checkbox', label: t('profit.enabled'), isRequired: false },
      program: {
        type: 'dropdown',
        label: t('profit.programLabel'),
        options: CREDIT_PROGRAMS.map((x) => x.name),
        mapDisplayValue: (value) => (value === 'Other' ? t('profit.otherProgram') : value),
        allowCustom: false,
        isRequired: true,
      },
      creditRatePerKwh: { type: 'numberValue', label: t('profit.rateLabel'), isRequired: true },
      chargerBrand: { type: 'textInput', label: t('profit.chargerBrand'), isRequired: false },
      ratesUrl: { type: 'textInput', label: t('credits.ratesUrl'), isRequired: false },
      purchaseCost: { type: 'numberValue', label: t('roi.purchaseCost'), isRequired: false },
      installCost: { type: 'numberValue', label: t('roi.installCost'), isRequired: false },
      subsidy: { type: 'numberValue', label: t('roi.subsidy'), isRequired: false },
      installDate: { type: 'YYYMMDDDatePicker', label: t('roi.installDate'), isRequired: false },
      claimReminders: { type: 'checkbox', label: t('claims.remindersEnabled'), isRequired: false },
      claimMonth: {
        type: 'dropdown',
        label: t('claims.month'),
        options: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
        mapDisplayValue: (value) =>
          new Date(2026, Number(value) - 1, 1).toLocaleDateString(getLocale(), { month: 'long' }),
        allowCustom: false,
        isRequired: true,
      },
      claimDay: {
        type: 'dropdown',
        label: t('claims.day.label'),
        options: Array.from({ length: 28 }, (_, i) => i + 1),
        allowCustom: false,
        isRequired: true,
      },
      claimReminderDays: {
        type: 'dropdown',
        label: t('claims.reminderDays'),
        options: [3, 7, 14, 30],
        mapDisplayValue: (value) => t('claims.daysBefore', { days: value }),
        allowCustom: false,
        isRequired: true,
      },
    },
  })(getCarbonConfig(getConfig()))
}

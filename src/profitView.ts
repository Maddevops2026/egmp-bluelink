import { getTable, Div, P, Spacer, form } from 'lib/scriptable-utils'
import { getConfig, setConfig, getCarbonConfig, getChargingLogConfig, CarbonConfig, Config } from 'config'
import { t, getLocale } from 'lib/i18n'
import { statusColor } from 'lib/theme'
import { readChargingSessions, ChargingSession } from 'lib/chargingLog'
import { getProfitSummary, getCheapestPublicChargers, CREDIT_PROGRAMS } from 'lib/carbonCredits'

const { present, connect, setState } = getTable<{
  sessions: ChargingSession[]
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
    defaultState: { sessions: readChargingSessions() },
    render: () => [pageTitle(), credits(), recommendation(), Spacer({ rowHeight: 20 }), note(), settingsRow()],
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

const note = connect(() => Div([P(t('profit.note'), { align: 'left', fontSize: 12 })], { height: 80 }))

const settingsRow = connect(() =>
  Div([P(t('profit.settings'), { color: statusColor('blue'), align: 'left' })], {
    onTap: async () => {
      await loadCarbonConfigScreen()
      setState({ sessions: readChargingSessions() })
    },
  }),
)

/**
 * Carbon credit settings: program, rate per kWh and charger brand.
 */
export async function loadCarbonConfigScreen() {
  return await form<CarbonConfig>({
    title: t('profit.settings'),
    subtitle: t('profit.settingsSubtitle'),
    onSubmit: (carbonConfig) => {
      const config = getConfig()
      config.carbonConfig = { ...getCarbonConfig(config), ...carbonConfig }
      setConfig(config)
    },
    onStateChange: (state, previousState): Partial<CarbonConfig> => {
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
    },
  })(getCarbonConfig(getConfig()))
}

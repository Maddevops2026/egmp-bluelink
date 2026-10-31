import { getChargingLogConfig, getConfig } from './config'
import { getLocale, t } from './lib/i18n'
import { OK, quickOptions } from './lib/scriptable-utils'
import { simulateTripScenario, splitExpenses } from './lib/tripTools'

function parseNumber(value: string): number {
  const normalized = value.trim().replace(',', '.')
  return /^-?\d+(?:\.\d+)?$/.test(normalized) ? Number(normalized) : NaN
}

/**
 * Builds the message of an alert whose text fields are pre-filled with example values.
 * A pre-filled field hides its placeholder, so each field's label is listed in order
 * below the prompt instead.
 * @param prompt - The explanation shown first
 * @param labels - One label per text field, in the order the fields appear
 */
function messageWithFieldGuide(prompt: string, labels: string[]): string {
  const guide = labels.map((label, index) => `${index + 1}. ${label}`).join('\n')
  return `${prompt}\n\n${guide}`
}

export async function showTripSandbox() {
  const first = new Alert()
  first.title = t('tripTools.sandbox')
  first.message = messageWithFieldGuide(t('tripTools.sandboxPrompt'), [
    t('tripTools.soc'),
    t('tripTools.reserve'),
    t('tripTools.distance'),
  ])
  first.addTextField(t('tripTools.soc'), '80')
  first.addTextField(t('tripTools.reserve'), '20')
  first.addTextField(t('tripTools.distance'), '200')
  first.addAction(t('common.ok'))
  first.addCancelAction(t('common.cancel'))
  if ((await first.presentAlert()) === -1) return
  const second = new Alert()
  second.title = t('tripTools.sandbox')
  second.message = messageWithFieldGuide(t('tripTools.conditionsPrompt'), [
    t('tripTools.baseline'),
    t('tripTools.temperature'),
    t('tripTools.speed'),
  ])
  second.addTextField(t('tripTools.baseline'), '20')
  second.addTextField(t('tripTools.temperature'), '20')
  second.addTextField(t('tripTools.speed'), '90')
  second.addAction(t('common.ok'))
  second.addCancelAction(t('common.cancel'))
  if ((await second.presentAlert()) === -1) return
  const input = {
    soc: parseNumber(first.textFieldValue(0)),
    reserve: parseNumber(first.textFieldValue(1)),
    distanceKm: parseNumber(first.textFieldValue(2)),
    baselineConsumption: parseNumber(second.textFieldValue(0)),
    temperatureC: parseNumber(second.textFieldValue(1)),
    speedKmh: parseNumber(second.textFieldValue(2)),
    capacityKwh: getChargingLogConfig(getConfig()).batteryCapacityKwh,
  }
  const result = simulateTripScenario(input)
  if (!result) {
    await OK(t('tripTools.sandbox'), { message: t('tripTools.invalidScenario') })
    return
  }
  const format = (value: number) => value.toLocaleString(getLocale(), { maximumFractionDigits: 1 })
  await OK(t('tripTools.sandbox'), {
    message: `${t('tripTools.scenarioResult', { distance: format(input.distanceKm), range: format(result.range), consumption: format(result.consumption), energy: format(result.energy), reserve: format(input.reserve), soc: format(input.soc), capacity: format(input.capacityKwh), baseline: format(input.baselineConsumption), temperature: format(input.temperatureC), speed: format(input.speedKmh) })}\n\n${t('tripTools.scenarioDisclaimer')}`,
  })
}

export async function showExpenseSplit() {
  const prompt = new Alert()
  prompt.title = t('tripTools.expenses')
  prompt.message = messageWithFieldGuide(t('tripTools.expensesPrompt'), [t('tripTools.amounts'), t('tripTools.people')])
  prompt.addTextField(t('tripTools.amounts'), '23.50+12')
  prompt.addTextField(t('tripTools.people'), '3')
  prompt.addAction(t('common.ok'))
  prompt.addCancelAction(t('common.cancel'))
  if ((await prompt.presentAlert()) === -1) return
  const split = splitExpenses(prompt.textFieldValue(0), prompt.textFieldValue(1))
  if (!split) {
    await OK(t('tripTools.expenses'), { message: t('tripTools.invalidExpenses') })
    return
  }
  const money = (cents: number) =>
    (cents / 100).toLocaleString(getLocale(), { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  const details = split.extraPeople
    ? t('tripTools.expenseRemainder', {
        extraPeople: split.extraPeople,
        higher: money(split.lowerCents + 1),
        others: split.people - split.extraPeople,
        lower: money(split.lowerCents),
      })
    : t('tripTools.expenseEqual', { people: split.people, amount: money(split.lowerCents) })
  await OK(t('tripTools.expenses'), {
    message: `${t('tripTools.expenseTotal', { total: money(split.totalCents) })}\n\n${details}\n\n${t('tripTools.expensesDisclaimer')}`,
  })
}

export function buildAssistanceCard(symptoms: string): string {
  const description = symptoms.trim().slice(0, 200)
  return [
    t('tripTools.assistanceCard'),
    description ? t('tripTools.assistanceDescription', { description }) : t('tripTools.assistanceNoDescription'),
    t('tripTools.assistanceDisclaimer'),
  ].join('\n\n')
}

export async function showBreakdownKit() {
  const choice = await quickOptions([{ label: t('tripTools.prepareCard'), value: 'card' }], {
    title: t('tripTools.breakdown'),
    message: t('tripTools.checklist'),
    presentAsSheet: false,
  })
  if (choice !== 'card') return
  const prompt = new Alert()
  prompt.title = t('tripTools.assistanceCard')
  prompt.message = t('tripTools.assistancePrompt')
  prompt.addTextField(t('tripTools.symptoms'))
  prompt.addAction(t('common.ok'))
  prompt.addCancelAction(t('common.cancel'))
  if ((await prompt.presentAlert()) === -1) return
  const symptoms = prompt.textFieldValue(0).trim()
  if (symptoms.length > 200) {
    await OK(t('tripTools.assistanceCard'), { message: t('tripTools.tooLong') })
    return
  }
  const card = buildAssistanceCard(symptoms)
  const selected = await quickOptions([{ label: t('practical.share'), value: 'share' }], {
    title: t('practical.preview'),
    message: card,
    presentAsSheet: false,
  })
  if (selected === 'share') await ShareSheet.present([card])
}

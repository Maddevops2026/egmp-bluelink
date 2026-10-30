import { getLocale, t } from './lib/i18n'
import {
  correctionFor,
  readForecastRecords,
  validConsumption,
  validProfile,
  type ForecastRecord,
} from './lib/learningLab'
import { OK, quickOptions } from './lib/scriptable-utils'

function forecastKey() {
  return `egmp-forecast-learning-${Script.name().replaceAll(' ', '')}`
}

function loadForecasts(): ForecastRecord[] {
  try {
    if (!Keychain.contains(forecastKey())) return []
    return readForecastRecords(JSON.parse(Keychain.get(forecastKey())))
  } catch (_error) {
    return []
  }
}

function saveForecasts(records: ForecastRecord[]) {
  Keychain.set(forecastKey(), JSON.stringify(records.slice(-100)))
}

function number(value: string) {
  const input = value.trim().replace(',', '.')
  return /^\d+(?:\.\d+)?$/.test(input) ? Number(input) : NaN
}

function format(value: number) {
  return value.toLocaleString(getLocale(), { maximumFractionDigits: 1 })
}

export async function showForecastLearning() {
  const records = loadForecasts()
  const pending = records
    .map((record, index) => ({ record, index }))
    .filter(({ record }) => record.observed === undefined)
  const choice = await quickOptions(
    [
      { label: t('learning.newForecast'), value: 'new' },
      ...(pending.length ? [{ label: t('learning.complete'), value: 'complete' }] : []),
      ...(records.length ? [{ label: t('learning.delete'), value: 'delete' }] : []),
    ],
    { title: t('learning.title'), message: t('learning.warning'), presentAsSheet: false },
  )
  if (choice === 'new') {
    const prompt = new Alert()
    prompt.title = t('learning.newForecast')
    prompt.message = t('learning.newPrompt')
    prompt.addTextField(t('learning.profile'))
    prompt.addTextField(t('learning.baseline'), '20')
    prompt.addTextField(t('learning.energy'), '40')
    prompt.addAction(t('common.ok'))
    prompt.addCancelAction(t('common.cancel'))
    if ((await prompt.presentAlert()) === -1) return
    const profile = prompt.textFieldValue(0).trim()
    const baseline = number(prompt.textFieldValue(1))
    const energy = number(prompt.textFieldValue(2))
    if (
      !validProfile(profile) ||
      !validConsumption(baseline) ||
      !Number.isFinite(energy) ||
      energy <= 0 ||
      energy > 200
    ) {
      await OK(t('learning.title'), { message: t('learning.invalid') })
      return
    }
    const correction = correctionFor(records, profile, Date.now())
    const predicted = Math.max(5, Math.min(100, baseline * (correction?.factor ?? 1)))
    const result = correction
      ? t('learning.corrected', {
          predicted: format(predicted),
          count: correction.count,
          error: format(correction.error),
        })
      : t('learning.uncorrected', { predicted: format(predicted) })
    const confirm = await quickOptions([{ label: t('learning.save'), value: 'save' }], {
      title: t('learning.newForecast'),
      message: `${result}\n\n${t('learning.range', { range: format((energy * 100) / predicted), energy: format(energy) })}\n\n${t('learning.warning')}`,
      presentAsSheet: false,
    })
    if (confirm === 'save') {
      saveForecasts([...records, { profile, baseline, predicted, createdAt: Date.now() }])
      await OK(t('learning.title'), { message: t('innovation.savedLocal') })
    }
  } else if (choice === 'complete') {
    const selected = await quickOptions(
      pending.map(({ record, index }) => ({
        label: `${record.profile} — ${new Date(record.createdAt).toLocaleString(getLocale())} — ${format(record.predicted)} kWh/100 km`,
        value: String(index),
      })),
      { title: t('learning.select'), presentAsSheet: false },
    )
    if (selected === null || selected === undefined) return
    const index = Number(selected)
    const record = records[index]
    if (!record || record.observed !== undefined) return
    const prompt = new Alert()
    prompt.title = t('learning.complete')
    prompt.message = t('learning.observedPrompt')
    prompt.addTextField(t('learning.observed'))
    prompt.addAction(t('common.ok'))
    prompt.addCancelAction(t('common.cancel'))
    if ((await prompt.presentAlert()) === -1) return
    const observed = number(prompt.textFieldValue(0))
    if (!validConsumption(observed)) {
      await OK(t('learning.title'), { message: t('learning.invalid') })
      return
    }
    records[index] = { ...record, observed }
    saveForecasts(records)
    await OK(t('learning.title'), {
      message: t('learning.comparison', {
        predicted: format(record.predicted),
        observed: format(observed),
        error: format(observed - record.predicted),
      }),
    })
  } else if (choice === 'delete') {
    const confirm = await quickOptions([{ label: t('innovation.confirmClear'), value: 'delete' }], {
      title: t('learning.delete'),
      message: t('learning.deleteWarning'),
      presentAsSheet: false,
    })
    if (confirm === 'delete') Keychain.remove(forecastKey())
  }
}

export async function showV2lMutualAid() {
  const choice = await quickOptions(
    [
      { label: t('aid.offer'), value: 'offer' },
      { label: t('aid.request'), value: 'request' },
    ],
    { title: t('aid.title'), message: t('aid.warning'), presentAsSheet: false },
  )
  if (choice !== 'offer' && choice !== 'request') return
  const prompt = new Alert()
  prompt.title = t('aid.title')
  prompt.message = t('aid.prompt')
  prompt.addTextField(t('aid.details'))
  prompt.addAction(t('common.ok'))
  prompt.addCancelAction(t('common.cancel'))
  if ((await prompt.presentAlert()) === -1) return
  const details = prompt.textFieldValue(0).trim()
  if (
    details.length > 200 ||
    [...details].some((character) => character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127)
  ) {
    await OK(t('aid.title'), { message: t('aid.invalid') })
    return
  }
  const card = [t(choice === 'offer' ? 'aid.offerText' : 'aid.requestText'), details, t('aid.cardWarning')]
    .filter(Boolean)
    .join('\n\n')
  const confirm = await quickOptions([{ label: t('practical.share'), value: 'share' }], {
    title: t('practical.preview'),
    message: card,
    presentAsSheet: false,
  })
  if (confirm === 'share') await ShareSheet.present([card])
}

export async function showBreakdownLab() {
  const scenario = await quickOptions(
    [
      { label: t('lab.lowBattery'), value: 'battery' },
      { label: t('lab.charging'), value: 'charging' },
      { label: t('lab.smoke'), value: 'smoke' },
    ],
    { title: t('lab.title'), message: t('lab.warning'), presentAsSheet: false },
  )
  if (!scenario) return
  const question =
    scenario === 'battery'
      ? 'lab.batteryQuestion'
      : scenario === 'charging'
        ? 'lab.chargingQuestion'
        : 'lab.smokeQuestion'
  const safe =
    scenario === 'battery' ? 'lab.batterySafe' : scenario === 'charging' ? 'lab.chargingSafe' : 'lab.smokeSafe'
  const unsafe =
    scenario === 'battery' ? 'lab.batteryUnsafe' : scenario === 'charging' ? 'lab.chargingUnsafe' : 'lab.smokeUnsafe'
  const answer = await quickOptions(
    [
      { label: t(safe), value: 'safe' },
      { label: t(unsafe), value: 'unsafe' },
    ],
    { title: t('lab.title'), message: t(question), presentAsSheet: false },
  )
  if (!answer) return
  const feedback =
    scenario === 'battery'
      ? 'lab.batteryFeedback'
      : scenario === 'charging'
        ? 'lab.chargingFeedback'
        : 'lab.smokeFeedback'
  await OK(t('lab.title'), {
    message: `${t(answer === 'safe' ? 'lab.correct' : 'lab.incorrect')}\n\n${t(feedback)}\n\n${t('lab.warning')}`,
  })
}

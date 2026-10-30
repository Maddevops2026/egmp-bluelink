import { getLocale, t } from './lib/i18n'
import { createDecisionTrace, replayDecisionTrace, type DecisionTrace } from './lib/decisionTrace'
import { parseSharedCars, planSharedCharging } from './lib/sharedCharging'
import { OK, quickOptions } from './lib/scriptable-utils'

function traceKey() {
  return `egmp-decision-traces-${Script.name().replaceAll(' ', '')}`
}

function readTraces(): DecisionTrace[] | undefined {
  try {
    if (!Keychain.contains(traceKey())) return []
    const data: unknown = JSON.parse(Keychain.get(traceKey()))
    if (!Array.isArray(data) || data.length > 20) return undefined
    const records = data.map((item) => replayDecisionTrace(item)?.trace)
    return records.some((item) => !item) ? undefined : (records as DecisionTrace[])
  } catch (_error) {
    return undefined
  }
}

function describeTrace(trace: DecisionTrace, result: DecisionTrace['result']): string {
  const input = trace.input
  const formatDate = (time: number) =>
    time > 0 && time <= 8640000000000000 ? new Date(time).toLocaleString(getLocale()) : t('common.unknown')
  const range =
    result.rangeAssessment === 'sufficient'
      ? 'trace.rangeSufficient'
      : result.rangeAssessment === 'insufficient'
        ? 'trace.rangeInsufficient'
        : 'trace.rangeUnknown'
  const charge =
    result.charge === 'atTarget'
      ? 'trace.chargeAtTarget'
      : result.charge === 'possible'
        ? 'trace.chargePossible'
        : result.charge === 'late'
          ? 'trace.chargeLate'
          : 'trace.chargeUnknown'
  return [
    t('trace.times', {
      created: formatDate(input.now),
      observed: formatDate(input.statusTime),
      departure: formatDate(input.departure),
    }),
    t('trace.inputs', {
      soc: input.soc,
      range: input.range,
      distance: input.distance ?? '—',
      unit: trace.unit,
      target: input.target ?? '—',
      capacity: input.batteryCapacityKwh,
      power: input.chargerKw,
    }),
    t(result.statusFresh ? 'trace.statusFresh' : 'trace.statusStale'),
    t(range),
    t(charge),
    ...(result.chargeFinish !== undefined && result.latestStart !== undefined
      ? [t('trace.timesResult', { finish: formatDate(result.chargeFinish), latest: formatDate(result.latestStart) })]
      : []),
    t('trace.assumptions'),
  ].join('\n')
}

async function offerCorruptDeletion() {
  const confirm = await quickOptions([{ label: t('trace.deleteAll'), value: 'delete' }], {
    title: t('trace.title'),
    message: t('trace.corrupt'),
    presentAsSheet: false,
  })
  if (confirm === 'delete') {
    const approval = await quickOptions([{ label: t('innovation.confirmClear'), value: 'delete' }], {
      title: t('trace.deleteAll'),
      message: t('trace.deleteWarning'),
      presentAsSheet: false,
    })
    if (approval === 'delete') {
      try {
        Keychain.remove(traceKey())
      } catch (_error) {
        await OK(t('trace.title'), { message: t('trace.error') })
      }
    }
  }
}

export async function saveDecisionTrace(trace: DecisionTrace) {
  const traces = readTraces()
  if (!traces) {
    await offerCorruptDeletion()
    return
  }
  const approved = await quickOptions([{ label: t('trace.save'), value: 'save' }], {
    title: t('trace.title'),
    message: t('trace.saveWarning'),
    presentAsSheet: false,
  })
  if (approved !== 'save') return
  try {
    Keychain.set(traceKey(), JSON.stringify([...traces, trace].slice(-20)))
    await OK(t('trace.title'), { message: t('trace.saved') })
  } catch (_error) {
    await OK(t('trace.title'), { message: t('trace.error') })
  }
}

export async function showDecisionTraces() {
  const traces = readTraces()
  if (!traces) {
    await offerCorruptDeletion()
    return
  }
  if (!traces.length) {
    await OK(t('trace.title'), { message: t('trace.empty') })
    return
  }
  const selected = await quickOptions(
    [
      ...traces.map((trace, index) => ({
        label: `${index + 1}. ${new Date(trace.input.now).toLocaleString(getLocale())}`,
        value: String(index),
      })),
      { label: t('trace.deleteAll'), value: 'delete' },
    ],
    { title: t('trace.title'), message: t('trace.scope'), presentAsSheet: false },
  )
  if (selected === null) return
  if (selected === 'delete') {
    const confirm = await quickOptions([{ label: t('innovation.confirmClear'), value: 'delete' }], {
      title: t('trace.deleteAll'),
      message: t('trace.deleteWarning'),
      presentAsSheet: false,
    })
    if (confirm === 'delete') {
      try {
        Keychain.remove(traceKey())
      } catch (_error) {
        await OK(t('trace.title'), { message: t('trace.error') })
      }
    }
    return
  }
  const record = traces[Number(selected)]
  const replay = record && replayDecisionTrace(record)
  if (!replay) return
  const json = JSON.stringify(replay.trace, null, 2)
  const details = describeTrace(replay.trace, replay.trace.result)
  const comparison = replay.matches
    ? ''
    : `\n\n${t('trace.replayResult')}\n${describeTrace(replay.trace, replay.replay)}`
  const choice = await quickOptions([{ label: t('practical.share'), value: 'share' }], {
    title: t('trace.title'),
    message: `${t(replay.matches ? 'trace.same' : 'trace.different')}\n\n${t('trace.scope')}\n\n${details}${comparison}`,
    presentAsSheet: false,
  })
  if (choice === 'share') {
    const confirm = await quickOptions([{ label: t('practical.share'), value: 'share' }], {
      title: t('practical.preview'),
      message: `${t('trace.shareWarning')}\n\n${json}`,
      presentAsSheet: false,
    })
    if (confirm === 'share') await ShareSheet.present([json])
  }
}

export async function showSharedChargerPlan() {
  const prompt = new Alert()
  prompt.title = t('shared.title')
  prompt.message = t('shared.prompt')
  prompt.addTextField(t('shared.power'), '7.2')
  prompt.addTextField(t('shared.cars'), 'A/75/40/80/7.2/8;B/60/50/80/7.2/12')
  prompt.addAction(t('common.ok'))
  prompt.addCancelAction(t('common.cancel'))
  if ((await prompt.presentAlert()) === -1) return
  const powerText = prompt.textFieldValue(0).trim().replace(',', '.')
  const cars = parseSharedCars(prompt.textFieldValue(1))
  const result = cars && /^\d+(?:\.\d+)?$/.test(powerText) ? planSharedCharging(cars, Number(powerText)) : undefined
  if (!result) {
    await OK(t('shared.title'), { message: t('shared.invalid') })
    return
  }
  const format = (value: number) => value.toLocaleString(getLocale(), { maximumFractionDigits: 2 })
  const lines = result.map((car) =>
    t('shared.slot', {
      name: car.name,
      start: format(car.startHours),
      end: format(car.endHours),
      energy: format(car.energy),
      deadline: format(car.deadlineHours),
      status: t(car.onTime ? 'shared.onTime' : 'shared.late'),
    }),
  )
  await OK(t('shared.title'), { message: `${lines.join('\n\n')}\n\n${t('shared.warning')}` })
}

export { createDecisionTrace }

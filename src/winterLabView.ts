import { getLocale, t, type TranslationKey } from './lib/i18n'
import { OK, quickOptions } from './lib/scriptable-utils'
import {
  compareWinterTrials,
  MAX_WINTER_TRIALS,
  readWinterState,
  validWinterExperiment,
  validWinterStart,
  validWinterTrial,
  winterEnergy,
  winterNumber,
  type WinterExperiment,
  type WinterStart,
  type WinterState,
  type WinterTrial,
} from './lib/winterLab'

let open = false
const key = () => `egmp-winter-lab-${Script.name().replaceAll(' ', '')}`
const fmt = (value: number) => value.toLocaleString(getLocale(), { maximumFractionDigits: 1 })
const menu = (options: { label: string; value: string }[], message: string) =>
  quickOptions(options, { title: t('winter.title'), message, presentAsSheet: false })
const option = (label: TranslationKey, value: string) => ({ label: t(label), value })
const notice = (message: string) => OK(t('winter.title'), { message })

async function fields(message: TranslationKey, labels: TranslationKey[]): Promise<string[] | undefined> {
  const alert = new Alert()
  alert.title = t('winter.title')
  alert.message = t(message)
  labels.forEach((label) => alert.addTextField(t(label)))
  alert.addAction(t('common.ok'))
  alert.addCancelAction(t('common.cancel'))
  if ((await alert.presentAlert()) === -1) return undefined
  return labels.map((_, index) => alert.textFieldValue(index).trim())
}

function save(state: WinterState) {
  readWinterState(state, Date.now())
  Keychain.set(key(), JSON.stringify(state))
}

function summary(e: WinterExperiment) {
  return t('winter.profile', {
    vehicle: e.vehicle,
    route: e.route,
    capacity: fmt(e.capacityKwh),
    distance: fmt(e.distanceKm),
    cabin: fmt(e.cabinC),
    a: e.preheatA,
    b: e.preheatB,
  })
}

async function createExperiment() {
  const profile = await fields('winter.setupProfile', ['winter.vehicle', 'winter.route', 'winter.capacity'])
  if (!profile) return
  const routines = await fields('winter.setupRoutines', [
    'winter.distance',
    'winter.cabin',
    'winter.routineA',
    'winter.routineB',
  ])
  if (!routines) return
  const experiment: WinterExperiment = {
    vehicle: profile[0]!,
    route: profile[1]!,
    capacityKwh: winterNumber(profile[2]!),
    distanceKm: winterNumber(routines[0]!),
    cabinC: winterNumber(routines[1]!),
    preheatA: winterNumber(routines[2]!),
    preheatB: winterNumber(routines[3]!),
  }
  if (!validWinterExperiment(experiment)) return notice(t('winter.invalidProfile'))
  if ((await menu([option('winter.save', 'save')], `${summary(experiment)}\n\n${t('winter.protocol')}`)) !== 'save')
    return
  save({ schema: 1, experiment, trials: [] })
  await notice(t('winter.saved'))
}

async function startTrial(state: WinterState) {
  if (state.trials.length >= MAX_WINTER_TRIALS) return notice(t('winter.full'))
  const e = state.experiment
  const last = state.trials[state.trials.length - 1]
  const recommended = last?.routine === 'A' ? 'B' : 'A'
  const routine = await menu(
    [
      { label: `A — ${e.preheatA} min`, value: 'A' },
      { label: `B — ${e.preheatB} min`, value: 'B' },
    ],
    t('winter.alternate', { routine: recommended }),
  )
  if (routine !== 'A' && routine !== 'B') return
  const plugged = await menu(
    [option('winter.plugged', 'yes'), option('winter.unplugged', 'no')],
    t('winter.plugPrompt'),
  )
  if (plugged !== 'yes' && plugged !== 'no') return
  const readings = await fields('winter.startPrompt', ['winter.soc', 'winter.odometer', 'winter.temperature'])
  if (!readings) return
  const pending: WinterStart = {
    routine,
    plugged: plugged === 'yes',
    startedAt: Date.now(),
    soc: winterNumber(readings[0]!),
    odometerKm: winterNumber(readings[1]!),
    temperatureC: winterNumber(readings[2]!),
  }
  if (!validWinterStart(pending, Date.now())) return notice(t('winter.invalidStart'))
  save({ ...state, pending })
  await notice(t('winter.started', { routine, minutes: routine === 'A' ? e.preheatA : e.preheatB, cabin: e.cabinC }))
}

async function finishTrial(state: WinterState) {
  const pending = state.pending
  if (!pending) return
  if ((await menu([option('winter.followed', 'yes')], t('winter.finishProtocol'))) !== 'yes') return
  const readings = await fields('winter.endPrompt', [
    'winter.endSoc',
    'winter.endOdometer',
    'winter.drivingMinutes',
    'winter.comfort',
  ])
  if (!readings) return
  let gridKwh = 0
  if (pending.plugged) {
    const grid = await fields('winter.gridPrompt', ['winter.grid'])
    if (!grid) return
    gridKwh = winterNumber(grid[0]!)
  }
  const trial: WinterTrial = {
    ...pending,
    endedAt: Date.now(),
    endSoc: winterNumber(readings[0]!),
    endOdometerKm: winterNumber(readings[1]!),
    drivingMinutes: winterNumber(readings[2]!),
    comfort: winterNumber(readings[3]!),
    gridKwh,
  }
  if (!validWinterTrial(state.experiment, trial, Date.now())) return notice(t('winter.invalidEnd'))
  const next: WinterState = { schema: 1, experiment: state.experiment, trials: [...state.trials, trial] }
  save(next)
  await notice(t('winter.finished', { energy: fmt(winterEnergy(state.experiment, trial)), routine: trial.routine }))
}

async function showReport(state: WinterState) {
  const result = compareWinterTrials(state, Date.now())
  const signal: TranslationKey =
    result.signal === 'insufficient'
      ? 'winter.insufficient'
      : result.signal === 'inconclusive'
        ? 'winter.inconclusive'
        : 'winter.signal'
  const comparison = result.pairs
    ? t('winter.results', {
        delta: fmt(result.meanDelta),
        lower: fmt(result.lower),
        upper: fmt(result.upper),
        comfortA: fmt(result.comfortA),
        comfortB: fmt(result.comfortB),
      })
    : ''
  await notice(
    [
      summary(state.experiment),
      t(signal, { routine: result.signal }),
      t('winter.counts', { pairs: result.pairs, unpaired: result.unpaired }),
      comparison,
      t('winter.matching'),
      t('winter.limits'),
    ]
      .filter(Boolean)
      .join('\n\n'),
  )
}

async function showHistory(state: WinterState) {
  const selected = await menu(
    state.trials.map((trial, index) => ({
      label: `${trial.routine} — ${new Date(trial.startedAt).toLocaleString(getLocale())} — ${fmt(winterEnergy(state.experiment, trial))} kWh`,
      value: String(index),
    })),
    t('winter.historyPrompt'),
  )
  if (selected === null || selected === undefined) return
  const index = Number(selected)
  const trial = state.trials[index]
  if (!trial) return
  const details = t('winter.trialDetails', {
    routine: trial.routine,
    temperature: fmt(trial.temperatureC),
    distance: fmt(trial.endOdometerKm - trial.odometerKm),
    start: fmt(trial.soc),
    end: fmt(trial.endSoc),
    grid: fmt(trial.gridKwh),
    driving: fmt(trial.drivingMinutes),
    comfort: trial.comfort,
  })
  if ((await menu([option('winter.deleteTrial', 'delete')], details)) !== 'delete') return
  if ((await menu([option('winter.confirmDelete', 'yes')], t('winter.deleteTrialWarning'))) !== 'yes') return
  save({ ...state, trials: state.trials.filter((_, i) => i !== index) })
  await notice(t('winter.saved'))
}

export async function showWinterLab() {
  if (open) return
  open = true
  try {
    let state: WinterState | undefined
    try {
      if (Keychain.contains(key())) state = readWinterState(JSON.parse(Keychain.get(key())), Date.now())
    } catch (_error) {
      if ((await menu([option('winter.confirmDelete', 'delete')], t('winter.corrupt'))) === 'delete')
        Keychain.remove(key())
      return
    }
    if (!state) {
      if ((await menu([option('winter.create', 'create')], t('winter.intro'))) === 'create') await createExperiment()
      return
    }
    const choice = await menu(
      [
        option(state.pending ? 'winter.finish' : 'winter.start', state.pending ? 'finish' : 'start'),
        option('winter.report', 'report'),
        ...(state.trials.length ? [option('winter.history', 'history')] : []),
        ...(state.pending ? [option('winter.discard', 'discard')] : []),
        option('winter.deleteAll', 'delete'),
      ],
      `${summary(state.experiment)}\n\n${t('winter.intro')}`,
    )
    if (choice === 'start') await startTrial(state)
    else if (choice === 'finish') await finishTrial(state)
    else if (choice === 'report') await showReport(state)
    else if (choice === 'history') await showHistory(state)
    else if (choice === 'discard') {
      if ((await menu([option('winter.confirmDelete', 'yes')], t('winter.discardWarning'))) !== 'yes') return
      save({ schema: 1, experiment: state.experiment, trials: state.trials })
      await notice(t('winter.saved'))
    } else if (choice === 'delete') {
      if ((await menu([option('winter.confirmDelete', 'yes')], t('winter.deleteWarning'))) !== 'yes') return
      Keychain.remove(key())
      await notice(t('winter.deleted'))
    }
  } catch (_error) {
    await notice(t('winter.storageError'))
  } finally {
    open = false
  }
}

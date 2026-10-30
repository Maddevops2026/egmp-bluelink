import { getChargingLogConfig, getConfig } from './config'
import type { Bluelink } from './lib/bluelink-regions/base'
import { readChargingSessions } from './lib/chargingLog'
import { statusRadar } from './lib/dataRadar'
import { getLocale, t } from './lib/i18n'
import { auditCharge, parseResilienceDays, simulateResilience } from './lib/resilienceAudit'
import { OK, quickOptions } from './lib/scriptable-utils'

function parseNumber(value: string) {
  const normalized = value.trim().replace(',', '.')
  return /^\d+(?:\.\d+)?$/.test(normalized) ? Number(normalized) : NaN
}

function format(value: number, precision = 1) {
  return value.toLocaleString(getLocale(), { maximumFractionDigits: precision })
}

export async function showDataRadar(bl: Bluelink) {
  const status = bl.getCachedStatus().status
  const report = statusRadar(status, getChargingLogConfig(getConfig()).batteryCapacityKwh, Date.now())
  await OK(t('radar.title'), { message: `${report}\n\n${t('radar.notChecked')}` })
}

export async function showResiliencePlan() {
  const start = new Alert()
  start.title = t('resilience.title')
  start.message = t('resilience.prompt')
  start.addTextField(t('resilience.capacity'), '75')
  start.addTextField(t('resilience.soc'), '80')
  start.addTextField(t('resilience.reserve'), '20')
  start.addTextField(t('resilience.consumption'), '20')
  start.addAction(t('common.ok'))
  start.addCancelAction(t('common.cancel'))
  if ((await start.presentAlert()) === -1) return
  const schedule = new Alert()
  schedule.title = t('resilience.title')
  schedule.message = t('resilience.schedulePrompt')
  schedule.addTextField(t('resilience.schedule'), '40/2/10/0;60/0/10/1')
  schedule.addAction(t('common.ok'))
  schedule.addCancelAction(t('common.cancel'))
  if ((await schedule.presentAlert()) === -1) return
  const days = parseResilienceDays(schedule.textFieldValue(0))
  const result =
    days &&
    simulateResilience({
      capacity: parseNumber(start.textFieldValue(0)),
      soc: parseNumber(start.textFieldValue(1)),
      reserve: parseNumber(start.textFieldValue(2)),
      consumption: parseNumber(start.textFieldValue(3)),
      days,
    })
  if (!result) {
    await OK(t('resilience.title'), { message: t('resilience.invalid') })
    return
  }
  const lines = result.results.map(
    (day) =>
      `${t('resilience.day', { day: day.day, soc: format(day.soc) })}${day.chargingSkipped ? ` ${t('resilience.outage')}` : ''}`,
  )
  if (result.failure) {
    const step =
      result.failure.step === 'initial'
        ? 'resilience.initialFailure'
        : result.failure.step === 'drive'
          ? 'resilience.driveFailure'
          : 'resilience.v2lFailure'
    lines.push(t(step, { day: result.failure.day }))
  } else {
    lines.push(t('resilience.completed'))
  }
  await OK(t('resilience.title'), { message: `${lines.join('\n')}\n\n${t('resilience.warning')}` })
}

export async function showChargeAudit() {
  const now = Date.now()
  const history = readChargingSessions()
  const sessions = history
    .filter((session) => !session.open && Number.isFinite(session.start) && session.start > 0 && session.start <= now)
    .sort((first, second) => second.start - first.start)
    .slice(0, 20)
  if (!sessions.length) {
    await OK(t('chargeAudit.title'), { message: t('chargeAudit.noSessions') })
    return
  }
  const selection = await quickOptions(
    sessions.map((session, index) => ({
      label: `${new Date(session.start).toLocaleString(getLocale())} — ${session.startSoc} → ${session.endSoc} %`,
      value: String(index),
    })),
    { title: t('chargeAudit.select'), message: t('chargeAudit.historyWarning'), presentAsSheet: false },
  )
  if (selection === null || selection === undefined) return
  const session = sessions[Number(selection)]
  if (!session) return
  const prompt = new Alert()
  prompt.title = t('chargeAudit.title')
  prompt.message = t('chargeAudit.prompt')
  prompt.addTextField(t('chargeAudit.energy'), session.chargerKwh === undefined ? '' : String(session.chargerKwh))
  prompt.addTextField(t('chargeAudit.paid'), session.paid === undefined ? '' : String(session.paid))
  prompt.addTextField(t('chargeAudit.rate'))
  prompt.addTextField(t('chargeAudit.fee'), '0')
  prompt.addAction(t('common.ok'))
  prompt.addCancelAction(t('common.cancel'))
  if ((await prompt.presentAlert()) === -1) return
  const audit = auditCharge(
    session,
    getChargingLogConfig(getConfig()).batteryCapacityKwh,
    parseNumber(prompt.textFieldValue(0)),
    parseNumber(prompt.textFieldValue(1)),
    parseNumber(prompt.textFieldValue(2)),
    parseNumber(prompt.textFieldValue(3)),
    history,
    now,
  )
  if (!audit) {
    await OK(t('chargeAudit.title'), { message: t('chargeAudit.invalid') })
    return
  }
  const historyLine =
    audit.medianRate === undefined
      ? t('chargeAudit.historyMissing', { count: audit.peers })
      : t('chargeAudit.historyResult', {
          count: audit.peers,
          rate: format(audit.medianRate, 3),
          actual: format(audit.actualRate, 3),
        })
  await OK(t('chargeAudit.title'), {
    message: `${t('chargeAudit.result', { battery: format(audit.batteryKwh), billed: format(audit.billedKwh), paid: format(audit.paid, 2), expected: format(audit.expected, 2), diff: format(audit.paid - audit.expected, 2) })}\n${t(audit.tariffFlag ? 'chargeAudit.tariffFlag' : 'chargeAudit.tariffNoFlag')}\n\n${historyLine}${audit.historyFlag ? `\n${t('chargeAudit.historyFlag')}` : ''}\n\n${t('chargeAudit.warning')}`,
  })
}

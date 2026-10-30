import { getBatteryGuardConfig, getChargingLogConfig, getConfig } from './config'
import type { Bluelink, Status } from './lib/bluelink-regions/base'
import { getVehicleDistanceUnit } from './lib/format'
import { getLocale, t } from './lib/i18n'
import { estimateV2lHours, isFreshStatus } from './lib/practicalEstimates'
import { OK, quickOptions } from './lib/scriptable-utils'

export async function showV2lSimulation(bl: Bluelink) {
  const config = getConfig()
  const status = bl.getCachedStatus().status
  if (!isFreshStatus(status.lastRemoteStatusCheck, Date.now())) {
    await OK(t('practical.v2lTitle'), { message: t('practical.stale') })
    return
  }
  const prompt = new Alert()
  prompt.title = t('practical.v2lTitle')
  prompt.message = t('practical.v2lPrompt')
  prompt.addTextField(t('practical.watts'), '500+100')
  prompt.addTextField(t('practical.reserve'), String(getBatteryGuardConfig(config).v2lMinSoc))
  prompt.addAction(t('common.ok'))
  prompt.addCancelAction(t('common.cancel'))
  if ((await prompt.presentAlert()) === -1) return
  if (!isFreshStatus(status.lastRemoteStatusCheck, Date.now())) {
    await OK(t('practical.v2lTitle'), { message: t('practical.stale') })
    return
  }
  const loads = prompt.textFieldValue(0).trim()
  const reserveText = prompt.textFieldValue(1).trim().replace(',', '.')
  if (!/^\d+(?:[.,]\d+)?(?:\s*\+\s*\d+(?:[.,]\d+)?)*$/.test(loads) || !/^\d+(?:\.\d+)?$/.test(reserveText)) {
    await OK(t('practical.v2lTitle'), { message: t('practical.invalid') })
    return
  }
  const watts = loads.split('+').map((value) => Number(value.trim().replace(',', '.')))
  const reserve = Number(reserveText)
  const hours = estimateV2lHours(status.soc, reserve, getChargingLogConfig(config).batteryCapacityKwh, watts)
  if (hours === undefined) {
    await OK(t('practical.v2lTitle'), { message: t('practical.invalid') })
    return
  }
  await OK(t('practical.v2lTitle'), {
    message: `${t('practical.v2lResult', { hours: hours.toLocaleString(getLocale(), { maximumFractionDigits: 1 }), reserve, watts: watts.reduce((sum, value) => sum + value, 0) })}\n\n${t('practical.v2lDisclaimer')}`,
  })
}

export function buildFamilyCard(status: Status, unit: string, departure: string, now: number): string {
  const state = status.status
  const valid =
    isFreshStatus(state.lastRemoteStatusCheck, now) &&
    Number.isFinite(state.soc) &&
    state.soc >= 0 &&
    state.soc <= 100 &&
    Number.isFinite(state.range) &&
    state.range >= 0
  const lines = [t('practical.familyTitle')]
  if (/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(departure)) lines.push(t('practical.familyDeparture', { time: departure }))
  lines.push(
    valid
      ? t('practical.familyStatus', {
          time: new Date(state.lastRemoteStatusCheck).toLocaleString(getLocale()),
          soc: state.soc,
          range: state.range,
          unit,
        })
      : t('practical.familyUnknown'),
  )
  lines.push(t('practical.familyDisclaimer'))
  return lines.join('\n\n')
}

export async function shareFamilyCard(bl: Bluelink) {
  const prompt = new Alert()
  prompt.title = t('practical.familyTitle')
  prompt.message = t('practical.familyPrompt')
  prompt.addTextField('HH:MM')
  prompt.addAction(t('common.ok'))
  prompt.addCancelAction(t('common.cancel'))
  if ((await prompt.presentAlert()) === -1) return
  const departure = prompt.textFieldValue(0).trim()
  if (departure && !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(departure)) {
    await OK(t('practical.familyTitle'), { message: t('practical.invalidTime') })
    return
  }
  const card = buildFamilyCard(bl.getCachedStatus(), getVehicleDistanceUnit(getConfig()), departure, Date.now())
  const choice = await quickOptions([{ label: t('practical.share'), value: 'share' }], {
    title: t('practical.preview'),
    message: card,
  })
  if (choice === 'share') await ShareSheet.present([card])
}

import { getChargingLogConfig, getConfig } from './config'
import type { Bluelink } from './lib/bluelink-regions/base'
import { readChargingSessions } from './lib/chargingLog'
import { statusRadar } from './lib/dataRadar'
import { getTripConsumptions } from './lib/ecoCoach'
import { getVehicleDistanceUnit } from './lib/format'
import { getLocale, t } from './lib/i18n'
import {
  createHomeSnapshot,
  estimatePersonalRange,
  mergeChargerReports,
  parseChargerReports,
  type ChargerReport,
  type ChargerReportStatus,
} from './lib/innovation'
import { isFreshStatus } from './lib/practicalEstimates'
import { OK, quickOptions, textInput } from './lib/scriptable-utils'

export async function showPersonalRange(bl: Bluelink) {
  const prompt = new Alert()
  prompt.title = t('innovation.twin')
  prompt.message = t('innovation.twinPrompt')
  prompt.addTextField(t('innovation.temperature'), '0')
  prompt.addTextField(t('innovation.reserve'), '20')
  prompt.addAction(t('common.ok'))
  prompt.addCancelAction(t('common.cancel'))
  if ((await prompt.presentAlert()) === -1) return
  const temperatureText = prompt.textFieldValue(0).trim().replace(',', '.')
  const reserveText = prompt.textFieldValue(1).trim().replace(',', '.')
  if (!/^-?\d+(?:\.\d+)?$/.test(temperatureText) || !/^\d+(?:\.\d+)?$/.test(reserveText)) {
    await OK(t('innovation.twin'), { message: t('innovation.twinInvalid') })
    return
  }
  const temperature = Number(temperatureText)
  const reserve = Number(reserveText)
  if (temperature < -40 || temperature > 40 || reserve < 0 || reserve > 100) {
    await OK(t('innovation.twin'), { message: t('innovation.twinInvalid') })
    return
  }
  const config = getConfig()
  const status = bl.getCachedStatus().status
  if (!isFreshStatus(status.lastRemoteStatusCheck, Date.now())) {
    await OK(t('innovation.twin'), {
      message: `${t('radar.title')}\n${statusRadar(status, getChargingLogConfig(config).batteryCapacityKwh, Date.now())}\n${t('radar.twinScope')}\n\n${t('innovation.stale')}`,
    })
    return
  }
  const result = estimatePersonalRange(
    getTripConsumptions(config, readChargingSessions()),
    temperature,
    status.soc,
    reserve,
    getChargingLogConfig(config).batteryCapacityKwh,
    Date.now(),
  )
  if (!result) {
    await OK(t('innovation.twin'), {
      message: `${t('radar.title')}\n${statusRadar(status, getChargingLogConfig(config).batteryCapacityKwh, Date.now())}\n${t('radar.twinScope')}\n\n${t('innovation.twinUnavailable')}`,
    })
    return
  }
  const number = (value: number) => value.toLocaleString(getLocale(), { maximumFractionDigits: 0 })
  await OK(t('innovation.twin'), {
    message: `${t('radar.title')}\n${statusRadar(status, getChargingLogConfig(config).batteryCapacityKwh, Date.now())}\n${t('radar.twinScope')}\n\n${t('innovation.twinResult', { min: number(result.min), max: number(result.max), unit: getVehicleDistanceUnit(config), count: result.count, temperature, reserve, soc: status.soc })}\n\n${t('innovation.twinWarning')}`,
  })
}

function reportKey(): string {
  return `egmp-bluelink-community-reports-${Script.name().replaceAll(' ', '')}`
}

function readReports(): ChargerReport[] {
  try {
    if (!Keychain.contains(reportKey())) return []
    const saved: unknown = JSON.parse(Keychain.get(reportKey()))
    if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return []
    const envelope = saved as { version?: unknown; reports?: unknown }
    if (envelope.version !== 1 || !Array.isArray(envelope.reports)) return []
    return mergeChargerReports([], envelope.reports as ChargerReport[], Date.now())
  } catch (_error) {
    return []
  }
}

function writeReports(reports: ChargerReport[]) {
  Keychain.set(reportKey(), JSON.stringify({ version: 1, reports }))
}

function describeReports(reports: ChargerReport[]): string {
  const now = Date.now()
  return reports
    .map((report) => {
      const age = Math.floor((now - report.observedAt) / 60000)
      const state = t(`innovation.report.${report.status}`)
      return t('innovation.reportLine', { site: report.site, status: state, age })
    })
    .join('\n')
}

export async function showCommunityReports() {
  const reports = readReports()
  const choice = await quickOptions(
    [
      { label: t('innovation.add'), value: 'add' },
      { label: t('innovation.import'), value: 'import' },
      ...(reports.length
        ? [
            { label: t('innovation.export'), value: 'export' },
            { label: t('innovation.clear'), value: 'clear' },
          ]
        : []),
    ],
    {
      title: t('innovation.community'),
      message: `${t('innovation.communityWarning')}\n\n${reports.length ? describeReports(reports.slice(0, 10)) : t('innovation.noReports')}`,
      presentAsSheet: false,
    },
  )
  if (choice === 'add') {
    const site = await textInput(t('innovation.site'), { message: t('innovation.sitePrompt') })
    if (!site || !site.trim()) return
    const status = await quickOptions<string, ChargerReportStatus>(
      [
        { label: t('innovation.report.occupied'), value: 'occupied' },
        { label: t('innovation.report.broken'), value: 'broken' },
        { label: t('innovation.report.available'), value: 'available' },
      ],
      { title: t('innovation.reportStatus'), presentAsSheet: false },
    )
    if (!status) return
    const report = parseChargerReports(
      JSON.stringify({ version: 1, reports: [{ site, status, observedAt: Date.now() }] }),
      Date.now(),
    )
    if (!report) {
      await OK(t('innovation.community'), { message: t('innovation.invalidReport') })
      return
    }
    writeReports(mergeChargerReports(reports, report, Date.now()))
    await OK(t('innovation.community'), { message: t('innovation.savedLocal') })
  } else if (choice === 'import') {
    const input = await textInput(t('innovation.import'), { message: t('innovation.importPrompt') })
    if (!input) return
    const imported = parseChargerReports(input, Date.now())
    if (!imported) {
      await OK(t('innovation.community'), { message: t('innovation.invalidReport') })
      return
    }
    const approve = await quickOptions([{ label: t('innovation.confirmImport'), value: 'confirm' }], {
      title: t('innovation.previewImport'),
      message: `${t('innovation.importWarning')}\n\n${describeReports(imported)}`,
      presentAsSheet: false,
    })
    if (approve !== 'confirm') return
    writeReports(mergeChargerReports(reports, imported, Date.now()))
    await OK(t('innovation.community'), { message: t('innovation.savedLocal') })
  } else if (choice === 'export') {
    const approve = await quickOptions([{ label: t('practical.share'), value: 'share' }], {
      title: t('practical.preview'),
      message: `${t('innovation.exportWarning')}\n\n${describeReports(reports)}`,
      presentAsSheet: false,
    })
    if (approve === 'share') await ShareSheet.present([JSON.stringify({ version: 1, reports })])
  } else if (choice === 'clear') {
    const approve = await quickOptions([{ label: t('innovation.confirmClear'), value: 'clear' }], {
      title: t('innovation.clear'),
      message: t('innovation.clearWarning'),
      presentAsSheet: false,
    })
    if (approve === 'clear') Keychain.remove(reportKey())
  }
}

export async function showHomeSnapshot(bl: Bluelink) {
  const payload = JSON.stringify(
    createHomeSnapshot(bl.getCachedStatus().status, getVehicleDistanceUnit(getConfig()), Date.now()),
    null,
    2,
  )
  const choice = await quickOptions([{ label: t('practical.share'), value: 'share' }], {
    title: t('innovation.home'),
    message: `${t('innovation.homeWarning')}\n\n${payload}`,
    presentAsSheet: false,
  })
  if (choice === 'share') await ShareSheet.present([payload])
}

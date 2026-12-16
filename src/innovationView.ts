import { getChargingLogConfig, getConfig, getSmartChargeConfig } from './config'
import type { Bluelink } from './lib/bluelink-regions/base'
import { readChargingSessions } from './lib/chargingLog'
import { statusRadar } from './lib/dataRadar'
import { getTripConsumptions } from './lib/ecoCoach'
import { getVehicleDistanceUnit } from './lib/format'
import { getLocale, t, type TranslationKey } from './lib/i18n'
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
import {
  analyzeChargeShield,
  assessMobilityContinuity,
  calculateGridFlex,
  createFleetMindSignal,
} from './lib/madInnovations'
import { assessZeroStrand, readZeroStrandSamples } from './lib/zeroStrand'
import {
  assessWinterSafe,
  batteryFutureFromSessions,
  calculateHomeEnergyBridge,
  matchRecallGuard,
  parseRecallGuard,
} from './lib/madInnovationsNext'
import {
  analyzeShadowDrive,
  applyPrivacyFirewall,
  decideWakeBudget,
  forecastRouteDna,
  type RouteDnaSample,
  type ShadowDecision,
} from './lib/madInnovationsThird'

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

async function numericPrompt(title: string, labels: string[], defaults: string[]): Promise<number[] | undefined> {
  const prompt = new Alert()
  prompt.title = title
  labels.forEach((label, index) => prompt.addTextField(label, defaults[index]))
  prompt.addAction(t('common.ok'))
  prompt.addCancelAction(t('common.cancel'))
  if ((await prompt.presentAlert()) === -1) return undefined
  const values = labels.map((_label, index) => Number(prompt.textFieldValue(index).trim().replace(',', '.')))
  return values.every(Number.isFinite) ? values : undefined
}

export async function showMadInnovations(bl: Bluelink) {
  const choice = await quickOptions(
    [
      { label: t('mad.chargeShield'), value: 'charge' },
      { label: t('mad.gridFlex'), value: 'grid' },
      { label: t('mad.mobility'), value: 'mobility' },
      { label: t('mad.fleetMind'), value: 'fleet' },
      { label: t('mad.winterSafe'), value: 'winterSafe' },
      { label: t('mad.batteryFuture'), value: 'batteryFuture' },
      { label: t('mad.homeBridge'), value: 'homeBridge' },
      { label: t('mad.recallGuard'), value: 'recallGuard' },
      { label: t('mad.shadowDrive'), value: 'shadowDrive' },
      { label: t('mad.privacyFirewall'), value: 'privacyFirewall' },
      { label: t('mad.wakeBudget'), value: 'wakeBudget' },
      { label: t('mad.routeDna'), value: 'routeDna' },
    ],
    { title: t('mad.title'), message: t('mad.readOnly'), presentAsSheet: false },
  )
  const config = getConfig()
  const status = bl.getCachedStatus()
  const sessions = readChargingSessions()
  const risk = assessZeroStrand(readZeroStrandSamples(), Date.now())
  if (choice === 'charge') {
    const result = analyzeChargeShield(sessions)
    await OK(t('mad.chargeShield'), {
      message: t(`mad.chargeShield.${result.level}`, {
        score: result.score,
        count: result.sessions,
        reasons: result.reasons.length ? result.reasons.map((reason) => t(`mad.reason.${reason}`)).join(', ') : '-',
      }),
    })
  } else if (choice === 'grid') {
    const values = await numericPrompt(t('mad.gridFlex'), [t('mad.target'), t('mad.departureHours')], ['80', '10'])
    if (!values) return
    const result = calculateGridFlex({
      now: Date.now(),
      departure: Date.now() + values[1]! * 3600000,
      socPercent: status.status.soc,
      targetPercent: values[0]!,
      capacityKwh: getChargingLogConfig(config).batteryCapacityKwh,
      chargerKw: getSmartChargeConfig(config).homeChargerKw,
    })
    await OK(t('mad.gridFlex'), {
      message: result
        ? t(result.feasible ? 'mad.gridFlex.result' : 'mad.gridFlex.impossible', {
            energy: result.energyKwh.toFixed(1),
            charge: result.chargeHours.toFixed(1),
            slack: result.slackHours.toFixed(1),
          })
        : t('practical.invalid'),
    })
  } else if (choice === 'mobility') {
    const values = await numericPrompt(t('mad.mobility'), [t('mad.tripDistance')], ['100'])
    if (!values) return
    const result = assessMobilityContinuity({
      range: status.status.range,
      tripDistance: values[0]!,
      zeroStrandScore: risk.score,
      statusAgeMinutes: Math.max(0, (Date.now() - status.status.lastRemoteStatusCheck) / 60000),
    })
    await OK(t('mad.mobility'), {
      message: result
        ? t(`mad.mobility.${result.level}` as TranslationKey, {
            reasons: result.reasons.length ? result.reasons.map((reason) => t(`mad.reason.${reason}`)).join(', ') : '-',
          })
        : t('practical.invalid'),
    })
  } else if (choice === 'fleet') {
    const signal = createFleetMindSignal({
      generatedAt: Date.now(),
      vehicleYear: Number(status.car.modelYear) || undefined,
      twelveVoltRisk: risk.score,
      chargingQuality: analyzeChargeShield(sessions).score,
      observationCount: risk.sampleCount,
    })
    if (!signal) return
    const share = await quickOptions([{ label: t('practical.share'), value: 'share' }], {
      title: t('mad.fleetMind'),
      message: `${t('mad.fleetPrivacy')}\n\n${signal}`,
      presentAsSheet: false,
    })
    if (share === 'share') await ShareSheet.present([signal])
  } else if (choice === 'winterSafe') {
    const values = await numericPrompt(
      t('mad.winterSafe'),
      [t('mad.tripDistance'), t('mad.coldLoss'), t('mad.longestSegment'), t('mad.backupChargers')],
      ['250', '30', '150', '1'],
    )
    if (!values) return
    const result = assessWinterSafe({
      totalDistance: values[0]!,
      displayedRange: status.status.range,
      coldLossPercent: values[1]!,
      reservePercent: 20,
      longestSegment: values[2]!,
      backupChargers: values[3]!,
    })
    await OK(t('mad.winterSafe'), {
      message: result
        ? t(result.safe ? 'mad.winterSafe.safe' : 'mad.winterSafe.unsafe', {
            score: result.score,
            range: result.safeRange.toFixed(0),
            reasons: result.reasons.length ? result.reasons.map((reason) => t(`mad.reason.${reason}`)).join(', ') : '-',
          })
        : t('practical.invalid'),
    })
  } else if (choice === 'batteryFuture') {
    const future = batteryFutureFromSessions(sessions)
    await OK(t('mad.batteryFuture'), {
      message: `${t('mad.batteryFuture.summary', { count: future.sessions, dc: future.dcSharePercent.toFixed(0), hot: future.hotChargePercent.toFixed(0) })}\n${future.strategies.map((strategy) => t('mad.batteryFuture.line', { limit: strategy.limitPercent, stress: strategy.stress })).join('\n')}\n\n${t('mad.batteryFuture.warning')}`,
    })
  } else if (choice === 'homeBridge') {
    const values = await numericPrompt(
      t('mad.homeBridge'),
      [
        t('mad.solar'),
        t('mad.homeLoad'),
        t('mad.panelLimit'),
        t('mad.chargerLimit'),
        t('mad.energyNeeded'),
        t('mad.availableHours'),
      ],
      ['6', '2', '10', '7.2', '20', '5'],
    )
    if (!values) return
    const result = calculateHomeEnergyBridge({
      solarKw: values[0]!,
      homeLoadKw: values[1]!,
      panelLimitKw: values[2]!,
      chargerLimitKw: values[3]!,
      energyNeededKwh: values[4]!,
      availableHours: values[5]!,
    })
    await OK(t('mad.homeBridge'), {
      message: result
        ? t(result.feasible ? 'mad.homeBridge.result' : 'mad.homeBridge.insufficient', {
            power: result.recommendedKw.toFixed(1),
            solar: result.solarChargingKw.toFixed(1),
            grid: result.gridImportKw.toFixed(1),
          })
        : t('practical.invalid'),
    })
  } else if (choice === 'recallGuard') {
    const input = await textInput(t('mad.recallGuard'), { message: t('mad.recallPrompt') })
    if (!input) return
    const notices = parseRecallGuard(input)
    if (!notices) {
      await OK(t('mad.recallGuard'), { message: t('mad.recallInvalid') })
      return
    }
    const matches = matchRecallGuard(notices, status.car.modelName, Number(status.car.modelYear), config.auth.region)
    await OK(t('mad.recallGuard'), {
      message: matches.length
        ? matches
            .map((notice) =>
              t('mad.recallMatch', {
                kind: t(`mad.recallKind.${notice.kind}`),
                official: t(notice.official ? 'mad.official' : 'mad.unofficial'),
                title: notice.title,
                source: notice.source,
              }),
            )
            .join('\n\n')
        : t('mad.recallNone'),
    })
  } else if (choice === 'shadowDrive') {
    const input = await textInput(t('mad.shadowDrive'), { message: t('mad.shadowPrompt') })
    if (!input) return
    try {
      const result = analyzeShadowDrive(JSON.parse(input) as ShadowDecision[])
      await OK(t('mad.shadowDrive'), {
        message: t(result.safe ? 'mad.shadowSafe' : 'mad.shadowConflict', {
          count: result.decisions,
          conflicts: result.conflicts.length,
        }),
      })
    } catch (_error) {
      await OK(t('mad.shadowDrive'), { message: t('practical.invalid') })
    }
  } else if (choice === 'privacyFirewall') {
    const location = status.status.location
    const result = applyPrivacyFirewall(
      {
        latitude: location ? Number(location.latitude) : undefined,
        longitude: location ? Number(location.longitude) : undefined,
        batteryPercent: status.status.soc,
      },
      { position: 'rounded', battery: 'include', calendar: 'blocked' },
    )
    await OK(t('mad.privacyFirewall'), {
      message: `${t('mad.privacyPreview')}\n\n${JSON.stringify(result, null, 2)}`,
    })
  } else if (choice === 'wakeBudget') {
    const values = await numericPrompt(
      t('mad.wakeBudget'),
      [t('mad.refreshesToday'), t('mad.dailyBudget')],
      ['0', '12'],
    )
    if (!values) return
    const decision = decideWakeBudget({
      now: Date.now(),
      lastRemoteCheck: status.status.lastRemoteStatusCheck,
      refreshesToday: values[0]!,
      dailyBudget: values[1]!,
      isCharging: status.status.isCharging,
      departureWithinHour: false,
      criticalRisk: risk.level === 'critical',
    })
    await OK(t('mad.wakeBudget'), {
      message: decision
        ? t(`mad.wake.${decision.decision}` as TranslationKey, {
            age: decision.ageMinutes.toFixed(0),
            reason: t(`mad.wakeReason.${decision.reason}` as TranslationKey),
          })
        : t('practical.invalid'),
    })
  } else if (choice === 'routeDna') {
    const input = await textInput(t('mad.routeDna'), { message: t('mad.routeDnaPrompt') })
    if (!input) return
    try {
      const data = JSON.parse(input) as { profile: string; temperature: number; samples: RouteDnaSample[] }
      const forecast = forecastRouteDna(data.samples, data.profile, data.temperature, Date.now())
      await OK(t('mad.routeDna'), {
        message: forecast
          ? t('mad.routeDnaResult', {
              count: forecast.count,
              min: forecast.min.toFixed(1),
              max: forecast.max.toFixed(1),
              mean: forecast.mean.toFixed(1),
              drift: forecast.driftPercent.toFixed(0),
            })
          : t('mad.routeDnaUnavailable'),
      })
    } catch (_error) {
      await OK(t('mad.routeDna'), { message: t('practical.invalid') })
    }
  }
}

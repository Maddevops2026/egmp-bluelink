export interface DrivingSample {
  date: number
  distance: number
  consumption: number
  tempC?: number
}

export function estimatePersonalRange(
  samples: DrivingSample[],
  temperature: number,
  soc: number,
  reserve: number,
  capacity: number,
  now: number,
): { min: number; max: number; count: number } | undefined {
  if (
    !Number.isFinite(temperature) ||
    temperature < -40 ||
    temperature > 40 ||
    !Number.isFinite(soc) ||
    soc < 0 ||
    soc > 100 ||
    !Number.isFinite(reserve) ||
    reserve < 0 ||
    reserve > 100 ||
    !Number.isFinite(capacity) ||
    capacity < 1 ||
    capacity > 200 ||
    !Number.isFinite(now)
  )
    return undefined
  const recent = samples.filter(
    (sample) =>
      Number.isFinite(sample.date) &&
      sample.date > 0 &&
      sample.date <= now &&
      now - sample.date <= 180 * 86400000 &&
      Number.isFinite(sample.distance) &&
      sample.distance >= 10 &&
      Number.isFinite(sample.consumption) &&
      sample.consumption >= 5 &&
      sample.consumption <= 100 &&
      sample.tempC !== undefined &&
      Number.isFinite(sample.tempC) &&
      Math.abs(sample.tempC - temperature) <= 5,
  )
  if (recent.length < 3) return undefined
  const values = recent.map((sample) => sample.consumption)
  const energy = (Math.max(soc - reserve, 0) * capacity) / 100
  return { min: (energy * 100) / Math.max(...values), max: (energy * 100) / Math.min(...values), count: values.length }
}

export type ChargerReportStatus = 'occupied' | 'broken' | 'available'
export interface ChargerReport {
  site: string
  status: ChargerReportStatus
  observedAt: number
}

export function validateChargerReport(value: unknown, now: number): ChargerReport | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value) || !Number.isFinite(now)) return undefined
  const report = value as Record<string, unknown>
  if (
    typeof report.site !== 'string' ||
    report.site.trim().length < 2 ||
    report.site.trim().length > 100 ||
    [...report.site].some((character) => character.charCodeAt(0) < 32) ||
    (report.status !== 'occupied' && report.status !== 'broken' && report.status !== 'available') ||
    typeof report.observedAt !== 'number' ||
    !Number.isFinite(report.observedAt) ||
    report.observedAt <= 0 ||
    report.observedAt > now ||
    now - report.observedAt > 30 * 86400000
  )
    return undefined
  return { site: report.site.trim(), status: report.status, observedAt: report.observedAt }
}

export function parseChargerReports(json: string, now: number): ChargerReport[] | undefined {
  if (json.length > 30000) return undefined
  try {
    const data: unknown = JSON.parse(json)
    if (!data || typeof data !== 'object' || Array.isArray(data)) return undefined
    const envelope = data as Record<string, unknown>
    if (
      envelope.version !== 1 ||
      !Array.isArray(envelope.reports) ||
      envelope.reports.length < 1 ||
      envelope.reports.length > 100
    )
      return undefined
    const reports = envelope.reports.map((report) => validateChargerReport(report, now))
    return reports.some((report) => !report) ? undefined : (reports as ChargerReport[])
  } catch (_error) {
    return undefined
  }
}

export function mergeChargerReports(
  existing: ChargerReport[],
  incoming: ChargerReport[],
  now: number,
): ChargerReport[] {
  const unique = new Map<string, ChargerReport>()
  for (const raw of [...existing, ...incoming]) {
    const report = validateChargerReport(raw, now)
    if (report) unique.set(JSON.stringify([report.site, report.status, report.observedAt]), report)
  }
  return [...unique.values()].sort((first, second) => second.observedAt - first.observedAt).slice(0, 100)
}

export interface HomeSnapshotInput {
  lastRemoteStatusCheck: number
  soc: number
  range: number
  isCharging: boolean
  isPluggedIn: boolean
}

export function isHomeSnapshotRequest(request: string): boolean {
  return request === 'domotique json' || request === 'home assistant json'
}

export function createHomeSnapshot(status: HomeSnapshotInput, unit: 'km' | 'mi', now: number) {
  const time = status.lastRemoteStatusCheck
  const validTime = Number.isFinite(time) && time > 0 && time <= now && time <= 8640000000000000
  const fresh = validTime && now - time <= 3600000
  return {
    schema: 'egmp-status-v1',
    generatedAt: new Date(now).toISOString(),
    observedAt: validTime ? new Date(time).toISOString() : null,
    stale: !fresh,
    distanceUnit: unit,
    batteryPercent: fresh && Number.isFinite(status.soc) && status.soc >= 0 && status.soc <= 100 ? status.soc : null,
    range: fresh && Number.isFinite(status.range) && status.range >= 0 ? status.range : null,
    charging: fresh && typeof status.isCharging === 'boolean' ? status.isCharging : null,
    pluggedIn: fresh && typeof status.isPluggedIn === 'boolean' ? status.isPluggedIn : null,
  }
}

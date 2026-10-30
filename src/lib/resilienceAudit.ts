export interface ResilienceDay {
  distanceKm: number
  v2lKwh: number
  chargeKwh: number
  outage: boolean
}

export interface ResilienceInput {
  capacity: number
  soc: number
  reserve: number
  consumption: number
  days: ResilienceDay[]
}

export function simulateResilience(input: ResilienceInput) {
  const { capacity, soc, reserve, consumption, days } = input
  if (
    !Number.isFinite(capacity) ||
    capacity < 1 ||
    capacity > 200 ||
    !Number.isFinite(soc) ||
    soc < 0 ||
    soc > 100 ||
    !Number.isFinite(reserve) ||
    reserve < 0 ||
    reserve > 100 ||
    !Number.isFinite(consumption) ||
    consumption < 5 ||
    consumption > 100 ||
    days.length < 1 ||
    days.length > 14 ||
    days.some(
      (day) =>
        !Number.isFinite(day.distanceKm) ||
        day.distanceKm < 0 ||
        day.distanceKm > 1500 ||
        !Number.isFinite(day.v2lKwh) ||
        day.v2lKwh < 0 ||
        day.v2lKwh > 200 ||
        !Number.isFinite(day.chargeKwh) ||
        day.chargeKwh < 0 ||
        day.chargeKwh > 200 ||
        typeof day.outage !== 'boolean',
    )
  )
    return undefined
  let energy = (capacity * soc) / 100
  const minimum = (capacity * reserve) / 100
  const results: Array<{ day: number; soc: number; chargingSkipped: boolean }> = []
  if (energy < minimum) return { results, failure: { day: 1, step: 'initial' as const } }
  for (const [index, day] of days.entries()) {
    const afterDriving = energy - (day.distanceKm * consumption) / 100
    if (afterDriving < minimum) return { results, failure: { day: index + 1, step: 'drive' as const } }
    const afterV2l = afterDriving - day.v2lKwh / 0.9
    if (afterV2l < minimum) return { results, failure: { day: index + 1, step: 'v2l' as const } }
    energy = Math.min(capacity, afterV2l + (day.outage ? 0 : day.chargeKwh))
    results.push({ day: index + 1, soc: (energy / capacity) * 100, chargingSkipped: day.outage && day.chargeKwh > 0 })
  }
  return { results, failure: undefined }
}

export function parseResilienceDays(text: string): ResilienceDay[] | undefined {
  const parts = text.split(';')
  if (parts.length < 1 || parts.length > 14) return undefined
  const days: ResilienceDay[] = []
  for (const part of parts) {
    const fields = part.split('/').map((field) => field.trim().replace(',', '.'))
    if (
      fields.length !== 4 ||
      fields.slice(0, 3).some((field) => !/^\d+(?:\.\d+)?$/.test(field)) ||
      (fields[3] !== '0' && fields[3] !== '1')
    )
      return undefined
    days.push({
      distanceKm: Number(fields[0]),
      v2lKwh: Number(fields[1]),
      chargeKwh: Number(fields[2]),
      outage: fields[3] === '1',
    })
  }
  return days
}

export interface AuditSession {
  start: number
  startSoc: number
  endSoc: number
  open: boolean
  fast: boolean
  paid?: number
  chargerKwh?: number
}

export function auditCharge(
  session: AuditSession,
  capacity: number,
  billedKwh: number,
  paid: number,
  rate: number,
  fee: number,
  history: AuditSession[],
  now: number,
) {
  if (
    session.open ||
    !Number.isFinite(capacity) ||
    capacity < 1 ||
    capacity > 200 ||
    !Number.isFinite(session.startSoc) ||
    !Number.isFinite(session.endSoc) ||
    session.startSoc < 0 ||
    session.endSoc > 100 ||
    session.endSoc <= session.startSoc ||
    !Number.isFinite(billedKwh) ||
    billedKwh <= 0 ||
    billedKwh > 500 ||
    !Number.isFinite(paid) ||
    paid < 0 ||
    paid > 10000 ||
    !Number.isFinite(rate) ||
    rate < 0 ||
    rate > 100 ||
    !Number.isFinite(fee) ||
    fee < 0 ||
    fee > 10000 ||
    !Number.isFinite(now)
  )
    return undefined
  const batteryKwh = (capacity * (session.endSoc - session.startSoc)) / 100
  const peers = history
    .filter(
      (item) =>
        item !== session &&
        item.start !== session.start &&
        !item.open &&
        item.fast === session.fast &&
        Number.isFinite(item.start) &&
        item.start > 0 &&
        item.start <= now &&
        now - item.start <= 180 * 86400000 &&
        typeof item.chargerKwh === 'number' &&
        Number.isFinite(item.chargerKwh) &&
        item.chargerKwh > 0 &&
        item.chargerKwh <= 500 &&
        typeof item.paid === 'number' &&
        Number.isFinite(item.paid) &&
        item.paid >= 0 &&
        item.paid <= 10000,
    )
    .map((item) => item.paid! / item.chargerKwh!)
    .sort((first, second) => first - second)
  const mid = Math.floor(peers.length / 2)
  const medianRate = peers.length < 3 ? undefined : peers.length % 2 ? peers[mid] : (peers[mid - 1]! + peers[mid]!) / 2
  const expected = billedKwh * rate + fee
  const actualRate = paid / billedKwh
  return {
    batteryKwh,
    billedKwh,
    paid,
    expected,
    peers: peers.length,
    medianRate,
    actualRate,
    tariffFlag: Math.abs(paid - expected) > 0.01,
    historyFlag: medianRate !== undefined && medianRate > 0 && Math.abs(actualRate / medianRate - 1) > 0.25,
  }
}

export type DataState = 'fresh' | 'stale' | 'missing'
export function inspectStatus(
  status: { lastRemoteStatusCheck?: number; soc?: number; range?: number },
  capacity: number,
  now: number,
) {
  const time = status.lastRemoteStatusCheck
  const timeState: DataState =
    typeof time !== 'number' || !Number.isFinite(time) || time <= 0 || time > now
      ? 'missing'
      : now - time > 3600000
        ? 'stale'
        : 'fresh'
  return {
    timeState,
    ageMinutes: timeState === 'missing' ? undefined : Math.floor((now - time!) / 60000),
    socValid: typeof status.soc === 'number' && Number.isFinite(status.soc) && status.soc >= 0 && status.soc <= 100,
    rangeValid: typeof status.range === 'number' && Number.isFinite(status.range) && status.range > 0,
    capacityValid: Number.isFinite(capacity) && capacity >= 1 && capacity <= 200,
  }
}

export interface OdometerSample {
  time: number
  odometer: number
}

const DAY = 24 * 60 * 60 * 1000

export function isFreshStatus(time: number, now: number): boolean {
  return Number.isFinite(time) && time > 0 && time <= now && now - time <= 60 * 60 * 1000
}

export function estimateV2lHours(
  soc: number,
  reserve: number,
  capacityKwh: number,
  watts: number[],
): number | undefined {
  if (
    !Number.isFinite(soc) ||
    soc < 0 ||
    soc > 100 ||
    !Number.isFinite(reserve) ||
    reserve < 0 ||
    reserve > 100 ||
    !Number.isFinite(capacityKwh) ||
    capacityKwh <= 0 ||
    watts.length === 0 ||
    watts.some((value) => !Number.isFinite(value) || value <= 0)
  )
    return undefined
  const totalWatts = watts.reduce((sum, value) => sum + value, 0)
  if (!Number.isFinite(totalWatts)) return undefined
  const hours = ((Math.max(0, soc - reserve) / 100) * capacityKwh * 0.9 * 1000) / totalWatts
  return Number.isFinite(hours) ? hours : undefined
}

export function estimateMaintenanceDate(
  samples: OdometerSample[],
  currentOdometer: number,
  remainingDistance: number,
  now: number,
): number | undefined {
  if (!Number.isFinite(currentOdometer) || !Number.isFinite(remainingDistance) || remainingDistance <= 0)
    return undefined
  const recent = samples
    .filter(
      (sample) =>
        Number.isFinite(sample.time) &&
        Number.isFinite(sample.odometer) &&
        sample.odometer > 0 &&
        sample.time <= now &&
        sample.time >= now - 90 * DAY,
    )
    .sort((first, second) => first.time - second.time)
  const first = recent[0]
  const last = recent[recent.length - 1]
  if (
    !first ||
    !last ||
    last.time - first.time < 7 * DAY ||
    now - last.time > 2 * DAY ||
    last.odometer !== currentOdometer
  )
    return undefined
  if (recent.some((sample, index) => index > 0 && sample.odometer < recent[index - 1]!.odometer)) return undefined
  const dailyDistance = (last.odometer - first.odometer) / ((last.time - first.time) / DAY)
  if (dailyDistance <= 0) return undefined
  const estimated = now + (remainingDistance / dailyDistance) * DAY
  return Number.isFinite(estimated) && estimated <= 8640000000000000 ? estimated : undefined
}

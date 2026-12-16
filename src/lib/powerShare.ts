/** Pure, read-only V2L mutual-aid capacity calculation. */

export interface PowerShareInput {
  socPercent: number
  reservePercent: number
  capacityKwh: number
  loadWatts: number
  requestedHours: number
  returnDistance: number
  consumptionPer100: number
}

export interface PowerSharePlan {
  feasible: boolean
  requestedKwh: number
  shareableKwh: number
  maximumHours: number
  returnEnergyKwh: number
  minimumBatteryPercent: number
  readOnly: true
}

const V2L_EFFICIENCY = 0.9

export function calculatePowerShare(input: PowerShareInput): PowerSharePlan | undefined {
  const values = Object.values(input)
  if (!values.every(Number.isFinite)) return undefined
  if (
    input.socPercent < 0 ||
    input.socPercent > 100 ||
    input.reservePercent < 0 ||
    input.reservePercent > 100 ||
    input.capacityKwh <= 0 ||
    input.capacityKwh > 200 ||
    input.loadWatts <= 0 ||
    input.loadWatts > 20000 ||
    input.requestedHours <= 0 ||
    input.requestedHours > 168 ||
    input.returnDistance < 0 ||
    input.returnDistance > 2000 ||
    input.consumptionPer100 < 5 ||
    input.consumptionPer100 > 100
  )
    return undefined

  const returnEnergyKwh = (input.returnDistance * input.consumptionPer100) / 100
  const batteryEnergyKwh = (input.socPercent * input.capacityKwh) / 100
  const reserveEnergyKwh = (input.reservePercent * input.capacityKwh) / 100
  const shareableKwh = Math.max(0, (batteryEnergyKwh - reserveEnergyKwh - returnEnergyKwh) * V2L_EFFICIENCY)
  const requestedKwh = (input.loadWatts * input.requestedHours) / 1000
  const maximumHours = (shareableKwh * 1000) / input.loadWatts
  const minimumBatteryPercent = input.reservePercent + (returnEnergyKwh / input.capacityKwh) * 100

  return {
    feasible: requestedKwh <= shareableKwh,
    requestedKwh,
    shareableKwh,
    maximumHours,
    returnEnergyKwh,
    minimumBatteryPercent,
    readOnly: true,
  }
}

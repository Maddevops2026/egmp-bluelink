export interface TripScenario {
  soc: number
  reserve: number
  capacityKwh: number
  baselineConsumption: number
  temperatureC: number
  speedKmh: number
  distanceKm: number
}

export function simulateTripScenario(
  input: TripScenario,
): { consumption: number; energy: number; range: number } | undefined {
  const { soc, reserve, capacityKwh, baselineConsumption, temperatureC, speedKmh, distanceKm } = input
  if (
    !Number.isFinite(soc) ||
    soc < 0 ||
    soc > 100 ||
    !Number.isFinite(reserve) ||
    reserve < 0 ||
    reserve > 100 ||
    !Number.isFinite(capacityKwh) ||
    capacityKwh < 1 ||
    capacityKwh > 200 ||
    !Number.isFinite(baselineConsumption) ||
    baselineConsumption < 5 ||
    baselineConsumption > 60 ||
    !Number.isFinite(temperatureC) ||
    temperatureC < -40 ||
    temperatureC > 40 ||
    !Number.isFinite(speedKmh) ||
    speedKmh < 30 ||
    speedKmh > 140 ||
    !Number.isFinite(distanceKm) ||
    distanceKm <= 0 ||
    distanceKm > 3000
  )
    return undefined
  const coldFactor = 1 + Math.max(20 - temperatureC, 0) * 0.01
  const speedFactor = 1 + 0.3 * ((speedKmh / 90) ** 2 - 1)
  const consumption = baselineConsumption * coldFactor * speedFactor
  const energy = (Math.max(soc - reserve, 0) * capacityKwh) / 100
  return { consumption, energy, range: (energy * 100) / consumption }
}

export interface ExpenseSplit {
  totalCents: number
  lowerCents: number
  extraPeople: number
  people: number
}

export function splitExpenses(amounts: string, peopleText: string): ExpenseSplit | undefined {
  if (!/^\d{1,2}$/.test(peopleText.trim())) return undefined
  const people = Number(peopleText.trim())
  if (people < 1 || people > 99) return undefined
  const parts = amounts.split('+')
  if (parts.length === 0 || parts.length > 100) return undefined
  let totalCents = 0
  for (const part of parts) {
    const match = /^(\d{1,8})(?:[.,](\d{1,2}))?$/.exec(part.trim())
    if (!match) return undefined
    const cents = Number(match[1]) * 100 + Number((match[2] || '').padEnd(2, '0'))
    totalCents += cents
    if (!Number.isSafeInteger(totalCents) || totalCents > 1_000_000_000) return undefined
  }
  return { totalCents, lowerCents: Math.floor(totalCents / people), extraPeople: totalCents % people, people }
}

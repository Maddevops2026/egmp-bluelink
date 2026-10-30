export interface SharedCar {
  name: string
  capacity: number
  currentSoc: number
  targetSoc: number
  maxKw: number
  deadlineHours: number
}

export function planSharedCharging(cars: SharedCar[], chargerKw: number) {
  if (
    cars.length < 1 ||
    cars.length > 5 ||
    !Number.isFinite(chargerKw) ||
    chargerKw < 0.1 ||
    chargerKw > 50 ||
    cars.some(
      (car) =>
        typeof car.name !== 'string' ||
        !car.name.trim() ||
        car.name.length > 30 ||
        [...car.name].some((character) => character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127) ||
        !Number.isFinite(car.capacity) ||
        car.capacity < 1 ||
        car.capacity > 200 ||
        !Number.isFinite(car.currentSoc) ||
        car.currentSoc < 0 ||
        car.currentSoc > 100 ||
        !Number.isFinite(car.targetSoc) ||
        car.targetSoc < car.currentSoc ||
        car.targetSoc > 100 ||
        !Number.isFinite(car.maxKw) ||
        car.maxKw < 0.1 ||
        car.maxKw > 50 ||
        !Number.isFinite(car.deadlineHours) ||
        car.deadlineHours <= 0 ||
        car.deadlineHours > 168,
    )
  )
    return undefined
  const ordered = cars
    .map((car, index) => ({ car, index }))
    .sort((first, second) => first.car.deadlineHours - second.car.deadlineHours || first.index - second.index)
  let time = 0
  return ordered.map(({ car, index }) => {
    const energy = (car.capacity * (car.targetSoc - car.currentSoc)) / 100
    if (energy === 0)
      return {
        index,
        name: car.name.trim(),
        energy,
        startHours: 0,
        endHours: 0,
        deadlineHours: car.deadlineHours,
        onTime: true,
      }
    const startHours = time
    time += energy / (Math.min(chargerKw, car.maxKw) * 0.9)
    return {
      index,
      name: car.name.trim(),
      energy,
      startHours,
      endHours: time,
      deadlineHours: car.deadlineHours,
      onTime: time <= car.deadlineHours,
    }
  })
}

export function parseSharedCars(text: string): SharedCar[] | undefined {
  const parts = text.split(';')
  if (parts.length < 1 || parts.length > 5) return undefined
  const cars: SharedCar[] = []
  for (const part of parts) {
    const fields = part.split('/').map((field) => field.trim())
    if (fields.length !== 6 || fields.slice(1).some((field) => !/^\d+(?:[.,]\d+)?$/.test(field))) return undefined
    cars.push({
      name: fields[0]!,
      capacity: Number(fields[1]!.replace(',', '.')),
      currentSoc: Number(fields[2]!.replace(',', '.')),
      targetSoc: Number(fields[3]!.replace(',', '.')),
      maxKw: Number(fields[4]!.replace(',', '.')),
      deadlineHours: Number(fields[5]!.replace(',', '.')),
    })
  }
  return cars
}

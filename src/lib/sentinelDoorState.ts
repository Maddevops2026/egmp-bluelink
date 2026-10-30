export interface SentinelDoorState {
  observedAt: number
  open: boolean
  alerted: boolean
}

export function evaluateSentinelDoor(
  previous: SentinelDoorState | undefined,
  open: boolean | undefined,
  observedAt: number,
  now: number,
  away: boolean,
): { state: SentinelDoorState | undefined; notify: boolean } {
  if (
    open === undefined ||
    !Number.isFinite(observedAt) ||
    observedAt <= 0 ||
    observedAt > now ||
    now - observedAt > 60 * 60 * 1000 ||
    (previous && observedAt < previous.observedAt) ||
    (previous && observedAt === previous.observedAt && previous.open !== open)
  )
    return { state: previous, notify: false }
  if (!open) return { state: { observedAt, open: false, alerted: false }, notify: false }
  const alreadyAlerted = previous?.open && previous.alerted
  return {
    state: { observedAt, open: true, alerted: Boolean(alreadyAlerted || away) },
    notify: away && !alreadyAlerted,
  }
}

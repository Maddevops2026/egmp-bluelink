/**
 * Remembers when commands were sent by this app (app buttons, Siri, automatic features), so other features can tell
 * an intentional action from an unexpected one (ex: a charge stopped on purpose is not an anomaly).
 * Kept free of app imports so any module can use it.
 */

function getKey(type: string): string {
  return `egmp-bluelink-command-${type}-${Script.name().replaceAll(' ', '')}`
}

/**
 * Notes that a command was sent now.
 * @param type - processRequest command type (ex: 'stopCharge')
 */
export function noteCommandSent(type: string) {
  try {
    Keychain.set(getKey(type), String(Date.now()))
  } catch (_error) {
    // best effort
  }
}

/**
 * @param type - processRequest command type
 * @returns When this command was last sent (epoch milliseconds), or 0
 */
export function getLastCommandTime(type: string): number {
  try {
    const key = getKey(type)
    return Keychain.contains(key) ? Number(Keychain.get(key)) || 0 : 0
  } catch (_error) {
    return 0
  }
}

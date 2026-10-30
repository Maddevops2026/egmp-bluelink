/**
 * Claude API key of the AI copilot, stored alone in the Keychain (never in the app config).
 * Kept free of app imports so the settings screens can use it without an import cycle.
 */

function getKeyName(): string {
  return `egmp-bluelink-claude-api-key-${Script.name().replaceAll(' ', '')}`
}

/** @returns True when an API key is saved */
export function hasCopilotKey(): boolean {
  return Keychain.contains(getKeyName())
}

/** @returns The saved API key, or an empty string */
export function getCopilotKey(): string {
  return hasCopilotKey() ? Keychain.get(getKeyName()) : ''
}

/**
 * Saves (or removes, when empty) the Claude API key.
 * @param apiKey - Claude API key
 */
export function setCopilotKey(apiKey: string | undefined) {
  const key = getKeyName()
  if (apiKey && apiKey.trim()) Keychain.set(key, apiKey.trim())
  else if (Keychain.contains(key)) Keychain.remove(key)
}

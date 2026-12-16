/** Multi-provider copilot settings. Secrets stay in Keychain, never in the app config. */
export type CopilotProvider = 'claude' | 'openai' | 'gemini' | 'muse' | 'custom'
export interface CopilotProviderSettings {
  provider: CopilotProvider
  model: string
  endpoint?: string
}
export const COPILOT_PROVIDERS: CopilotProvider[] = ['claude', 'openai', 'gemini', 'muse', 'custom']
const DEFAULT_MODELS: Record<CopilotProvider, string> = {
  claude: 'claude-opus-5-5',
  openai: 'gpt-6.3-astra',
  gemini: 'gemini-4-hydrogen',
  muse: 'muse-ember-1.1',
  custom: '',
}
export function getDefaultCopilotModel(provider: CopilotProvider): string {
  return DEFAULT_MODELS[provider]
}
const suffix = () => Script.name().replaceAll(' ', '')
const legacyClaudeKey = () => `egmp-bluelink-claude-api-key-${suffix()}`
const providerKey = (provider: CopilotProvider) =>
  provider === 'claude' ? legacyClaudeKey() : `egmp-bluelink-ai-key-${provider}-${suffix()}`
const settingsKey = () => `egmp-bluelink-ai-provider-${suffix()}`

export function getCopilotProviderSettings(): CopilotProviderSettings {
  try {
    if (!Keychain.contains(settingsKey())) return { provider: 'claude', model: DEFAULT_MODELS.claude }
    const saved = JSON.parse(Keychain.get(settingsKey())) as Partial<CopilotProviderSettings>
    const provider = COPILOT_PROVIDERS.includes(saved.provider as CopilotProvider)
      ? (saved.provider as CopilotProvider)
      : 'claude'
    return {
      provider,
      model: typeof saved.model === 'string' && saved.model.trim() ? saved.model.trim() : DEFAULT_MODELS[provider],
      ...(typeof saved.endpoint === 'string' && saved.endpoint.trim() ? { endpoint: saved.endpoint.trim() } : {}),
    }
  } catch (_error) {
    return { provider: 'claude', model: DEFAULT_MODELS.claude }
  }
}
export function setCopilotProviderSettings(settings: CopilotProviderSettings): void {
  if (!COPILOT_PROVIDERS.includes(settings.provider)) return
  Keychain.set(
    settingsKey(),
    JSON.stringify({
      provider: settings.provider,
      model: settings.model.trim() || DEFAULT_MODELS[settings.provider],
      ...(settings.endpoint?.trim() ? { endpoint: settings.endpoint.trim() } : {}),
    }),
  )
}
export function hasCopilotKey(provider = getCopilotProviderSettings().provider): boolean {
  return Keychain.contains(providerKey(provider))
}
export function getCopilotKey(provider = getCopilotProviderSettings().provider): string {
  return hasCopilotKey(provider) ? Keychain.get(providerKey(provider)) : ''
}
export function setCopilotKey(apiKey: string | undefined, provider = getCopilotProviderSettings().provider): void {
  const key = providerKey(provider)
  if (apiKey?.trim()) Keychain.set(key, apiKey.trim())
  else if (Keychain.contains(key)) Keychain.remove(key)
}

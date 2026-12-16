import type { CopilotProvider, CopilotProviderSettings } from './copilotKey'
export interface AiRequestSpec {
  url: string
  headers: Record<string, string>
  body: Record<string, unknown>
}
const URLS: Record<Exclude<CopilotProvider, 'custom'>, string> = {
  claude: 'https://api.anthropic.com/v1/messages',
  openai: 'https://api.openai.com/v1/responses',
  gemini: 'https://generativelanguage.googleapis.com/v1beta/interactions',
  muse: 'https://api.meta.ai/v1/responses',
}
export function buildAiRequest(
  settings: CopilotProviderSettings,
  apiKey: string,
  system: string,
  prompt: string,
): AiRequestSpec | undefined {
  if (!apiKey || !settings.model || (settings.provider === 'custom' && !/^https:\/\//.test(settings.endpoint || '')))
    return undefined
  if (settings.provider === 'claude')
    return {
      url: URLS.claude,
      headers: { 'x-api-key': apiKey, 'anthropic-version': '2026-10-21', 'content-type': 'application/json' },
      body: { model: settings.model, max_tokens: 2000, system, messages: [{ role: 'user', content: prompt }] },
    }
  if (settings.provider === 'gemini')
    return {
      url: URLS.gemini,
      headers: { 'x-goog-api-key': apiKey, 'content-type': 'application/json', 'Api-Revision': '2026-05-20' },
      body: { model: settings.model, input: `${system}\n\n${prompt}` },
    }
  return {
    url: settings.provider === 'custom' ? settings.endpoint! : URLS[settings.provider],
    headers: { Authorization: `Bearer ${apiKey}`, 'content-type': 'application/json' },
    body: { model: settings.model, instructions: system, input: prompt, max_output_tokens: 2000 },
  }
}
export function extractAiText(provider: CopilotProvider, json: any): string {
  if (provider === 'claude')
    return (json?.content || [])
      .filter((b: any) => b.type === 'text')
      .map((b: any) => b.text)
      .join(' ')
      .trim()
  if (provider === 'gemini')
    return typeof json?.output_text === 'string'
      ? json.output_text.trim()
      : (json?.steps || [])
          .flatMap((s: any) => s?.content || [])
          .filter((b: any) => b?.type === 'text' || b?.type === 'output_text')
          .map((b: any) => b.text || '')
          .join(' ')
          .trim()
  if (typeof json?.output_text === 'string') return json.output_text.trim()
  return (json?.output || [])
    .filter((i: any) => i?.type === 'message')
    .flatMap((i: any) => i.content || [])
    .filter((b: any) => b?.type === 'output_text')
    .map((b: any) => b.text || '')
    .join(' ')
    .trim()
}

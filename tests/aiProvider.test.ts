import { describe, expect, it } from 'vitest'
import { buildAiRequest, extractAiText } from '../src/lib/aiProvider'

describe('AI providers', () => {
  it('builds provider requests', () => {
    expect(buildAiRequest({ provider: 'claude', model: 'c' }, 'secret', 's', 'p')).toMatchObject({
      headers: { 'x-api-key': 'secret' },
    })
    expect(buildAiRequest({ provider: 'openai', model: 'g' }, 'secret', 's', 'p')).toMatchObject({
      url: 'https://api.openai.com/v1/responses',
      headers: { Authorization: 'Bearer secret' },
    })
    expect(buildAiRequest({ provider: 'muse', model: 'm' }, 'secret', 's', 'p')?.url).toBe(
      'https://api.meta.ai/v1/responses',
    )
    expect(buildAiRequest({ provider: 'gemini', model: 'x' }, 'secret', 's', 'p')).toMatchObject({
      headers: { 'x-goog-api-key': 'secret' },
    })
  })
  it('requires HTTPS for custom', () => {
    expect(buildAiRequest({ provider: 'custom', model: 'x', endpoint: 'http://bad' }, 'k', 's', 'p')).toBeUndefined()
  })
  it('extracts provider text', () => {
    expect(extractAiText('claude', { content: [{ type: 'text', text: 'Claude' }] })).toBe('Claude')
    expect(
      extractAiText('openai', { output: [{ type: 'message', content: [{ type: 'output_text', text: 'GPT' }] }] }),
    ).toBe('GPT')
    expect(extractAiText('gemini', { output_text: 'Gemini' })).toBe('Gemini')
  })
})

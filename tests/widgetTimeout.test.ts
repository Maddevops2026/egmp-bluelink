import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import ts from 'typescript'

// widget.ts draws with Scriptable classes at load time: only the function under test is compiled and run here
// Fins de ligne normalisees en LF: sur Windows le fichier peut etre en CRLF, et la recherche de '\n}\n' echouerait
const source = readFileSync(new URL('../src/widget.ts', import.meta.url), 'utf8').replace(/\r\n/g, '\n')
const start = source.indexOf('async function refreshDataForWidgetWithTimeout')
const code = ts.transpile(source.slice(start, source.indexOf('\n}\n', start) + 2), { target: ts.ScriptTarget.ES2022 })

function run(refresh: () => Promise<unknown>) {
  let invalidated = false
  const Timer = {
    schedule: (ms: number, _repeats: boolean, callback: () => void) => {
      const id = setTimeout(callback, ms)
      return {
        invalidate: () => {
          invalidated = true
          clearTimeout(id)
        },
      }
    },
  }
  const bl = { getCachedStatus: () => 'cached' }
  const call = new Function(
    'Timer',
    'getWidgetLogger',
    'refreshDataForWidget',
    'bl',
    `${code}; return refreshDataForWidgetWithTimeout(bl, {}, 20)`,
  )
  return call(Timer, () => undefined, refresh, bl).then((result: unknown) => ({ result, invalidated }))
}

describe('widget refresh timeout', () => {
  it('shows the cached data when the API does not answer', async () => {
    const { result } = await run(() => new Promise(() => undefined))
    expect(result).toMatchObject({ status: 'cached' })
    // retry after 5 minutes, not 15 (the test waits 20 ms, so allow a small margin)
    const delayMs = (result as { nextRefresh: Date }).nextRefresh.getTime() - Date.now()
    expect(delayMs).toBeGreaterThan(4 * 60 * 1000)
    expect(delayMs).toBeLessThanOrEqual(5 * 60 * 1000)
  })

  it('uses the fresh data when the API answers in time, and stops the timer', async () => {
    expect(await run(async () => 'fresh')).toEqual({ result: 'fresh', invalidated: true })
  })
})

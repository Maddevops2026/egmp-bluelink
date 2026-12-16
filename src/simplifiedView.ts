import { getTable, Div, P, Spacer, confirm } from 'lib/scriptable-utils'
import { Config, loadConfigScreen } from 'config'
import type { Bluelink, Status, ClimateRequest } from 'lib/bluelink-regions/base'
import { t, TranslationKey } from 'lib/i18n'
import { statusColor } from 'lib/theme'
import {
  getWarmClimateRequest,
  getCoolClimateRequest,
  getClimateOffRequest,
  sendCommandAndWaitForCar,
} from 'lib/climate'
import { getVehicleDistanceUnit } from 'lib/format'

// Large touch targets and text for the simplified mode
const ROW_HEIGHT = 80
const FONT_SIZE = 26

const { present } = getTable<Record<string, never>>({ name: 'Simplified' })

// True while an action runs (the car can take a minute to answer): other taps are refused instead of sending
// the same command twice
let isBusy = false

/**
 * Car status as a short spoken sentence (battery, range, plugged in / charging, locked, climate).
 * @param config - App config (region and distance unit)
 * @param status - Car status
 * @returns The sentence, in the current language
 */
export function describeStatusForSpeech(config: Config, status: Status): string {
  const s = status.status
  return [
    t('a11y.battery', { soc: s.soc, range: s.range, unit: getVehicleDistanceUnit(config) }),
    s.isCharging ? t('a11y.charging') : s.isPluggedIn ? t('a11y.plugged') : t('a11y.notPlugged'),
    s.locked ? t('a11y.locked') : t('a11y.unlocked'),
    s.climate ? t('a11y.climateOn') : t('a11y.climateOff'),
  ].join(' ')
}

/** Speaks a sentence with the iPhone voice (and language), as feedback for VoiceOver and sighted users alike */
function say(text: string) {
  try {
    Speech.speak(text)
  } catch (_error) {
    // speech unavailable - the text is also shown in the alerts
  }
}

/**
 * Simplified mode: big buttons for the main functions, each action announced aloud.
 * @param config - App config
 * @param bl - Bluelink instance
 * @param openFullApp - Opens the full app (shown as a button when given, i.e. when the app starts in this mode)
 */
export async function loadSimplifiedScreen(config: Config, bl: Bluelink, openFullApp?: () => Promise<unknown>) {
  // same non-blocking login refresh as the full app; commands wait for it
  const authReady = bl.refreshAuth().catch(() => undefined)

  const row = (label: TranslationKey, onTap: () => void, color?: Color) =>
    Div(
      [
        P(t(label), {
          fontSize: FONT_SIZE,
          font: (n) => Font.boldSystemFont(n),
          align: 'left',
          ...(color && { color }),
        }),
      ],
      { height: ROW_HEIGHT, onTap },
    )

  // an action announces itself, runs (one at a time) and announces its result
  const action = (label: TranslationKey, run: () => Promise<string>, color?: Color) =>
    row(
      label,
      async () => {
        if (isBusy) {
          say(t('a11y.busy'))
          return
        }
        isBusy = true
        let result: string
        try {
          result = await run()
        } catch (_error) {
          result = t('a11y.failed')
        } finally {
          isBusy = false
        }
        say(result)
      },
      color,
    )

  // waits for the car's answer, like the app buttons: a timeout is never mistaken for a failure, so the owner is not
  // told to try again (and send the command twice) while the car is still answering
  const send = async (
    type: import('./lib/bluelink-regions/base').BluelinkCommandType,
    done: TranslationKey,
    payload?: ClimateRequest,
  ) => {
    await authReady
    say(t('a11y.sending'))
    return (await sendCommandAndWaitForCar(bl, type, payload)) ? t(done) : t('a11y.failed')
  }

  const status = async () => {
    await authReady
    try {
      return describeStatusForSpeech(config, await bl.getStatus(false, true))
    } catch (_error) {
      return t('a11y.statusFailed')
    }
  }

  const rows = [
    action('a11y.status', status),
    action('a11y.lock', () => send('lock', 'a11y.lockDone')),
    action(
      'a11y.unlock',
      async () =>
        (await confirm(t('a11y.confirmUnlock'), { confirmButtonTitle: t('a11y.unlock') }))
          ? await send('unlock', 'a11y.unlockDone')
          : t('a11y.cancelled'),
      statusColor('orange'),
    ),
    action('a11y.warm', () => send('climate', 'a11y.warmDone', getWarmClimateRequest(config))),
    action('a11y.cool', () => send('climate', 'a11y.coolDone', getCoolClimateRequest(config))),
    action('a11y.climateStop', () => send('climate', 'a11y.climateStopDone', getClimateOffRequest(config))),
    action('a11y.chargeStart', () => send('startCharge', 'a11y.chargeStartDone')),
    action('a11y.chargeStop', () => send('stopCharge', 'a11y.chargeStopDone')),
    // ways out: the full app, and the settings (where this mode is turned off)
    ...(openFullApp ? [row('a11y.fullApp', () => openFullApp())] : []),
    row('a11y.settings', () => loadConfigScreen(bl)),
  ]
  return present({
    defaultState: {},
    render: () => [
      Div([P(t('a11y.title'), { fontSize: 32, font: (n) => Font.boldSystemFont(n), align: 'left' })]),
      Spacer({ rowHeight: 10 }),
      ...rows,
    ],
  })
}

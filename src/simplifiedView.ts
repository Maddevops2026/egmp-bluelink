import { getTable, Div, P, Spacer, confirm } from 'lib/scriptable-utils'
import { Config } from 'config'
import type { Bluelink, Status, ClimateRequest } from 'lib/bluelink-regions/base'
import { t, TranslationKey } from 'lib/i18n'
import { statusColor } from 'lib/theme'
import { getWarmClimateRequest, getCoolClimateRequest, sendCommandAndWait } from 'lib/climate'

// Large touch targets and text for the simplified mode
const ROW_HEIGHT = 80
const FONT_SIZE = 26

const { present, connect } = getTable<{ busy: boolean }>({ name: 'Simplified' })

/**
 * Car status as a short spoken sentence (battery, range, plugged in / charging, locked, climate).
 * @param config - App config (distance unit)
 * @param status - Car status
 * @returns The sentence, in the current language
 */
export function describeStatusForSpeech(config: Config, status: Status): string {
  const s = status.status
  return [
    t('a11y.battery', { soc: s.soc, range: s.range, unit: config.distanceUnit }),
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
 */
export async function loadSimplifiedScreen(config: Config, bl: Bluelink) {
  const action = (label: TranslationKey, run: () => Promise<string>, color?: Color) =>
    connect(() =>
      Div(
        [
          P(t(label), {
            fontSize: FONT_SIZE,
            font: (n) => Font.boldSystemFont(n),
            align: 'left',
            ...(color && { color }),
          }),
        ],
        {
          height: ROW_HEIGHT,
          onTap: async () => {
            const result = await run()
            say(result)
          },
        },
      ),
    )
  const send = async (type: string, done: TranslationKey, payload?: ClimateRequest) =>
    (await sendCommandAndWait(bl, type, payload)) ? t(done) : t('a11y.failed')

  const rows = [
    action('a11y.status', async () => describeStatusForSpeech(config, await bl.getStatus(false, true))),
    action('a11y.lock', () => send('lock', 'a11y.lockSent')),
    action(
      'a11y.unlock',
      async () =>
        (await confirm(t('a11y.confirmUnlock'), { confirmButtonTitle: t('a11y.unlock') }))
          ? await send('unlock', 'a11y.unlockSent')
          : t('a11y.cancelled'),
      statusColor('orange'),
    ),
    action('a11y.warm', () => send('climate', 'a11y.warmSent', getWarmClimateRequest(config))),
    action('a11y.cool', () => send('climate', 'a11y.coolSent', getCoolClimateRequest(config))),
    action('a11y.climateStop', () =>
      send('climate', 'a11y.climateStopSent', {
        enable: false,
        frontDefrost: false,
        rearDefrost: false,
        steering: false,
        temp: config.climateTempCold,
        durationMinutes: 15,
      } as ClimateRequest),
    ),
    action('a11y.chargeStart', () => send('startCharge', 'a11y.chargeStartSent')),
    action('a11y.chargeStop', () => send('stopCharge', 'a11y.chargeStopSent')),
  ]
  return present({
    defaultState: { busy: false },
    render: () => [
      connect(() => Div([P(t('a11y.title'), { fontSize: 32, font: (n) => Font.boldSystemFont(n), align: 'left' })]))(),
      Spacer({ rowHeight: 10 }),
      ...rows.map((row) => row()),
    ],
  })
}

import { Spacer, getTable, Div, P, destructiveConfirm, textInput } from './lib/scriptable-utils'
import { t } from './lib/i18n'

const keychain_keys = ['egmp-bluelink-config', 'egmp-bluelink-cache', 'egmp-bluelink-widget']

// Keychain keys of the added features, all suffixed by the script name (see the getKey functions in src/lib/*.ts).
// Keep this list in sync when a feature stores a new key. The charging log and mileage files are kept on purpose
// (history and tax records).
const feature_key_prefixes = [
  'egmp-winter-lab', // manual winter experiments (winterLabView.ts)
  'egmp-bluelink-claude-api-key', // copilot API key (lib/copilotKey.ts)
  'egmp-bluelink-ai-provider',
  'egmp-bluelink-ai-key-openai',
  'egmp-bluelink-ai-key-gemini',
  'egmp-bluelink-ai-key-muse',
  'egmp-bluelink-ai-key-custom',
  'egmp-bluelink-siri-pending',
  'egmp-bluelink-parked',
  'egmp-bluelink-weather',
  'egmp-bluelink-plug-reminder',
  'egmp-bluelink-snow-alert',
  'egmp-bluelink-precondition-done',
  'egmp-bluelink-precondition-manual',
  'egmp-bluelink-health-notified',
  'egmp-bluelink-maintenance',
  'egmp-bluelink-anomalies',
  'egmp-bluelink-battery-guard',
  'egmp-bluelink-battery-passport',
  'egmp-bluelink-zero-strand',
  'egmp-bluelink-sentinel',
  'egmp-bluelink-smart-charge',
  'egmp-bluelink-hq-state',
  'egmp-bluelink-hq-events-CPC-D',
  'egmp-bluelink-hq-events-TPC-DPC',
  'egmp-bluelink-credits-remote',
  'egmp-bluelink-credits-alerts',
  ...['lock', 'unlock', 'climate', 'startCharge', 'stopCharge', 'chargeLimit', 'status', 'location'].map(
    (type) => `egmp-bluelink-command-${type}`,
  ),
]

;(async () => {
  if (config.runsWithSiri || config.runsInWidget) {
    return
  }

  const { present } = getTable<{
    foo: string
  }>({
    name: 'Reset',
  })

  return present({
    defaultState: {
      foo: 'foobar',
    },
    render: () => [Spacer({ rowHeight: 200 }), reset()],
  })
})()

function reset() {
  return Div(
    [
      P(t('reset.prompt'), {
        font: (n) => Font.boldSystemFont(n),
        fontSize: 25,
        align: 'center',
      }),
    ],
    {
      onTap() {
        destructiveConfirm(t('app.confirmReset'), {
          confirmButtonTitle: t('app.confirmResetButton'),
          onConfirm: () => {
            textInput(t('reset.confirmScriptName'), {
              initValue: 'egmp-bluelink',
              submitText: t('reset.reset'),
              onSubmit: (name) => {
                if (name) {
                  name = name.replaceAll(' ', '')
                  keychain_keys.push(`egmp-scriptable-bl-cache-${name}`)
                  keychain_keys.push(`egmp-scriptable-config-${name}`)
                  keychain_keys.push(`egmp-scriptable-widget-${name}`)
                  for (const prefix of feature_key_prefixes) keychain_keys.push(`${prefix}-${name}`)
                  for (const key of keychain_keys) {
                    if (Keychain.contains(key)) Keychain.remove(key)
                  }
                }
              },
            })
          },
        })
      },
    },
  )
}

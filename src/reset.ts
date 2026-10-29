import { Spacer, getTable, Div, P, destructiveConfirm, textInput } from './lib/scriptable-utils'
import { t } from './lib/i18n'

const keychain_keys = ['egmp-bluelink-config', 'egmp-bluelink-cache', 'egmp-bluelink-widget']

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

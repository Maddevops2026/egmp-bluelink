import { initRegionalBluelink } from 'lib/bluelink'
import { getBluelinkLogger } from 'lib/bluelink-regions/base'
import { getWidgetLogger } from 'widget'
import {
  createSmallWidget,
  createMediumWidget,
  createHomeScreenCircleWidget,
  createHomeScreenRectangleWidget,
  createErrorWidget,
  createHomeScreenInlineWidget,
  createWinterWidget,
  isWinterWidgetParameter,
} from 'widget'
import { createApp } from 'app'
import { getAppLogger } from './lib/util'
import { processSiriRequest } from 'siri'
import { getConfig, loadConfigScreen, configExists, setConfig, applyDisplayPreferences } from 'config'
import { confirm, quickOptions } from './lib/scriptable-utils'
import { t } from './lib/i18n'
import { runPlugReminderFromWidget } from './lib/plugReminder'
import { runPreconditionFromWidget } from './lib/precondition'
import { runTomorrowPlanCheck } from './lib/tomorrowPlan'
import { runSnowAlertFromWidget } from './lib/snowAlert'
import { runPeakCheckFromWidget } from './lib/hqPeak'
import { runSmartChargeFromWidget, runSmartChargeCheck } from './lib/smartCharge'
import { runBatteryGuardFromWidget } from './lib/batteryGuard'
import { loadSimplifiedScreen } from './simplifiedView'
import { onStatusUpdate } from './lib/statusHooks'
;(async () => {
  // load config on first run if not configured
  if (!configExists() && (config.runsWithSiri || config.runsInWidget)) return
  if (!configExists()) {
    await loadConfigScreen()
    if (!configExists()) return
  }

  const logger = getAppLogger()
  const blConfig = getConfig()
  // language (and theme) preferences must be applied before anything is displayed
  applyDisplayPreferences(blConfig)
  let bl = undefined

  // Init Bluelink - Deal with region exceptions if needed
  try {
    // main app handles refreshing auth in non blocking way
    bl = await initRegionalBluelink(blConfig, config.runsWithSiri || config.runsInWidget ? true : false)
  } catch (e) {
    const error = e instanceof Error ? e.message : e
    const errorMessage = t('index.initError', { error: String(error) })
    const errorMessageShort = errorMessage.replace(/\{.*\}/, '')
    logger.log(errorMessage)
    if (!config.runsWithSiri && !config.runsInWidget) {
      // labels are translated, values stay in English so the logic below is unchanged
      const menuOptions = [
        { label: t('common.ok'), value: 'Ok' },
        { label: t('index.settings'), value: 'Settings' },
        { label: t('index.shareDebugLogs'), value: 'Share Debug Logs' },
      ]
      await quickOptions(menuOptions, {
        title: errorMessageShort,
        onOptionSelect: async (opt) => {
          if (opt === 'Ok') return
          switch (opt) {
            case 'Share Debug Logs': {
              const blRedactedLogs = getBluelinkLogger().readAndRedact()
              const widgetLogs = getWidgetLogger().readAndRedact()
              const appLogs = getAppLogger().readAndRedact()
              await ShareSheet.present([
                'Bluelink API logs:',
                blRedactedLogs,
                'Widget Logs',
                widgetLogs,
                'App Logs',
                appLogs,
              ])
              break
            }
            case 'Settings': {
              await loadConfigScreen()
              break
            }
          }
        },
      })
    } else {
      if (config.runsInWidget) {
        Script.setWidget(createErrorWidget(errorMessage))
      } else {
        Script.setShortcutOutput(errorMessage)
      }
      Script.complete()
    }
    return
  }

  // deal with login failure, multiple car selection - main app only
  if (!bl || bl.loginFailed()) {
    if (config.runsWithSiri || config.runsInWidget) {
      return
    }
    if (bl && bl.loginFailed()) {
      // check for car option selection
      const carOptions = bl.getCarOptions()
      if (carOptions.length > 0) {
        const carOptionsNames = carOptions.map((car) => ({
          name: car.nickName.length > 0 ? `${car.nickName} - ${car.modelName}` : `${car.modelYear} ${car.modelName}`,
          vin: car.vin,
        }))
        await quickOptions(
          carOptionsNames.map((car) => car.name),
          {
            title: t('index.multipleCars'),
            onOptionSelect: (opt) => {
              const selectedCar = carOptionsNames.find((car) => car.name === opt)
              if (selectedCar) {
                blConfig.vin = selectedCar.vin
                setConfig(blConfig)
              }
            },
          },
        )
      } else {
        await confirm(t('index.loginFailed'), {
          confirmButtonTitle: t('common.ok'),
          includeCancel: false,
        })
        await loadConfigScreen()
        return
      }
    }

    if (!bl) {
      logger.log('Bluelink instance is undefined')
      await confirm(t('index.initFailed'), {
        confirmButtonTitle: t('common.ok'),
        includeCancel: false,
      })
      return
    }
  }

  // actual app / widget / siri response handiling
  if (config.runsInWidget) {
    let widget: ListWidget | undefined
    // winter widget: home screen widget whose Scriptable "Parameter" is "winter" / "hiver"
    const isWinterWidget = isWinterWidgetParameter(args.widgetParameter)
    switch (config.widgetFamily) {
      case 'accessoryCircular':
        widget = await createHomeScreenCircleWidget(blConfig, bl)
        break
      case 'accessoryRectangular':
        widget = await createHomeScreenRectangleWidget(blConfig, bl)
        break
      case 'accessoryInline':
        widget = await createHomeScreenInlineWidget(blConfig, bl)
        break
      case 'small':
        widget = isWinterWidget
          ? await createWinterWidget(blConfig, bl, 'small')
          : await createSmallWidget(blConfig, bl)
        break
      default:
        widget = isWinterWidget
          ? await createWinterWidget(blConfig, bl, 'medium')
          : await createMediumWidget(blConfig, bl)
        break
    }
    // evening plug in reminder (winter settings) - checked on every widget refresh, one notification per evening at most
    await runPlugReminderFromWidget(blConfig, bl.getCachedStatus(), widget)
    // status based features (charging log and notifications, vehicle health) on the status the widget just refreshed
    await onStatusUpdate(blConfig, bl.getCachedStatus())
    // overnight snow alert (winter settings)
    await runSnowAlertFromWidget(blConfig, bl.getCachedStatus(), widget)
    // Hydro-Québec peak events: pause / resume home charging
    await runPeakCheckFromWidget(blConfig, bl, widget)
    // V2L / camping battery guard: refresh every 15 minutes while active
    await runBatteryGuardFromWidget(blConfig, bl.getCachedStatus(), widget)
    // best time to charge: delayed home charge restart
    await runSmartChargeFromWidget(blConfig, bl, widget)
    // departure preconditioning from the calendar - starts the climate when the next departure is close
    await runPreconditionFromWidget(blConfig, bl, widget)
    // tomorrow plan: evening notification with the charge target of the next day (once a day, when enabled)
    try {
      await runTomorrowPlanCheck(blConfig, bl.getCachedStatus(), false)
    } catch (_error) {
      // never break the widget
    }
    Script.setWidget(widget)
    Script.complete()
  } else if (config.runsWithSiri) {
    Script.setShortcutOutput(await processSiriRequest(blConfig, bl, args.shortcutParameter))
    await onStatusUpdate(blConfig, bl.getCachedStatus())
    Script.complete()
  } else {
    try {
      // check if we need to restart script - needed to clear out any login webviews
      if (bl.needRestart()) {
        logger.log('Restarting script to clear webview')
        const scriptUrl = URLScheme.forRunningScript()
        Safari.open(scriptUrl)
        return
      }

      // opening the app restarts a delayed charge when its time has come (also from the safety notification)
      runSmartChargeCheck(blConfig, bl, bl.getCachedStatus())
      // simplified mode (big buttons, spoken feedback) when chosen in the settings
      // (with a button to open the full app)
      const resp = blConfig.simplifiedMode
        ? await loadSimplifiedScreen(blConfig, bl, () => createApp(blConfig, bl))
        : await createApp(blConfig, bl)
      // @ts-ignore - undocumented api
      App.close() // add this back after dev
      Script.complete()
      return resp
    } catch (error) {
      logger.log(`main error ${JSON.stringify(error)}`)
    }
  }
})()

import { Config, getConfig, STANDARD_CLIMATE_OPTIONS, getClimateOptionLabel } from 'config'
import { Bluelink, Status, ClimateRequest, ChargeLimit } from './lib/bluelink-regions/base'
import {
  getTable,
  Div,
  P,
  Img,
  quickOptions,
  DivChild,
  Spacer,
  destructiveConfirm,
  confirm,
  OK,
  textInput,
} from 'lib/scriptable-utils'
import {
  loadConfigScreen,
  deleteConfig,
  setConfig,
  ClimateSeatSetting,
  ClimateSeatSettingCool,
  ClimateSeatSettingWarm,
} from 'config'
import { Version } from 'lib/version'
import { loadAboutScreen, doDowngrade } from 'about'
import { deleteWidgetCache } from 'widget'
import { getAppLogger } from './lib/util'
import { getWidgetLogger } from 'widget'
import {
  sleep,
  loadTintedIcons,
  getTintedIcon,
  getAngledTintedIconAsync,
  getChargingIcon,
  dateStringOptions,
  getChargeCompletionString,
  getChargingPowerString,
} from 'lib/util'
import { t, getLocale } from 'lib/i18n'
import { statusColor, panelColor } from 'lib/theme'
import { drawPixelGauge } from 'lib/pixelGauge'
import { MENU_GROUPS, toggleMenuGroup, type MenuGroup, type MenuItemId } from 'lib/menuGroups'
import { getStormClimateRequest, getStormDuration } from 'lib/storm'
import { getHealthIssues, getHealthSummary } from 'lib/vehicleHealth'
import { onStatusUpdate } from 'lib/statusHooks'
import { noteCommandSent } from 'lib/commandLog'
import { loadChargingLogScreen } from 'chargingLogView'
import { loadTripPlanner } from 'tripView'
import { loadMaintenanceScreen } from 'maintenanceView'
import { loadParkingMenu } from 'parkingView'
import { loadProfitScreen } from 'profitView'
import { loadBatteryHealthScreen } from 'batteryHealthView'
import { askCopilot } from 'lib/copilot'
import { loadMileageScreen } from 'mileageView'
import { loadSimplifiedScreen } from 'simplifiedView'
import { getDepartureAdvice } from 'lib/departureAdvice'
import { getVehicleDistanceUnit } from 'lib/format'
import { shareFamilyCard, showV2lSimulation } from 'practicalView'
import { showBreakdownKit, showExpenseSplit, showTripSandbox } from 'tripToolsView'
import { showCommunityReports, showHomeSnapshot, showPersonalRange } from 'innovationView'
import { showBreakdownLab, showForecastLearning, showV2lMutualAid } from 'learningLabView'
import { showWinterLab } from 'winterLabView'
import { showChargeAudit, showDataRadar, showResiliencePlan } from 'resilienceAuditView'
import { createDecisionTrace, saveDecisionTrace, showDecisionTraces, showSharedChargerPlan } from 'decisionToolsView'
import type { DecisionTrace } from 'lib/decisionTrace'

interface updatingActions {
  status?: {
    image: Image
    text: string
  }
  lock?: {
    image: Image
    text: string
  }
  climate?: {
    image: Image
    text: string
  }
  charge?: {
    image: Image
    text: string
  }
  chargeLimit?: {
    image: Image
    text: string
  }
}

let isUpdating = false
let updatingIconAngle = 0
const logger = getAppLogger()

const { present, connect, setState } = getTable<{
  name: string
  odometer: number
  soc: number
  isCharging: boolean
  isPluggedIn: boolean
  remainingChargeTimeMins: number
  range: number
  locked: boolean
  isClimateOn: boolean
  chargingPower: number
  lastUpdated: number
  twelveSoc: number
  updatingActions: updatingActions | undefined
  appIcon: Image
  chargeLimit: ChargeLimit | undefined
  /** Identifiers of the tool groups that are open (all closed at launch) */
  openMenuGroups: string[]
}>({
  name: 'Testing',
})

const MIN_API_REFRESH_TIME = 900000 // 15 minutes

export async function createApp(config: Config, bl: Bluelink) {
  await loadTintedIcons()

  // not blocking call - render UI with last cache and then update from a non forced remote call (i.e. to server but not to car)
  // if its been at least MIN_API_REFRESH_TIME milliseconds
  const cachedStatus = bl.getCachedStatus()
  if (!cachedStatus || cachedStatus.status.lastStatusCheck < Date.now() + MIN_API_REFRESH_TIME) {
    // non blocking refresh of Auth then status call
    bl.refreshAuth().then(async () => {
      bl.getStatus(false, true).then(async (status) => {
        updateStatus(status)
      })
    })
  }

  // fetch app icon
  const appIcon = await bl.getCarImage(config.carColor)

  // async check if prompt for update is required
  if (config.promptForUpdate) {
    const version = new Version('andyfase', 'egmp-bluelink-scriptable')
    version.promptForUpdate().then((updateRequired: boolean) => {
      if (updateRequired) {
        // labels are translated, values stay in English so the logic below is unchanged
        const menuOptions = [
          { label: t('app.seeDetails'), value: 'See Details' },
          { label: t('common.cancel'), value: 'Cancel' },
          { label: t('app.neverAskAgain'), value: 'Never Ask Again' },
        ]
        quickOptions(menuOptions, {
          title: t('app.updateAvailable'),
          onOptionSelect: (opt) => {
            if (opt === 'See Details') {
              loadAboutScreen()
            } else if (opt === 'Never Ask Again') {
              config.promptForUpdate = false
              setConfig(config)
            }
          },
        })
      }
    })
  }

  return present({
    defaultState: {
      name: cachedStatus.car.nickName || `${cachedStatus.car.modelName}`,
      odometer: cachedStatus.status.odometer,
      soc: cachedStatus.status.soc,
      isCharging: cachedStatus.status.isCharging,
      isPluggedIn: cachedStatus.status.isPluggedIn,
      remainingChargeTimeMins: cachedStatus.status.remainingChargeTimeMins,
      range: cachedStatus.status.range,
      locked: cachedStatus.status.locked,
      isClimateOn: cachedStatus.status.climate,
      chargingPower: cachedStatus.status.chargingPower,
      lastUpdated: cachedStatus.status.lastRemoteStatusCheck,
      updatingActions: undefined,
      twelveSoc: cachedStatus.status.twelveSoc,
      appIcon: appIcon,
      chargeLimit: cachedStatus.status.chargeLimit,
      openMenuGroups: [],
    },
    render: () => [
      pageTitle(),
      batteryStatus(bl),
      pageImage(bl),
      pageIcons(bl),
      pageMenu(bl),
      Spacer({ rowHeight: 60 }),
      settings(bl),
    ],
  })
}

const pageTitle = connect(({ state: { name } }) => {
  return Div(
    [
      P(name, {
        font: (n) => Font.boldSystemFont(n),
        fontSize: 35,
        align: 'left',
        width: '90%',
      }),
      Img(getTintedIcon('about'), { align: 'right' }),
    ],
    {
      onTap: () => {
        loadAboutScreen()
      },
    },
  )
})

const settings = (bl: Bluelink) => {
  return Div(
    [
      Img(getTintedIcon('settings'), { align: 'left' }),
      P(t('app.settings'), {
        font: (n) => Font.boldSystemFont(n),
        fontSize: 20,
        align: 'left',
        width: '90%',
      }),
    ],
    {
      onTap: () => {
        loadConfigScreen(bl)
      },
      onTripleTap() {
        const menuOptions = [
          { label: t('index.shareDebugLogs'), value: 'Share Debug Logs' },
          { label: t('app.resetAllSettings'), value: 'Reset All Settings' },
          { label: t('app.downgrade'), value: 'Downgrade to Previous Version' },
          { label: t('common.cancel'), value: 'Cancel' },
        ]
        quickOptions(menuOptions, {
          title: t('app.debugTitle'),
          onOptionSelect: (opt) => {
            if (opt === 'Cancel') return
            switch (opt) {
              case 'Share Debug Logs': {
                const blRedactedLogs = bl.getLogger().readAndRedact()
                const widgetLogs = getWidgetLogger().readAndRedact()
                const appLogs = getAppLogger().readAndRedact()
                ShareSheet.present([
                  'Bluelink API logs:',
                  blRedactedLogs,
                  'Widget Logs',
                  widgetLogs,
                  'App Logs',
                  appLogs,
                ])
                break
              }
              case 'Reset All Settings': {
                destructiveConfirm(t('app.confirmReset'), {
                  confirmButtonTitle: t('app.confirmResetButton'),
                  onConfirm: () => {
                    bl.deleteCache()
                    deleteConfig()
                    deleteWidgetCache()
                    // @ts-ignore - undocumented api
                    App.close()
                  },
                })
                break
              }
              case 'Downgrade to Previous Version': {
                destructiveConfirm(t('app.confirmDowngrade'), {
                  confirmButtonTitle: t('app.confirmDowngradeButton'),
                  onConfirm: () => {
                    doDowngrade()
                    // @ts-ignore - undocumented api
                    App.close()
                  },
                })
                break
              }
            }
          },
        })
      },
    },
  )
}

/**
 * Large percentage font: DIN Alternate (road signage typeface, shipped with iOS). Falls back to the bold system font
 * if iOS does not know it.
 */
function heroFont(size: number): Font {
  try {
    return new Font('DINAlternate-Bold', size)
  } catch (_error) {
    return Font.boldSystemFont(size)
  }
}

// Battery panel: the percentage, the range and the pixel gauge, on a tinted background
const batteryStatus = connect(({ state: { soc, range, isCharging, isPluggedIn } }, bl: Bluelink) => {
  const chargingIcon = getChargingIcon(isCharging, isPluggedIn)
  const panel = panelColor()
  const gauge = drawPixelGauge(soc, isCharging, Device.isUsingDarkAppearance())
  return Div([
    Div(
      [
        P(`${soc.toString()} %`, { align: 'left', font: heroFont, fontSize: 54, width: '40%' }),
        chargingIcon ? Img(getTintedIcon(chargingIcon), { align: 'left', width: '12%' }) : undefined,
        P(`~ ${range} ${bl.getDistanceUnit()}`, { align: 'right', fontSize: 22, width: chargingIcon ? '48%' : '60%' }),
      ],
      { bgColor: panel, height: 70 },
    ),
    // the image is decorative: the percentage above carries the information for VoiceOver
    // tall enough that the width, not the row height, limits the image: the pixels then reach the range text
    Div([Img(gauge, { align: 'left', width: '100%' })], { bgColor: panel, height: 64 }),
  ])
})

const pageIcons = connect(
  (
    {
      state: {
        isCharging,
        lastUpdated,
        remainingChargeTimeMins,
        chargingPower,
        isClimateOn,
        locked,
        updatingActions,
        twelveSoc,
        chargeLimit,
      },
    },
    bl: Bluelink,
  ) => {
    const lastSeen = new Date(lastUpdated)
    const batteryIcon = isCharging ? 'charging' : 'not-charging'
    const batteryText = t('app.notCharging')
    const chargingPowerText = getChargingPowerString(chargingPower)
    let chargingPowerTextRowPercentage = '25%'

    // annoying but impacts UI fairly significantly.
    if (chargingPowerText.length <= 4)
      chargingPowerTextRowPercentage = '15%' // '? kw'
    else if (chargingPowerText.length <= 6)
      chargingPowerTextRowPercentage = '18%' // '1.2 kw'
    else if (chargingPowerText.length <= 7)
      chargingPowerTextRowPercentage = '21%' // '10.5 kw'
    else if (chargingPowerText.length <= 8) chargingPowerTextRowPercentage = '25%' // '222.1 kw'

    const chargingRow: DivChild[] = []
    if (updatingActions && updatingActions.charge) {
      chargingRow.push(P(updatingActions.charge.text, { align: 'left', width: '70%', color: statusColor('orange') }))
    } else if (isCharging) {
      // @ts-ignore
      chargingRow.push(P(chargingPowerText, { align: 'left', width: chargingPowerTextRowPercentage }))
      chargingRow.push(Img(getTintedIcon('charging-complete'), { align: 'left', width: '10%' }))
      chargingRow.push(P(`${getChargeCompletionString(lastSeen, remainingChargeTimeMins)}`, { align: 'left' }))
    } else {
      chargingRow.push(P(batteryText, { align: 'left', width: '70%' }))
    }

    const conditioningText = isClimateOn ? t('app.climateOn') : t('app.climateOff')
    const conditioningIcon = isClimateOn ? 'climate-on' : 'climate-off'

    const lockedText = locked ? t('app.carLocked') : t('app.carUnlocked')
    const lockedIcon = locked ? 'locked' : 'unlocked'

    const twelveSocBaseText = twelveSoc > 0 ? t('app.twelveVolt', { percent: twelveSoc }) : t('app.twelveVoltUnknown')
    // vehicle health: number of warnings next to the 12V battery, details on tap
    const healthIssues = getHealthIssues(getConfig(), bl.getCachedStatus())
    const twelveSocText =
      healthIssues.length === 0
        ? twelveSocBaseText
        : `${twelveSocBaseText} · ${
            healthIssues.length === 1 ? t('health.oneIssue') : t('health.issues', { count: healthIssues.length })
          }`

    // find charge limit name based on current values
    let chargeLimitName = undefined
    const config = getConfig()
    if (chargeLimit && config.chargeLimits) {
      const matchedLimits = Object.values(config.chargeLimits).filter(
        (x) => x.acPercent === chargeLimit.acPercent && x.dcPercent === chargeLimit.dcPercent,
      )
      if (matchedLimits.length > 0) chargeLimitName = matchedLimits[0]?.name || undefined
    }
    const chargeLimitPercentText = chargeLimit ? `${chargeLimit.acPercent}% / ${chargeLimit.dcPercent}%` : undefined
    const chargeLimitText = chargeLimitPercentText
      ? chargeLimitName
        ? t('app.chargeLimitNamed', { name: chargeLimitName })
        : t('app.chargeLimitValues', { limits: chargeLimitPercentText })
      : t('app.setChargeLimit')

    return Div([
      Div(
        [
          ...[
            Img(updatingActions && updatingActions.charge ? updatingActions.charge.image : getTintedIcon(batteryIcon), {
              align: 'center',
              width: '30%',
            }),
          ],
          ...chargingRow,
        ],
        {
          onTap() {
            if (isUpdating) {
              return
            }
            const menuOptions = [
              { label: t('app.charge.start'), value: 'Charge' },
              { label: t('app.charge.stop'), value: 'Stop Charging' },
              { label: t('common.cancel'), value: 'Cancel' },
            ]
            quickOptions(menuOptions, {
              title: t('app.charge.title'),
              onOptionSelect: (opt) => {
                if (opt === 'Cancel') return
                doAsyncUpdate({
                  command: opt === 'Charge' ? 'startCharge' : 'stopCharge',
                  bl: bl,
                  actions: updatingActions,
                  actionKey: 'charge',
                  updatingText: opt === 'Charge' ? t('app.charge.starting') : t('app.charge.stopping'),
                  successText: opt === 'Charge' ? t('app.charge.started') : t('app.charge.stopped'),
                  failureText: opt === 'Charge' ? t('app.charge.startFailed') : t('app.charge.stopFailed'),
                  successCallback: (data) => {
                    updateStatus({
                      ...bl.getCachedStatus(),
                      status: {
                        ...data,
                        isCharging: opt === 'Charge' ? true : false,
                      },
                    } as Status)
                  },
                })
              },
            })
          },
        },
      ),
      Div(
        [
          Img(
            updatingActions && updatingActions.climate
              ? updatingActions.climate.image
              : getTintedIcon(conditioningIcon),
            { align: 'center' },
          ),
          P(updatingActions && updatingActions.climate ? updatingActions.climate.text : conditioningText, {
            align: 'left',
            width: '70%',
            ...(updatingActions && updatingActions.climate && { color: statusColor('orange') }),
          }),
        ],
        {
          onTap() {
            if (isUpdating) {
              return
            }
            const config = getConfig() // always re-read in case config has been mutated by config screens, and app page is not refreshed
            const customClimates = Object.values(config.customClimates).map((x) => x.name)
            const climateOptions = (
              config.hideDefaultClimates && customClimates.length > 0
                ? customClimates
                : customClimates.concat(STANDARD_CLIMATE_OPTIONS)
            ).map((name) => ({ label: getClimateOptionLabel(name), value: name }))
            quickOptions(climateOptions, {
              title: t('app.climate.title'),
              onOptionSelect: (opt) => {
                if (opt === 'Cancel') return
                if (opt === 'Storm') {
                  startStormMode(bl, updatingActions)
                  return
                }
                let payload = undefined
                if (!STANDARD_CLIMATE_OPTIONS.includes(opt)) {
                  payload = Object.values(config.customClimates).filter((x) => x.name === opt)[0]
                }
                doAsyncUpdate({
                  command: 'climate',
                  bl: bl,
                  payload: payload
                    ? ({
                        ...payload,
                        enable: true,
                        ...(payload.seatClimate &&
                          payload.seatClimate !== 'Off' && {
                            seatClimateOption: {
                              driver: ClimateSeatSetting[payload.seatClimate],
                              passenger: ['ALL', 'FRONT'].includes(payload.seatClimateSettings)
                                ? ClimateSeatSetting[payload.seatClimate]
                                : 0,
                              rearLeft: ['ALL'].includes(payload.seatClimateSettings)
                                ? ClimateSeatSetting[payload.seatClimate]
                                : 0,
                              rearRight: ['ALL'].includes(payload.seatClimateSettings)
                                ? ClimateSeatSetting[payload.seatClimate]
                                : 0,
                            },
                          }),
                      } as ClimateRequest)
                    : ({
                        enable: opt !== 'Off' ? true : false,
                        frontDefrost: opt === 'Warm' ? true : false,
                        rearDefrost: opt === 'Warm' ? true : false,
                        steering: opt === 'Warm' ? true : false,
                        temp: opt === 'Warm' ? config.climateTempWarm : config.climateTempCold,
                        durationMinutes: 15,
                        ...(config.climateSeatLevel !== 'Off' && {
                          seatClimateOption:
                            opt === 'Warm'
                              ? {
                                  driver: ClimateSeatSettingWarm[config.climateSeatLevel],
                                  passenger: ClimateSeatSettingWarm[config.climateSeatLevel],
                                  rearLeft: 0,
                                  rearRight: 0,
                                }
                              : {
                                  driver: ClimateSeatSettingCool[config.climateSeatLevel],
                                  passenger: ClimateSeatSettingCool[config.climateSeatLevel],
                                  rearLeft: 0,
                                  rearRight: 0,
                                },
                        }),
                      } as ClimateRequest),
                  actions: updatingActions,
                  actionKey: 'climate',
                  updatingText: payload
                    ? t('app.climate.startingCustom')
                    : opt === 'Warm'
                      ? t('app.climate.startingWarm')
                      : opt === 'Cool'
                        ? t('app.climate.startingCool')
                        : t('app.climate.stopping'),
                  successText: payload
                    ? t('app.climate.startedCustom')
                    : opt === 'Warm'
                      ? t('app.climate.startedWarm')
                      : opt === 'Cool'
                        ? t('app.climate.startedCool')
                        : t('app.climate.stopped'),
                  failureText: opt === 'Off' ? t('app.climate.stopFailed') : t('app.climate.startFailed'),
                  successCallback: (data) => {
                    updateStatus({
                      ...bl.getCachedStatus(),
                      status: {
                        ...data,
                        isClimateOn: opt !== 'Off' ? true : false,
                      },
                    } as Status)
                  },
                })
              },
            })
          },
        },
      ),
      Div(
        [
          Img(updatingActions && updatingActions.lock ? updatingActions.lock.image : getTintedIcon(lockedIcon), {
            align: 'center',
          }),
          P(updatingActions && updatingActions.lock ? updatingActions.lock.text : lockedText, {
            align: 'left',
            width: '70%',
            ...(updatingActions && updatingActions.lock && { color: statusColor('orange') }),
          }),
        ],
        {
          onTap() {
            if (isUpdating) {
              return
            }
            const menuOptions = [
              { label: t('app.lock.lock'), value: 'Lock' },
              { label: t('app.lock.unlock'), value: 'Unlock' },
              { label: t('common.cancel'), value: 'Cancel' },
            ]
            quickOptions(menuOptions, {
              title: t('app.lock.title'),
              onOptionSelect: (opt) => {
                if (opt === 'Cancel') return
                doAsyncUpdate({
                  command: opt === 'Lock' ? 'lock' : 'unlock',
                  bl: bl,
                  actions: updatingActions,
                  actionKey: 'lock',
                  updatingText: opt === 'Lock' ? t('app.lock.locking') : t('app.lock.unlocking'),
                  successText: opt === 'Lock' ? t('app.lock.locked') : t('app.lock.unlocked'),
                  failureText: opt === 'Lock' ? t('app.lock.lockFailed') : t('app.lock.unlockFailed'),
                  successCallback: (data) => {
                    updateStatus({
                      ...bl.getCachedStatus(),
                      status: {
                        ...data,
                        locked: opt === 'Lock' ? true : false,
                      },
                    } as Status)
                  },
                })
              },
            })
          },
        },
      ),
      Div(
        [
          Img(
            updatingActions && updatingActions.chargeLimit
              ? updatingActions.chargeLimit.image
              : getTintedIcon('charge-limit'),
            {
              align: 'center',
            },
          ),
          P(updatingActions && updatingActions.chargeLimit ? updatingActions.chargeLimit.text : chargeLimitText, {
            align: 'left',
            width: '70%',
            ...(updatingActions && updatingActions.chargeLimit && { color: statusColor('orange') }),
          }),
        ],
        {
          onTap() {
            if (isUpdating) {
              return
            }
            const config = getConfig() // always re-read in case config has been mutated by config screens, and app page is not refreshed
            const chargeLimits = Object.values(config.chargeLimits).map((x) => x.name)
            const menuOptions = chargeLimits
              .map((name) => ({ label: name, value: name }))
              .concat([{ label: t('common.cancel'), value: 'Cancel' }])
            quickOptions(menuOptions, {
              title: t('app.chargeLimit.title'),
              onOptionSelect: (opt) => {
                if (opt === 'Cancel') return
                const payload = Object.values(config.chargeLimits).filter((x) => x.name === opt)[0]
                if (!payload) return
                doAsyncUpdate({
                  command: 'chargeLimit',
                  bl: bl,
                  payload: payload,
                  actions: updatingActions,
                  actionKey: 'chargeLimit',
                  updatingText: t('app.chargeLimit.setting'),
                  successText: t('app.chargeLimit.set', { name: payload.name }),
                  failureText: t('app.chargeLimit.failed'),
                  successCallback: (data) => {
                    updateStatus({
                      ...bl.getCachedStatus(),
                      status: {
                        ...data,
                      },
                    } as Status)
                  },
                })
              },
            })
          },
        },
      ),
      Div(
        [
          Img(updatingActions && updatingActions.status ? updatingActions.status.image : getTintedIcon('status'), {
            align: 'center',
          }),
          P(
            updatingActions && updatingActions.status
              ? updatingActions.status.text
              : `${lastSeen.toLocaleString(getLocale(), dateStringOptions)}`,
            {
              align: 'left',
              width: '70%',
              ...(updatingActions && updatingActions.status && { color: statusColor('orange') }),
            },
          ),
        ],
        {
          onTap() {
            if (!isUpdating) {
              doAsyncUpdate({
                command: 'status',
                bl: bl,
                actions: updatingActions,
                actionKey: 'status',
                updatingText: t('app.status.updating'),
                successText: t('app.status.updated'),
                failureText: t('app.status.failed'),
                successCallback: (data) => {
                  updateStatus({
                    ...data,
                  } as Status)
                },
              })
            }
          },
        },
      ),
      Div(
        [
          Img(getTintedIcon('twelve-volt'), { align: 'center' }),
          P(twelveSocText, {
            align: 'left',
            width: '70%',
            ...(healthIssues.length > 0 && { color: statusColor('orange') }),
          }),
        ],
        {
          onTap() {
            OK(t('health.title'), { message: getHealthSummary(getConfig(), bl.getCachedStatus()) })
          },
        },
      ),
    ])
  },
)

/**
 * Rows of the tools menu. Each row is built only when its group is open (see pageMenu).
 * @param bl - Bluelink API, used by the rows that read or command the car
 * @returns A builder per row, by identifier
 */
function getMenuItems(bl: Bluelink): Record<MenuItemId, () => DivChild> {
  return {
    // trip planner with Circuit électrique fast charging stops
    tripPlanner: () =>
      Div([Img(getTintedIcon('trip'), { align: 'center' }), P(t('app.tripPlanner'), { align: 'left', width: '70%' })], {
        onTap() {
          loadTripPlanner(bl)
        },
      }),
    // parking: position, walking directions, parking meter timer
    parking: () =>
      Div([Img(getTintedIcon('parking'), { align: 'center' }), P(t('app.parking'), { align: 'left', width: '70%' })], {
        onTap() {
          loadParkingMenu(bl)
        },
      }),
    // maintenance reminders (real odometer, Québec winter tires)
    maintenance: () =>
      Div(
        [
          Img(getTintedIcon('maintenance'), { align: 'center' }),
          P(t('maintenance.title'), { align: 'left', width: '70%' }),
        ],
        {
          onTap() {
            loadMaintenanceScreen(bl)
          },
        },
      ),
    departureAdvice: () =>
      Div(
        [
          Img(getTintedIcon('menu-departure'), { align: 'center' }),
          P(t('departureAdvice.title'), { align: 'left', width: '70%' }),
        ],
        {
          onTap: async () => {
            const unit = getVehicleDistanceUnit(getConfig())
            const prompt = new Alert()
            prompt.title = t('departureAdvice.title')
            prompt.message = t('departureAdvice.prompt', { unit })
            prompt.addTextField(t('departureAdvice.distance'))
            prompt.addAction(t('common.ok'))
            prompt.addCancelAction(t('common.cancel'))
            if ((await prompt.presentAlert()) === -1) return
            const entered = prompt.textFieldValue(0).trim().replace(',', '.')
            const distance = entered ? Number(entered) : undefined
            if (distance !== undefined && (!Number.isFinite(distance) || distance <= 0)) {
              await OK(t('departureAdvice.title'), { message: t('departureAdvice.invalidDistance') })
              return
            }
            try {
              let trace: DecisionTrace | undefined
              const message = await getDepartureAdvice(getConfig(), bl.getCachedStatus(), distance, (input, result) => {
                trace = createDecisionTrace(input, unit, result)
              })
              const choice = await quickOptions(trace ? [{ label: t('trace.save'), value: 'save' }] : [], {
                title: t('departureAdvice.title'),
                message,
                presentAsSheet: false,
              })
              if (!trace) await OK(t('departureAdvice.title'), { message })
              else if (choice === 'save') await saveDecisionTrace(trace)
            } catch (_error) {
              await OK(t('departureAdvice.title'), { message: t('departureAdvice.failed') })
            }
          },
        },
      ),
    v2lSimulation: () =>
      Div(
        [
          Img(getTintedIcon('menu-v2l'), { align: 'center' }),
          P(t('practical.v2lTitle'), { align: 'left', width: '70%' }),
        ],
        {
          onTap: async () => {
            await showV2lSimulation(bl)
          },
        },
      ),
    familyCard: () =>
      Div(
        [
          Img(getTintedIcon('menu-family'), { align: 'center' }),
          P(t('practical.familyTitle'), { align: 'left', width: '70%' }),
        ],
        {
          onTap: async () => {
            await shareFamilyCard(bl)
          },
        },
      ),
    tripSandbox: () =>
      Div(
        [
          Img(getTintedIcon('menu-sandbox'), { align: 'center' }),
          P(t('tripTools.sandbox'), { align: 'left', width: '70%' }),
        ],
        {
          onTap: async () => {
            await showTripSandbox()
          },
        },
      ),
    expenses: () =>
      Div(
        [
          Img(getTintedIcon('menu-expenses'), { align: 'center' }),
          P(t('tripTools.expenses'), { align: 'left', width: '70%' }),
        ],
        {
          onTap: async () => {
            await showExpenseSplit()
          },
        },
      ),
    breakdownKit: () =>
      Div(
        [
          Img(getTintedIcon('menu-breakdown'), { align: 'center' }),
          P(t('tripTools.breakdown'), { align: 'left', width: '70%' }),
        ],
        {
          onTap: async () => {
            await showBreakdownKit()
          },
        },
      ),
    rangeTwin: () =>
      Div(
        [
          Img(getTintedIcon('menu-twin'), { align: 'center' }),
          P(t('menu.item.rangeTwin'), { align: 'left', width: '70%' }),
        ],
        {
          onTap: async () => {
            await showPersonalRange(bl)
          },
        },
      ),
    communityReports: () =>
      Div(
        [
          Img(getTintedIcon('menu-community'), { align: 'center' }),
          P(t('menu.item.communityReports'), { align: 'left', width: '70%' }),
        ],
        {
          onTap: async () => {
            await showCommunityReports()
          },
        },
      ),
    homeSnapshot: () =>
      Div(
        [
          Img(getTintedIcon('menu-home'), { align: 'center' }),
          P(t('innovation.home'), { align: 'left', width: '70%' }),
        ],
        {
          onTap: async () => {
            await showHomeSnapshot(bl)
          },
        },
      ),
    forecastLearning: () =>
      Div(
        [
          Img(getTintedIcon('menu-forecast'), { align: 'center' }),
          P(t('menu.item.forecastLearning'), { align: 'left', width: '70%' }),
        ],
        {
          onTap: async () => {
            await showForecastLearning()
          },
        },
      ),
    winterLab: () =>
      Div(
        [Img(getTintedIcon('menu-winter'), { align: 'center' }), P(t('winter.title'), { align: 'left', width: '70%' })],
        {
          onTap: async () => {
            await showWinterLab()
          },
        },
      ),
    mutualAid: () =>
      Div([Img(getTintedIcon('menu-aid'), { align: 'center' }), P(t('aid.title'), { align: 'left', width: '70%' })], {
        onTap: async () => {
          await showV2lMutualAid()
        },
      }),
    breakdownLab: () =>
      Div(
        [
          Img(getTintedIcon('menu-lab'), { align: 'center' }),
          P(t('menu.item.breakdownLab'), { align: 'left', width: '70%' }),
        ],
        {
          onTap: async () => {
            await showBreakdownLab()
          },
        },
      ),
    resilience: () =>
      Div(
        [
          Img(getTintedIcon('menu-resilience'), { align: 'center' }),
          P(t('menu.item.resilience'), { align: 'left', width: '70%' }),
        ],
        {
          onTap: async () => {
            await showResiliencePlan()
          },
        },
      ),
    chargeAudit: () =>
      Div(
        [
          Img(getTintedIcon('menu-audit'), { align: 'center' }),
          P(t('menu.item.chargeAudit'), { align: 'left', width: '70%' }),
        ],
        {
          onTap: async () => {
            await showChargeAudit()
          },
        },
      ),
    dataRadar: () =>
      Div(
        [Img(getTintedIcon('menu-radar'), { align: 'center' }), P(t('radar.title'), { align: 'left', width: '70%' })],
        {
          onTap: async () => {
            await showDataRadar(bl)
          },
        },
      ),
    decisionTraces: () =>
      Div(
        [
          Img(getTintedIcon('menu-trace'), { align: 'center' }),
          P(t('menu.item.decisionTraces'), { align: 'left', width: '70%' }),
        ],
        {
          onTap: async () => {
            await showDecisionTraces()
          },
        },
      ),
    sharedCharger: () =>
      Div(
        [Img(getTintedIcon('menu-shared'), { align: 'center' }), P(t('shared.title'), { align: 'left', width: '70%' })],
        {
          onTap: async () => {
            await showSharedChargerPlan()
          },
        },
      ),
    // AI copilot: a question in natural language, answered with the car context
    copilot: () =>
      Div(
        [Img(getTintedIcon('copilot'), { align: 'center' }), P(t('copilot.title'), { align: 'left', width: '70%' })],
        {
          onTap: async () => {
            const question = await textInput(t('copilot.ask'), { placeholder: t('copilot.example') })
            if (!question || !question.trim()) return
            OK(t('copilot.title'), { message: await askCopilot(getConfig(), bl.getCachedStatus(), question.trim()) })
          },
        },
      ),
    // simplified mode: big buttons, spoken feedback
    simplifiedMode: () =>
      Div(
        [Img(getTintedIcon('simplified'), { align: 'center' }), P(t('a11y.title'), { align: 'left', width: '70%' })],
        {
          onTap() {
            loadSimplifiedScreen(getConfig(), bl)
          },
        },
      ),
    // business mileage log (taxes)
    mileage: () =>
      Div(
        [Img(getTintedIcon('mileage'), { align: 'center' }), P(t('mileage.title'), { align: 'left', width: '70%' })],
        {
          onTap() {
            loadMileageScreen()
          },
        },
      ),
    // long term battery health estimate (warranty file)
    batteryHealth: () =>
      Div(
        [Img(getTintedIcon('battery-health'), { align: 'center' }), P(t('soh.title'), { align: 'left', width: '70%' })],
        {
          onTap() {
            loadBatteryHealthScreen(bl)
          },
        },
      ),
    // home charger profitability: carbon credits, net cost, advice
    profit: () =>
      Div([Img(getTintedIcon('profit'), { align: 'center' }), P(t('profit.title'), { align: 'left', width: '70%' })], {
        onTap() {
          loadProfitScreen()
        },
      }),
    // charging log: sessions, winter effect and CSV export
    chargingLog: () =>
      Div(
        [
          Img(getTintedIcon('charging-log'), { align: 'center' }),
          P(t('app.chargingLog'), { align: 'left', width: '70%' }),
        ],
        {
          onTap() {
            loadChargingLogScreen()
          },
        },
      ),
  }
}

/** Title row of a tool group: tap to open or close it. The count and the chevron tell what is inside. */
function menuGroupHeader(group: MenuGroup, isOpen: boolean, openGroups: string[]) {
  return Div(
    [
      // same icon column and text width as the status rows above, so everything lines up
      Img(getTintedIcon(isOpen ? 'chevron-down' : 'chevron-right'), { align: 'center' }),
      P(t('menu.groupTitle', { title: t(group.titleKey), count: group.items.length }), {
        align: 'left',
        font: (n) => Font.semiboldSystemFont(n),
        width: '70%',
      }),
    ],
    {
      onTap() {
        setState({ openMenuGroups: toggleMenuGroup(openGroups, group.id) })
      },
    },
  )
}

// Tools menu: five groups, closed at launch so the main screen stays short
const pageMenu = connect(({ state: { openMenuGroups } }, bl: Bluelink) => {
  const items = getMenuItems(bl)
  return Div(
    MENU_GROUPS.flatMap((group) => {
      const isOpen = openMenuGroups.includes(group.id)
      return [menuGroupHeader(group, isOpen, openMenuGroups), ...(isOpen ? group.items.map((id) => items[id]()) : [])]
    }),
  )
})

const pageImage = connect(({ state: { appIcon, updatingActions } }, bl: Bluelink) => {
  return Div([Img(appIcon)], {
    height: 150,
    onTripleTap: async () => {
      const image = await bl.getCarImage(getConfig().carColor, true)
      setState({
        appIcon: image,
      })
    },
    onTap() {
      if (!isUpdating) {
        const menuOptions = [
          { label: t('app.location.google'), value: 'On Google Maps' },
          { label: t('app.location.apple'), value: 'On Apple Maps' },
          { label: t('common.cancel'), value: 'Cancel' },
        ]
        quickOptions(menuOptions, {
          title: t('app.location.title'),
          onOptionSelect: (opt) => {
            if (opt === 'Cancel') return
            doAsyncUpdate({
              command: 'location',
              bl: bl,
              actions: updatingActions,
              actionKey: 'status',
              updatingText: t('app.location.getting'),
              successText: t('app.location.got'),
              failureText: t('app.location.failed'),
              successCallback: (status: Status) => {
                updateStatus(status)
                if (status.status.location) {
                  const maps = new CallbackURL(opt === 'On Google Maps' ? 'comgooglemaps://' : 'http://maps.apple.com/')
                  maps.addParameter('q', `${status.status.location.latitude},${status.status.location.longitude}`)
                  maps.open()
                }
              },
            })
          },
        })
      }
    },
  })
})

/**
 * Storm mode (max defrost, heated steering wheel, seats and mirrors), after a confirmation.
 * @param bl - Bluelink instance
 * @param updatingActions - Current updating state of the screen
 */
function startStormMode(bl: Bluelink, updatingActions: updatingActions | undefined) {
  const config = getConfig()
  confirm(t('app.climate.confirmStorm', { minutes: getStormDuration(config) }), {
    confirmButtonTitle: t('app.climate.startStorm'),
    onConfirm: () => {
      doAsyncUpdate({
        command: 'climate',
        bl: bl,
        payload: getStormClimateRequest(config),
        actions: updatingActions,
        actionKey: 'climate',
        updatingText: t('app.climate.startingStorm'),
        successText: t('app.climate.startedStorm'),
        failureText: t('app.climate.startFailed'),
        successCallback: (data) => {
          updateStatus({
            ...bl.getCachedStatus(),
            status: {
              ...data,
              isClimateOn: true,
            },
          } as Status)
        },
      })
    },
  })
}

function updateStatus(status: Status) {
  // status based features (charging log and notifications, vehicle health) - no await: never blocks the screen
  onStatusUpdate(getConfig(), status)
  setState({
    name: status.car.nickName || `${status.car.modelName}`,
    odometer: status.status.odometer,
    soc: status.status.soc,
    isCharging: status.status.isCharging,
    isPluggedIn: status.status.isPluggedIn,
    remainingChargeTimeMins: status.status.remainingChargeTimeMins,
    range: status.status.range,
    locked: status.status.locked,
    isClimateOn: status.status.climate,
    chargingPower: status.status.chargingPower,
    lastUpdated: status.status.lastRemoteStatusCheck,
    chargeLimit: status.status.chargeLimit || undefined,
    twelveSoc: status.status.twelveSoc,
  })
}

interface doAsyncUpdateProps {
  command: string
  payload?: any
  bl: Bluelink
  actions: updatingActions | undefined
  actionKey: string
  updatingText: string
  successText: string
  failureText: string
  successCallback?: (data: any) => void
}
async function doAsyncUpdate(props: doAsyncUpdateProps) {
  isUpdating = true
  noteCommandSent(props.command) // lets the anomaly detector know a stop was intentional

  props.bl.processRequest(props.command, props.payload || undefined, async (isComplete, didSucceed, data) => {
    // deal with completion - set icon to checkmark to show success / fail
    if (isComplete) {
      // show success / fail
      setState({
        updatingActions: {
          [props.actionKey]: {
            image: didSucceed
              ? await getAngledTintedIconAsync('checkmark.arrow.trianglehead.counterclockwise', Color.green(), 0)
              : await getAngledTintedIconAsync(
                  'exclamationmark.arrow.trianglehead.2.clockwise.rotate.90',
                  Color.red(),
                  0,
                ),
            text: didSucceed ? props.successText : props.failureText,
          },
        },
      })
      isUpdating = false
      if (didSucceed && props.successCallback) {
        props.successCallback(data)
      }

      sleep(2000).then(() => {
        // reset result state after 2 seconds
        setState({
          updatingActions: {
            [props.actionKey]: undefined,
          },
        })
      })

      // log error on failure
      if (!didSucceed) {
        logger.log(`Failed to complete request ${JSON.stringify(data)}`)
      }
    } else {
      // continue to rotate icon indicating ongoing update
      if (updatingIconAngle >= 360) {
        updatingIconAngle = 0
      } else {
        updatingIconAngle += 30
      }
      setState({
        updatingActions: {
          [props.actionKey]: {
            image: await getAngledTintedIconAsync('arrow.trianglehead.clockwise', Color.orange(), updatingIconAngle),
            text: props.updatingText,
          },
        },
      })
    }
  })
}

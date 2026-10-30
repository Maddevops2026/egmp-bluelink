import { getTable, Div, P, Spacer, confirm, form } from 'lib/scriptable-utils'
import { getConfig, setConfig, getMaintenanceConfig, MaintenanceConfig } from 'config'
import { getVehicleDistanceUnit } from 'lib/format'
import type { Bluelink } from 'lib/bluelink-regions/base'
import { t, getLocale } from 'lib/i18n'
import { statusColor } from 'lib/theme'
import {
  getMaintenanceStatus,
  describeMaintenanceItem,
  markMaintenanceDone,
  MaintenanceStatus,
  getMaintenanceSummary,
} from 'lib/maintenance'

const DISTANCE_OPTIONS_KM = [5000, 8000, 10000, 12000, 15000, 20000, 24000, 30000, 40000]
const DISTANCE_OPTIONS_MI = [3000, 5000, 6000, 7500, 10000, 12000, 15000, 20000, 25000]
const MONTH_OPTIONS = [6, 12, 24]

const { present, connect, setState } = getTable<{
  items: MaintenanceStatus[]
  odometer: number
}>({
  name: 'Maintenance',
})

function currentOdometer(bl: Bluelink): number {
  const status = bl.getCachedStatus()
  return Math.max(status.status.odometer || 0, status.car?.odometer || 0)
}

/**
 * Maintenance screen: items with their next due distance, tap to mark as done.
 * @param bl - Bluelink instance (cached odometer)
 */
export async function loadMaintenanceScreen(bl: Bluelink) {
  const odometer = currentOdometer(bl)
  const status = bl.getCachedStatus()
  const vehicleId = status.car?.id || status.car?.vin
  return present({
    defaultState: { items: getMaintenanceStatus(getConfig(), odometer, vehicleId), odometer },
    render: () => [pageTitle(), intro(), itemRows(), winterTires(), Spacer({ rowHeight: 20 }), settingsRow()],
  })
}

const pageTitle = connect(() =>
  Div([P(t('maintenance.title'), { font: (n) => Font.boldSystemFont(n), fontSize: 30, align: 'left' })]),
)

const intro = connect(({ state: { odometer } }) => {
  const config = getConfig()
  const text = getMaintenanceConfig(config).enabled
    ? t('maintenance.odometer', {
        odometer: `${Math.round(odometer).toLocaleString(getLocale())} ${getVehicleDistanceUnit(config)}`,
      })
    : t('maintenance.disabledHint')
  return Div([P(text, { align: 'left', fontSize: 15 })], { height: 60 })
})

const itemRows = connect(({ state: { items, odometer } }) => {
  const config = getConfig()
  return items.map((item) =>
    Div(
      [
        P(describeMaintenanceItem(config, item), {
          align: 'left',
          fontSize: 15,
          ...(item.due && { color: statusColor('orange') }),
        }),
      ],
      {
        height: 50,
        onTap: () => {
          confirm(t('maintenance.confirmDone', { item: item.label }), {
            confirmButtonTitle: t('maintenance.markDone'),
            onConfirm: () => {
              markMaintenanceDone(item.key, odometer)
              setState({ items: getMaintenanceStatus(getConfig(), odometer, item.vehicleId) })
            },
          })
        },
      },
    ),
  )
})

const winterTires = connect(() => {
  if (!getMaintenanceConfig(getConfig()).winterTiresQuebec) return Spacer()
  return Div([P(t('maintenance.winterTiresRule'), { align: 'left', fontSize: 14 })], { height: 70 })
})

const settingsRow = connect(({ state: { odometer, items } }) =>
  Div([P(t('maintenance.settings'), { color: statusColor('blue'), align: 'left' })], {
    onTap: async () => {
      await loadMaintenanceConfigScreen()
      setState({ items: getMaintenanceStatus(getConfig(), odometer, items[0]?.vehicleId) })
    },
  }),
)

/**
 * Maintenance settings: on / off, winter tire reminders and intervals.
 */
export async function loadMaintenanceConfigScreen() {
  const config = getConfig()
  const distances = getVehicleDistanceUnit(config) === 'mi' ? DISTANCE_OPTIONS_MI : DISTANCE_OPTIONS_KM
  const distanceLabel = (value: string) =>
    `${Number(value).toLocaleString(getLocale())} ${getVehicleDistanceUnit(config)}`
  const monthLabel = (value: string) => t('maintenance.months', { months: value })
  return await form<MaintenanceConfig>({
    title: t('maintenance.settings'),
    subtitle: t('maintenance.settingsSubtitle'),
    onSubmit: (maintenanceConfig) => {
      const saved = getConfig()
      saved.maintenanceConfig = { ...getMaintenanceConfig(saved), ...maintenanceConfig }
      setConfig(saved)
    },
    onStateChange: (state, _previousState): Partial<MaintenanceConfig> => {
      return state
    },
    submitButtonText: t('common.save'),
    fields: {
      enabled: { type: 'checkbox', label: t('maintenance.enabled'), isRequired: false },
      winterTiresQuebec: { type: 'checkbox', label: t('maintenance.winterTiresEnabled'), isRequired: false },
      tireRotationDistance: {
        type: 'dropdown',
        label: t('maintenance.item.tireRotation'),
        options: distances,
        mapDisplayValue: distanceLabel,
        allowCustom: false,
        isRequired: true,
      },
      cabinFilterDistance: {
        type: 'dropdown',
        label: t('maintenance.item.cabinFilter'),
        options: distances,
        mapDisplayValue: distanceLabel,
        allowCustom: false,
        isRequired: true,
      },
      cabinFilterMonths: {
        type: 'dropdown',
        label: `${t('maintenance.item.cabinFilter')} (${t('maintenance.orEvery')})`,
        options: MONTH_OPTIONS,
        mapDisplayValue: monthLabel,
        allowCustom: false,
        isRequired: true,
      },
      brakeInspectionDistance: {
        type: 'dropdown',
        label: t('maintenance.item.brakeInspection'),
        options: distances,
        mapDisplayValue: distanceLabel,
        allowCustom: false,
        isRequired: true,
      },
      brakeInspectionMonths: {
        type: 'dropdown',
        label: `${t('maintenance.item.brakeInspection')} (${t('maintenance.orEvery')})`,
        options: MONTH_OPTIONS,
        mapDisplayValue: monthLabel,
        allowCustom: false,
        isRequired: true,
      },
    },
  })(getMaintenanceConfig(config))
}

export { getMaintenanceSummary }

import { Bluelink } from 'lib/bluelink-regions/base'
import { form, confirm, quickOptions, destructiveConfirm, OK } from './lib/scriptable-utils'
import {
  getLocale,
  t,
  tFor,
  tOptional,
  TranslationKey,
  SUPPORTED_LANGUAGES,
  LanguagePreference,
  setLanguagePreference,
} from './lib/i18n'
import { ThemePreference, THEME_OPTIONS, setThemePreference } from './lib/theme'
import { formatTemperature, formatSnowfall } from './lib/weather'
import { formatDistance } from './lib/format'
import { getPhonePosition } from './lib/location'
import {
  setCopilotKey,
  hasCopilotKey,
  getCopilotProviderSettings,
  setCopilotProviderSettings,
  COPILOT_PROVIDERS,
  getDefaultCopilotModel,
  type CopilotProvider,
} from './lib/copilotKey'
import { getVehicleDistanceUnit } from 'lib/format'

// Shown (masked) in the settings when a key is saved - the real key never goes back into the form
const COPILOT_KEY_PLACEHOLDER = 'saved-key'

const KEYCHAIN_BLUELINK_CONFIG_KEY = 'egmp-bluelink-config'

export const STANDARD_CLIMATE_OPTIONS = ['Warm', 'Cool', 'Storm', 'Off', 'Cancel']

// Translation keys of the standard climate options - the values above stay in English as they drive the logic
const STANDARD_CLIMATE_LABEL_KEYS: Record<string, TranslationKey> = {
  Warm: 'app.climate.warm',
  Cool: 'app.climate.cool',
  Storm: 'app.climate.storm',
  Off: 'app.climate.off',
  Cancel: 'common.cancel',
}

/**
 * Display label of a climate option. Standard options are translated, custom climate names are shown as typed.
 * @param name - Standard climate option or custom climate name
 * @returns The label to display
 */
export function getClimateOptionLabel(name: string): string {
  const key = STANDARD_CLIMATE_LABEL_KEYS[name]
  return key ? t(key) : name
}

/**
 * @returns The standard climate labels in every supported language - custom climate names must not collide with them
 */
function getAllStandardClimateLabels(): string[] {
  return Object.values(STANDARD_CLIMATE_LABEL_KEYS).flatMap((key) =>
    SUPPORTED_LANGUAGES.map((language) => tFor(language, key)),
  )
}

/**
 * Converts plain names (user defined, never translated) into quickOptions labeled values.
 * @param names - Names to display as typed
 * @returns Labeled values where label and value are the name
 */
function toLabeledValues(names: string[]): { label: string; value: string }[] {
  return names.map((name) => ({ label: name, value: name }))
}

export interface Auth {
  username: string
  password: string
  pin: string
  region: string
}

export const ClimateSeatSettingCool: Record<string, number> = {
  Off: 0,
  Low: 3,
  Medium: 4,
  High: 5,
}

export const ClimateSeatSettingWarm: Record<string, number> = {
  Off: 0,
  Low: 6,
  Medium: 7,
  High: 8,
}

export const ClimateSeatSetting: Record<string, number> = {
  Off: 0,
  'Cool - Low': 3,
  'Cool - Medium': 4,
  'Cool - High': 5,
  'Heat - Low': 6,
  'Heat - Medium': 7,
  'Heat - High': 8,
}

export interface CustomClimateConfig {
  name: string
  tempType: 'C' | 'F'
  temp: number
  frontDefrost: boolean
  rearDefrost: boolean
  steering: boolean
  durationMinutes: number
  seatClimate: string
  seatClimateSettings: 'DRIVER' | 'FRONT' | 'ALL'
}

export interface ChargeLimitConfig {
  name: string
  acPercent: number
  dcPercent: number
}

export interface Config {
  manufacturer: string
  auth: Auth
  tempType: 'C' | 'F'
  distanceUnit: 'km' | 'mi'
  climateTempWarm: number
  climateTempCold: number
  climateSeatLevel: string
  allowWidgetRemoteRefresh: boolean
  mfaPreference: 'sms' | 'email'
  carColor: string
  debugLogging: boolean
  multiCar: boolean
  promptForUpdate: boolean
  vin: string | undefined
  widgetConfig: WidgetConfig
  customClimates: CustomClimateConfig[]
  hideDefaultClimates: boolean
  /** Contact (phone or email) the arrival time is shared with (see the trip planner) */
  etaContact: string
  /** Open the app in the simplified mode (big buttons, spoken feedback) */
  simplifiedMode: boolean
  chargeLimits: ChargeLimitConfig[]
  language: LanguagePreference
  theme: ThemePreference
  siriConfirmUnlock: boolean
  winterConfig: WinterConfig
  preconditionConfig: PreconditionConfig
  tomorrowPlanConfig: TomorrowPlanConfig
  chargeAlertConfig: ChargeAlertConfig
  healthConfig: HealthConfig
  geofenceConfig: GeofenceConfig
  chargingLogConfig: ChargingLogConfig
  hqPeakConfig: HqPeakConfig
  smartChargeConfig: SmartChargeConfig
  maintenanceConfig: MaintenanceConfig
  carbonConfig: CarbonConfig
  anomalyConfig: AnomalyConfig
  batteryGuardConfig: BatteryGuardConfig
  /** AI copilot (see lib/copilot.ts) - the Claude API key is stored separately in the Keychain */
  copilotEnabled: boolean
  mileageConfig: MileageConfig
}

/** Winter features. Temperatures are always stored in Celsius and displayed in the user unit. */
export interface WinterConfig {
  /** The winter widget shows a cold warning at or below this outdoor temperature */
  coldThresholdC: number
  /** Evening notification when the car is not plugged in on a cold night */
  plugReminderEnabled: boolean
  /** Hour (0-23, local time) from which the reminder is checked */
  plugReminderHour: number
  /** Remind when tonight's forecast low is at or below this temperature */
  plugReminderThresholdC: number
  /** How long storm mode runs the climate, in minutes */
  stormDurationMinutes: number
  /** Evening notification when snow is forecast overnight */
  snowAlertEnabled: boolean
  /** Hour (0-23, local time) from which the snow alert is checked */
  snowAlertHour: number
  /** Overnight snowfall (centimetres) that triggers the alert - also makes departure preconditioning start earlier */
  snowAlertThresholdCm: number
}

/** Business mileage log (see lib/mileage.ts) */
export interface MileageConfig {
  /** Calendar titles whose events make a trip "business" */
  businessCalendars: string[]
}

/** V2L and camping battery guard (see lib/batteryGuard.ts) */
export interface BatteryGuardConfig {
  /** Start the V2L guard automatically when the car reports a battery discharge */
  v2lAutoDetect: boolean
  /** Minimum battery level kept to drive away (percent) */
  v2lMinSoc: number
  campingMinSoc: number
}

/** Anomaly detector (see lib/anomalies.ts) */
export interface AnomalyConfig {
  enabled: boolean
  drainAlert: boolean
  /** Battery drop while parked (percent) that triggers an alert */
  drainThreshold: number
  openAlert: boolean
  /** Quiet hours (local time) for the open door / window alert */
  quietStart: number
  quietEnd: number
  chargeStopAlert: boolean
}

/** Home charging carbon credits (see lib/carbonCredits.ts) */
export interface CarbonConfig {
  enabled: boolean
  /** Program name (see CREDIT_PROGRAMS) */
  program: string
  /** Credit paid per kWh measured by the charger ($) */
  creditRatePerKwh: number
  chargerBrand: string
  /** What the user knows about each program (rate, promotion, compatible with the charger) */
  programRates: Record<string, { rate?: number; promo?: string; compatible?: boolean }>
  /** Optional JSON source of program rates: [{ "program": "...", "rate": 0.15, "promo": "..." }] */
  ratesUrl: string
  /** Home charger return on investment: purchase, installation, subsidy (Écorecharge: $600) and date (YYYY-MM-DD) */
  purchaseCost: number
  installCost: number
  subsidy: number
  installDate: string
  /** Claim / conversion date of the program (month 1-12, day) and reminders some days before */
  claimReminders: boolean
  claimMonth: number
  claimDay: number
  claimReminderDays: number
}

export const MAINTENANCE_ITEMS = ['tireRotation', 'cabinFilter', 'brakeInspection'] as const
export type MaintenanceItemKey = (typeof MAINTENANCE_ITEMS)[number]

/** Maintenance reminders (see lib/maintenance.ts) - distances in the user unit */
export interface MaintenanceConfig {
  enabled: boolean
  /** Québec winter tire reminders (mandatory December 1 to March 15) */
  winterTiresQuebec: boolean
  tireRotationDistance: number
  cabinFilterDistance: number
  cabinFilterMonths: number
  brakeInspectionDistance: number
  brakeInspectionMonths: number
}

/** Best time to charge at home (see lib/smartCharge.ts) */
export interface SmartChargeConfig {
  /** Stop a home charge that starts too early and restart it at the best time */
  autoDelay: boolean
  /** Departure hour used when the calendar has no departure */
  departureHour: number
  /** Home charger power, to estimate the charging time */
  homeChargerKw: number
  /** Home position: the automatic delay only applies there */
  home?: { latitude: number; longitude: number }
}

/** Hydro-Québec peak events (see lib/hqPeak.ts) */
export interface HqPeakConfig {
  enabled: boolean
  /** Residential offer: CPC-D (winter credit option) or TPC-DPC (Flex D) */
  offer: 'CPC-D' | 'TPC-DPC'
  /** Pause home (AC) charging during a peak and resume it after */
  pauseCharging: boolean
  /** Notification when a new peak is announced */
  announce: boolean
}

/** Charging log (see lib/chargingLog.ts) */
export interface ChargingLogConfig {
  enabled: boolean
  /** Usable battery capacity, used to turn the percentage gained into kWh */
  batteryCapacityKwh: number
  /** Price per kWh for AC (home) charging */
  homeRate: number
  /** Price per kWh for DC fast charging */
  publicDcRate: number
  /** ISO currency code used to display costs */
  currency: string
  /** Gasoline price for the comparison: per litre (km), per gallon (mi) */
  gasPrice: number
  /** Gasoline car consumption for the comparison: L/100 km (km), mpg (mi) */
  gasConsumption: number
  /** Notification with last month's report at the start of each month */
  monthlyNotification: boolean
}

/** Walk away check (see lib/geofence.ts) - never unlocks */
export interface GeofenceConfig {
  /** 'alert': notification only (default), 'lock': send a lock command */
  action: 'alert' | 'lock'
  /** Beyond this distance from the car, an unlocked car is reported / locked */
  distanceMeters: number
  /** Parking meter: reminder this many minutes before it expires (see lib/parking.ts) */
  meterReminderMinutes: number
  /** Simplified sentinel (see lib/sentinel.ts): car driving / unlocked while the iPhone is away */
  sentinelEnabled: boolean
}

/** Vehicle health warnings (see lib/vehicleHealth.ts) */
export interface HealthConfig {
  /** One notification per new maintenance warning */
  alertsEnabled: boolean
  /** 12V battery percentage below which it counts as a warning */
  twelveVoltThreshold: number
}

/** Charging notifications scheduled from the estimated completion time (see lib/chargeAlerts.ts) */
export interface ChargeAlertConfig {
  /** "Almost done" and "charging complete" notifications */
  chargeDoneEnabled: boolean
  /** 'dc': fast chargers only (public charging), 'all': every charging session */
  scope: 'dc' | 'all'
  /** How long before the estimated end the "almost done" notification fires */
  idleReminderMinutes: number
  /** Notifications when the charge reaches milestones (estimated) */
  progressEnabled: boolean
  /** Milestones in percent (see PROGRESS_THRESHOLD_OPTIONS) */
  progressThresholds: number[]
}

/** Tomorrow plan: charge target for the next day with trips (see lib/tomorrowPlan.ts) */
export interface TomorrowPlanConfig {
  /** Evening notification (Siri and the app work even when it is off) */
  enabled: boolean
  /** 'notify': message only - 'suggest': the app also proposes to apply the target */
  mode: 'notify' | 'suggest'
  reservePercent: number
  /** The evening notification is sent from this hour */
  summaryHour: number
}

/** Departure preconditioning from the calendar (see lib/precondition.ts) */
export interface PreconditionConfig {
  enabled: boolean
  /** Calendar titles to read departures from - empty means all calendars */
  calendars: string[]
  onlyWithLocation: boolean
  onlyWhenPlugged: boolean
}

export interface WidgetConfig {
  standardPollPeriod: number
  remotePollPeriod: number
  chargingRemotePollPeriod: number
  nightStandardPollPeriod: number
  nightRemotePollPeriod: number
  nightChargingRemotePollPeriod: number
}

export interface FlattenedConfig {
  manufacturer: string
  username: string
  password: string
  pin: string
  region: string
  tempType: 'C' | 'F'
  distanceUnit: 'km' | 'mi'
  mfaPreference: 'sms' | 'email'
  climateTempWarm: number
  climateTempCold: number
  climateSeatLevel: string
  allowWidgetRemoteRefresh: boolean
  carColor: string
  debugLogging: boolean
  multiCar: boolean
  promptForUpdate: boolean
  vin: string | undefined
  widgetConfig: WidgetConfig
  customClimates: CustomClimateConfig[]
  hideDefaultClimates: boolean
  /** Contact (phone or email) the arrival time is shared with (see the trip planner) */
  etaContact: string
  /** Open the app in the simplified mode (big buttons, spoken feedback) */
  simplifiedMode: boolean
  chargeLimits: ChargeLimitConfig[]
  language: LanguagePreference
  theme: ThemePreference
  siriConfirmUnlock: boolean
  winterConfig: WinterConfig
  preconditionConfig: PreconditionConfig
  tomorrowPlanConfig: TomorrowPlanConfig
  chargeAlertConfig: ChargeAlertConfig
  healthConfig: HealthConfig
  geofenceConfig: GeofenceConfig
  hqPeakConfig: HqPeakConfig
  smartChargeConfig: SmartChargeConfig
  anomalyConfig: AnomalyConfig
  batteryGuardConfig: BatteryGuardConfig
  /** AI copilot (see lib/copilot.ts) - the Claude API key is stored separately in the Keychain */
  copilotEnabled: boolean
}

// const SUPPORTED_REGIONS = ['canada']
const SUPPORTED_REGIONS = ['canada', 'usa', 'europe', 'india', 'australia']
const SUPPORTED_MANUFACTURERS = ['Hyundai', 'Kia', 'Genesis']
const LANGUAGE_OPTIONS: LanguagePreference[] = ['auto', ...SUPPORTED_LANGUAGES]
const CAR_COLORS = ['White', 'Black', 'Grey', 'Matte-Grey', 'Metallic-Grey', 'Silver', 'Red', 'Orange', 'Blue', 'Green']
const DEFAULT_TEMPS = {
  C: {
    cold: 19,
    warm: 21.5,
  },
  F: {
    cold: 66,
    warm: 71,
  },
}

const DEFAULT_CONFIG = {
  vin: undefined,
  auth: {
    username: '',
    password: '',
    pin: '',
    region: '',
  },
  tempType: 'C',
  distanceUnit: 'km',
  mfaPreference: 'sms',
  climateTempCold: DEFAULT_TEMPS.C.cold,
  climateTempWarm: DEFAULT_TEMPS.C.warm,
  climateSeatLevel: 'Off',
  debugLogging: false,
  multiCar: false,
  promptForUpdate: true,
  allowWidgetRemoteRefresh: false,
  carColor: 'white',
  manufacturer: 'hyundai',
  hideDefaultClimates: false,
  etaContact: '',
  simplifiedMode: false,
  language: 'auto',
  theme: 'auto',
  siriConfirmUnlock: true,
  winterConfig: {
    coldThresholdC: -10,
    plugReminderEnabled: false,
    plugReminderHour: 21,
    plugReminderThresholdC: -15,
    stormDurationMinutes: 15,
    snowAlertEnabled: false,
    snowAlertHour: 20,
    snowAlertThresholdCm: 2,
  },
  copilotEnabled: false,
  mileageConfig: {
    businessCalendars: [],
  },
  batteryGuardConfig: {
    v2lAutoDetect: true,
    v2lMinSoc: 30,
    campingMinSoc: 25,
  },
  anomalyConfig: {
    enabled: false,
    drainAlert: true,
    drainThreshold: 3,
    openAlert: true,
    quietStart: 22,
    quietEnd: 6,
    chargeStopAlert: true,
  },
  carbonConfig: {
    enabled: false,
    program: 'Roulez Électrique',
    creditRatePerKwh: 0.13,
    chargerBrand: '',
    programRates: {},
    ratesUrl: '',
    purchaseCost: 0,
    installCost: 0,
    subsidy: 600,
    installDate: '',
    claimReminders: false,
    claimMonth: 9,
    claimDay: 1,
    claimReminderDays: 14,
  },
  maintenanceConfig: {
    enabled: false,
    winterTiresQuebec: false,
    tireRotationDistance: 12000,
    cabinFilterDistance: 24000,
    cabinFilterMonths: 12,
    brakeInspectionDistance: 24000,
    brakeInspectionMonths: 12,
  },
  smartChargeConfig: {
    autoDelay: false,
    departureHour: 7,
    homeChargerKw: 7.2,
  },
  hqPeakConfig: {
    enabled: false,
    offer: 'CPC-D',
    pauseCharging: true,
    announce: true,
  },
  chargingLogConfig: {
    enabled: false,
    batteryCapacityKwh: 77.4,
    homeRate: 0.1,
    publicDcRate: 0.45,
    currency: 'CAD',
    gasPrice: 1.65,
    gasConsumption: 8.5,
    monthlyNotification: false,
  },
  geofenceConfig: {
    action: 'alert',
    distanceMeters: 100,
    meterReminderMinutes: 10,
    sentinelEnabled: false,
  },
  healthConfig: {
    alertsEnabled: false,
    twelveVoltThreshold: 60,
  },
  chargeAlertConfig: {
    chargeDoneEnabled: false,
    scope: 'dc',
    idleReminderMinutes: 5,
    progressEnabled: false,
    progressThresholds: [50, 80],
  },
  preconditionConfig: {
    enabled: false,
    calendars: [],
    onlyWithLocation: true,
    onlyWhenPlugged: false,
  },
  tomorrowPlanConfig: {
    enabled: false,
    mode: 'notify',
    reservePercent: 15,
    summaryHour: 21,
  },
  customClimates: [],
  chargeLimits: [
    {
      name: 'Home',
      acPercent: 80,
      dcPercent: 80,
    },
    {
      name: 'Road Trip',
      acPercent: 100,
      dcPercent: 90,
    },
  ],
  widgetConfig: {
    standardPollPeriod: 1,
    remotePollPeriod: 4,
    chargingRemotePollPeriod: 2,
    nightStandardPollPeriod: 2,
    nightRemotePollPeriod: 6,
    nightChargingRemotePollPeriod: 4,
  },
} as Config

/**
 * Winter settings merged with their defaults (older configs may miss some or all of them).
 * @param config - The loaded config
 * @returns Complete winter settings
 */
export function getWinterConfig(config: Config): WinterConfig {
  return { ...DEFAULT_CONFIG.winterConfig, ...(config.winterConfig || {}) }
}

/**
 * Preconditioning settings merged with their defaults (older configs may miss some or all of them).
 * @param config - The loaded config
 * @returns Complete preconditioning settings
 */
export function getPreconditionConfig(config: Config): PreconditionConfig {
  return { ...DEFAULT_CONFIG.preconditionConfig, ...(config.preconditionConfig || {}) }
}

/**
 * Tomorrow plan settings merged with their defaults (older configs may miss some or all of them).
 * @param config - The loaded config
 * @returns Complete tomorrow plan settings
 */
export function getTomorrowPlanConfig(config: Config): TomorrowPlanConfig {
  return { ...DEFAULT_CONFIG.tomorrowPlanConfig, ...(config.tomorrowPlanConfig || {}) }
}

/**
 * Charging notification settings merged with their defaults (older configs may miss some or all of them).
 * @param config - The loaded config
 * @returns Complete charging notification settings
 */
export function getChargeAlertConfig(config: Config): ChargeAlertConfig {
  return { ...DEFAULT_CONFIG.chargeAlertConfig, ...(config.chargeAlertConfig || {}) }
}

/**
 * Vehicle health settings merged with their defaults (older configs may miss some or all of them).
 * @param config - The loaded config
 * @returns Complete vehicle health settings
 */
export function getHealthConfig(config: Config): HealthConfig {
  return { ...DEFAULT_CONFIG.healthConfig, ...(config.healthConfig || {}) }
}

/**
 * Charging log settings merged with their defaults (older configs may miss some or all of them).
 * @param config - The loaded config
 * @returns Complete charging log settings
 */
export function getChargingLogConfig(config: Config): ChargingLogConfig {
  // gasoline comparison defaults depend on the distance unit (L/100 km and $/L, or mpg and $/gal)
  const gasDefaults =
    getVehicleDistanceUnit(config) === 'mi'
      ? { gasPrice: 3.5, gasConsumption: 28 }
      : { gasPrice: 1.65, gasConsumption: 8.5 }
  return { ...DEFAULT_CONFIG.chargingLogConfig, ...gasDefaults, ...(config.chargingLogConfig || {}) }
}

/**
 * Hydro-Québec peak settings merged with their defaults (older configs may miss some or all of them).
 * @param config - The loaded config
 * @returns Complete Hydro-Québec peak settings
 */
export function getHqPeakConfig(config: Config): HqPeakConfig {
  return { ...DEFAULT_CONFIG.hqPeakConfig, ...(config.hqPeakConfig || {}) }
}

/**
 * Best time to charge settings merged with their defaults (older configs may miss some or all of them).
 * @param config - The loaded config
 * @returns Complete settings
 */
export function getSmartChargeConfig(config: Config): SmartChargeConfig {
  return { ...DEFAULT_CONFIG.smartChargeConfig, ...(config.smartChargeConfig || {}) }
}

/**
 * Business mileage settings merged with their defaults (older configs may miss some or all of them).
 * @param config - The loaded config
 * @returns Complete business mileage settings
 */
export function getMileageConfig(config: Config): MileageConfig {
  return { ...DEFAULT_CONFIG.mileageConfig, ...(config.mileageConfig || {}) }
}

/**
 * Battery guard settings merged with their defaults (older configs may miss some or all of them).
 * @param config - The loaded config
 * @returns Complete battery guard settings
 */
export function getBatteryGuardConfig(config: Config): BatteryGuardConfig {
  return { ...DEFAULT_CONFIG.batteryGuardConfig, ...(config.batteryGuardConfig || {}) }
}

/**
 * Anomaly detector settings merged with their defaults (older configs may miss some or all of them).
 * @param config - The loaded config
 * @returns Complete anomaly settings
 */
export function getAnomalyConfig(config: Config): AnomalyConfig {
  return { ...DEFAULT_CONFIG.anomalyConfig, ...(config.anomalyConfig || {}) }
}

/**
 * Carbon credit settings merged with their defaults (older configs may miss some or all of them).
 * @param config - The loaded config
 * @returns Complete carbon credit settings
 */
export function getCarbonConfig(config: Config): CarbonConfig {
  return { ...DEFAULT_CONFIG.carbonConfig, ...(config.carbonConfig || {}) }
}

/**
 * Maintenance settings merged with their defaults (distances in miles when the distance unit is miles).
 * @param config - The loaded config
 * @returns Complete maintenance settings
 */
export function getMaintenanceConfig(config: Config): MaintenanceConfig {
  const mileDefaults =
    config.distanceUnit === 'mi'
      ? { tireRotationDistance: 7500, cabinFilterDistance: 15000, brakeInspectionDistance: 15000 }
      : {}
  return { ...DEFAULT_CONFIG.maintenanceConfig, ...mileDefaults, ...(config.maintenanceConfig || {}) }
}

/**
 * @param config - The loaded config
 * @returns The interval of each maintenance item (distance in the user unit, months when it also has a time limit)
 */
export function getMaintenanceIntervals(
  config: Config,
): Record<MaintenanceItemKey, { distance: number; months?: number }> {
  const m = getMaintenanceConfig(config)
  return {
    tireRotation: { distance: m.tireRotationDistance },
    cabinFilter: { distance: m.cabinFilterDistance, months: m.cabinFilterMonths },
    brakeInspection: { distance: m.brakeInspectionDistance, months: m.brakeInspectionMonths },
  }
}

const DEPARTURE_HOUR_OPTIONS = [5, 6, 7, 8, 9, 10]
const TOMORROW_SUMMARY_HOUR_OPTIONS = [18, 19, 20, 21, 22, 23]
const TOMORROW_RESERVE_OPTIONS = [10, 15, 20, 25, 30]
const TOMORROW_MODE_OPTIONS: TomorrowPlanConfig['mode'][] = ['notify', 'suggest']
const HOME_CHARGER_OPTIONS = [3.6, 6.6, 7.2, 9.6, 11]

const TWELVE_VOLT_THRESHOLD_OPTIONS = [40, 50, 60, 70, 80]
const GEOFENCE_DISTANCE_OPTIONS = [50, 100, 200, 500]

/**
 * Walk away settings merged with their defaults (older configs may miss some or all of them).
 * @param config - The loaded config
 * @returns Complete walk away settings
 */
export function getGeofenceConfig(config: Config): GeofenceConfig {
  return { ...DEFAULT_CONFIG.geofenceConfig, ...(config.geofenceConfig || {}) }
}
const IDLE_REMINDER_OPTIONS = [2, 5, 10, 15]
// Charging milestones offered in the settings (percent)
export const PROGRESS_THRESHOLD_OPTIONS = [50, 60, 70, 80, 90]

// Threshold choices offered in the winter settings (Celsius) - a list avoids typing negative numbers on the
// decimal keypad, which has no minus key
const COLD_THRESHOLD_OPTIONS_C = [5, 0, -5, -10, -15, -20, -25, -30]
const PLUG_REMINDER_HOUR_OPTIONS = [17, 18, 19, 20, 21, 22, 23]
const STORM_DURATION_OPTIONS = [10, 15, 20, 25, 30]
const SNOW_THRESHOLD_OPTIONS_CM = [1, 2, 5, 10, 15]

/**
 * @param hour - Hour of the day (0-23)
 * @returns The hour formatted in the current language (ex: "21 h" or "9 PM")
 */
function formatHour(hour: number): string {
  const date = new Date()
  date.setHours(hour, 0, 0, 0)
  return date.toLocaleTimeString(getLocale(), { hour: 'numeric' })
}

/**
 * Applies the display preferences of the config (language and widget theme) to the current script run.
 * Must be called once the config is loaded, before anything is displayed.
 * @param config - The loaded config
 */
export function applyDisplayPreferences(config: Config) {
  setLanguagePreference(config.language)
  setThemePreference(config.theme)
}

function getCacheKey(write = false): string {
  const newCacheKey = `egmp-scriptable-config-${Script.name().replaceAll(' ', '')}`
  if (write || Keychain.contains(newCacheKey)) return newCacheKey
  return KEYCHAIN_BLUELINK_CONFIG_KEY
}

export function configExists(): boolean {
  return Keychain.contains(getCacheKey())
}

export function deleteConfig(all = false) {
  Keychain.remove(getCacheKey(true))
  if (all) Keychain.remove(getCacheKey())
}

export function setConfig(config: Config) {
  Keychain.set(getCacheKey(true), JSON.stringify(config))
}

export function getFlattenedConfig(): FlattenedConfig {
  const config = getConfig()
  config.auth.pin = config.auth.pin.toString() // convert previous pin if integer
  return {
    ...DEFAULT_CONFIG,
    ...config.auth,
    ...config,
  } as FlattenedConfig
}

export function getConfig(): Config {
  let config: Config | undefined
  if (configExists()) {
    config = JSON.parse(Keychain.get(getCacheKey()))
  }
  if (!config || !configValid) {
    config = DEFAULT_CONFIG
  }
  return {
    ...DEFAULT_CONFIG,
    ...config,
  }
}

function configResetRequired(oldConfig: Config, newConfig: Config): boolean {
  return (
    oldConfig.manufacturer !== newConfig.manufacturer ||
    oldConfig.vin !== newConfig.vin ||
    oldConfig.auth.region !== newConfig.auth.region ||
    oldConfig.auth.username !== newConfig.auth.username ||
    oldConfig.auth.password !== newConfig.auth.password
  )
}

function configValid(config: Config): boolean {
  return config && Object.hasOwn(config, 'auth')
}

export async function loadConfigScreen(bl: Bluelink | undefined = undefined) {
  return await form<FlattenedConfig>({
    title: t('config.title'),
    subtitle: t('config.subtitle'),
    onSubmit: ({
      username,
      password,
      region,
      pin,
      tempType,
      mfaPreference,
      distanceUnit,
      climateTempWarm,
      climateTempCold,
      climateSeatLevel,
      debugLogging,
      multiCar,
      promptForUpdate,
      allowWidgetRemoteRefresh,
      carColor,
      manufacturer,
      vin,
      hideDefaultClimates,
      etaContact,
      simplifiedMode,
      language,
      theme,
      siriConfirmUnlock,
    }) => {
      // read and combine with current saved config as other config screens may have changed settings (custom climates etc)
      const config = getConfig()
      const newConfig = {
        ...config,
        ...{
          auth: {
            username: username,
            password: password,
            region: region,
            pin: pin,
          },
          tempType: tempType,
          distanceUnit: distanceUnit,
          mfaPreference: mfaPreference,
          climateTempCold: climateTempCold,
          climateTempWarm: climateTempWarm,
          climateSeatLevel: climateSeatLevel,
          allowWidgetRemoteRefresh: allowWidgetRemoteRefresh,
          carColor: carColor ? carColor.toLocaleLowerCase() : 'white',
          debugLogging: debugLogging,
          multiCar: multiCar,
          promptForUpdate: promptForUpdate,
          manufacturer: manufacturer?.toLowerCase(),
          vin: vin ? vin.toUpperCase().trim() : undefined,
          hideDefaultClimates: hideDefaultClimates,
          etaContact: etaContact ? etaContact.trim() : '',
          simplifiedMode: simplifiedMode,
          language: language || 'auto',
          theme: theme || 'auto',
          siriConfirmUnlock: siriConfirmUnlock,
        },
      } as Config
      setConfig(newConfig)
      // the next screens shown during this run use the new preferences right away
      applyDisplayPreferences(newConfig)
      if (bl && configResetRequired(config, newConfig)) {
        bl.deleteCache()
      }
    },
    onStateChange: (state, previousState): Partial<FlattenedConfig> => {
      if (state.tempType !== previousState.tempType) {
        if (state.tempType === 'C') {
          state.climateTempCold = DEFAULT_TEMPS.C.cold
          state.climateTempWarm = DEFAULT_TEMPS.C.warm
        } else {
          state.climateTempCold = DEFAULT_TEMPS.F.cold
          state.climateTempWarm = DEFAULT_TEMPS.F.warm
        }
      }
      if (state.allowWidgetRemoteRefresh && !previousState.allowWidgetRemoteRefresh) {
        confirm(t('config.remoteRefreshWarning'), {
          confirmButtonTitle: t('config.iUnderstand'),
          includeCancel: false,
        })
      }
      return state
    },
    isFormValid: ({ username, password, region, pin, tempType, climateTempCold, climateTempWarm }) => {
      if (!username || !password) return false
      if (!region || !pin || !climateTempCold || !tempType || !climateTempWarm) return false
      if (tempType === 'C' && (climateTempCold < 17 || climateTempWarm > 27)) return false
      if (tempType === 'F' && (climateTempCold < 62 || climateTempWarm > 82)) return false
      if (climateTempCold.toString().includes('.') && climateTempCold % 1 !== 0.5) return false
      if (climateTempWarm.toString().includes('.') && climateTempWarm % 1 !== 0.5) return false
      return true
    },
    submitButtonText: t('common.save'),
    fields: {
      region: {
        type: 'dropdown',
        label: t('config.region'),
        options: SUPPORTED_REGIONS,
        allowCustom: false,
        isRequired: true,
      },
      manufacturer: {
        type: 'dropdown',
        label: t('config.manufacturer'),
        options: SUPPORTED_MANUFACTURERS,
        allowCustom: false,
        isRequired: true,
      },
      username: {
        type: 'textInput',
        label: t('config.username'),
        isRequired: true,
      },
      password: {
        type: 'textInput',
        label: t('config.password'),
        isRequired: true,
        secure: true,
      },
      pin: {
        type: 'textInput',
        label: t('config.pin'),
        isRequired: true,
        secure: true,
        flavor: 'number',
      },
      vin: {
        type: 'textInput',
        label: t('config.vin'),
        isRequired: false,
      },
      tempType: {
        type: 'dropdown',
        label: t('config.tempType'),
        options: ['C', 'F'],
        allowCustom: false,
        isRequired: true,
      },
      distanceUnit: {
        type: 'dropdown',
        label: t('config.distanceUnit'),
        options: ['km', 'mi'],
        allowCustom: false,
        isRequired: true,
      },
      language: {
        type: 'dropdown',
        label: t('config.language'),
        options: LANGUAGE_OPTIONS,
        mapDisplayValue: (value) =>
          value === 'auto' ? t('config.option.auto') : tOptional(`language.${value}`, value),
        allowCustom: false,
        isRequired: true,
      },
      theme: {
        type: 'dropdown',
        label: t('config.theme'),
        options: THEME_OPTIONS,
        mapDisplayValue: (value) => tOptional(`config.option.${value}`, value),
        allowCustom: false,
        isRequired: true,
      },
      mfaPreference: {
        type: 'dropdown',
        label: t('config.mfaPreference'),
        options: ['sms', 'email'],
        mapDisplayValue: (value) => tOptional(`config.option.${value}`, value),
        allowCustom: false,
        isRequired: true,
      },
      climateTempWarm: {
        type: 'numberValue',
        label: t('config.climateTempWarm'),
        isRequired: true,
      },
      climateTempCold: {
        type: 'numberValue',
        label: t('config.climateTempCold'),
        isRequired: true,
      },
      climateSeatLevel: {
        type: 'dropdown',
        label: t('config.seatClimateLevel'),
        isRequired: true,
        options: Object.keys(ClimateSeatSettingCool),
        mapDisplayValue: (value) => tOptional(`config.seat.${value}`, value),
      },
      carColor: {
        type: 'dropdown',
        label: t('config.carColor'),
        options: CAR_COLORS,
        mapDisplayValue: (value) => tOptional(`config.color.${value}`, value),
        allowCustom: false,
        isRequired: true,
      },
      allowWidgetRemoteRefresh: {
        type: 'checkbox',
        label: t('config.widgetRemoteRefresh'),
        isRequired: false,
      },
      debugLogging: {
        type: 'checkbox',
        label: t('config.debugLogging'),
        isRequired: false,
      },
      promptForUpdate: {
        type: 'checkbox',
        label: t('config.promptForUpdate'),
        isRequired: false,
      },
      widgetConfig: {
        type: 'clickable',
        label: t('config.widgetSettings'),
        customIcon: 'gear',
        faded: true,
        onClickFunction: loadWidgetConfigScreen,
      },
      winterConfig: {
        type: 'clickable',
        label: t('config.winterSettings'),
        customIcon: 'gear',
        faded: true,
        onClickFunction: loadWinterConfigScreen,
      },
      smartChargeConfig: {
        type: 'clickable',
        label: t('config.smartSettings'),
        customIcon: 'gear',
        faded: true,
        onClickFunction: loadSmartChargeConfigScreen,
      },
      hqPeakConfig: {
        type: 'clickable',
        label: t('config.hqPeakSettings'),
        customIcon: 'gear',
        faded: true,
        onClickFunction: loadHqPeakConfigScreen,
      },
      geofenceConfig: {
        type: 'clickable',
        label: t('config.geofenceSettings'),
        customIcon: 'gear',
        faded: true,
        onClickFunction: loadGeofenceConfigScreen,
      },
      copilotEnabled: {
        type: 'clickable',
        label: t('config.copilotSettings'),
        customIcon: 'gear',
        faded: true,
        onClickFunction: loadCopilotConfigScreen,
      },
      batteryGuardConfig: {
        type: 'clickable',
        label: t('config.guardSettings'),
        customIcon: 'gear',
        faded: true,
        onClickFunction: loadBatteryGuardConfigScreen,
      },
      anomalyConfig: {
        type: 'clickable',
        label: t('config.anomalySettings'),
        customIcon: 'gear',
        faded: true,
        onClickFunction: loadAnomalyConfigScreen,
      },
      healthConfig: {
        type: 'clickable',
        label: t('config.healthSettings'),
        customIcon: 'gear',
        faded: true,
        onClickFunction: loadHealthConfigScreen,
      },
      chargeAlertConfig: {
        type: 'clickable',
        label: t('config.chargeAlertSettings'),
        customIcon: 'gear',
        faded: true,
        onClickFunction: loadChargeAlertConfigScreen,
      },
      preconditionConfig: {
        type: 'clickable',
        label: t('config.preconditionSettings'),
        customIcon: 'gear',
        faded: true,
        onClickFunction: loadPreconditionConfigScreen,
      },
      tomorrowPlanConfig: {
        type: 'clickable',
        label: t('config.tomorrowSettings'),
        customIcon: 'gear',
        faded: true,
        onClickFunction: loadTomorrowPlanConfigScreen,
      },
      chargeLimits: {
        type: 'clickable',
        label: t('config.chargeLimitProfiles'),
        // charge_limit icon IOS 16 and above
        customIcon: parseFloat(Device.systemVersion()) >= 16 ? 'charge_limit' : 'charge_limit2',
        faded: true,
        onClickFunction: () => {
          const config = getConfig()
          const chargeLimitNames = Object.values(config.chargeLimits).map((x) => x.name)
          quickOptions([{ label: t('common.new'), value: 'New' }].concat(toLabeledValues(chargeLimitNames)), {
            title: t('config.createOrEdit'),
            onOptionSelect: (opt) => {
              loadChargeLimitConfig(
                opt !== 'New' ? Object.values(config.chargeLimits).filter((x) => x.name === opt)[0] : undefined,
              )
            },
          })
        },
      },
      customClimates: {
        type: 'clickable',
        label: t('config.customClimates'),
        customIcon: 'gear',
        faded: true,
        onClickFunction: () => {
          const config = getConfig()
          const customClimateNames = Object.values(config.customClimates).map((x) => x.name)
          quickOptions([{ label: t('common.new'), value: 'New' }].concat(toLabeledValues(customClimateNames)), {
            title: t('config.createOrEdit'),
            onOptionSelect: (opt) => {
              loadCustomClimateConfig(
                opt !== 'New' ? Object.values(config.customClimates).filter((x) => x.name === opt)[0] : undefined,
              )
            },
          })
        },
      },
      hideDefaultClimates: {
        type: 'checkbox',
        label: t('config.hideDefaultClimates'),
        isRequired: false,
      },
      etaContact: {
        type: 'textInput',
        label: t('config.etaContact'),
        isRequired: false,
      },
      simplifiedMode: {
        type: 'checkbox',
        label: t('config.simplifiedMode'),
        isRequired: false,
      },
      multiCar: {
        type: 'checkbox',
        label: t('config.multiCar'),
        isRequired: false,
      },
      siriConfirmUnlock: {
        type: 'checkbox',
        label: t('config.siriConfirmUnlock'),
        isRequired: false,
      },
    },
  })(getFlattenedConfig())
}

export async function loadWidgetConfigScreen() {
  return await form<WidgetConfig>({
    title: t('config.widget.title'),
    subtitle: t('config.widget.subtitle'),
    onSubmit: ({
      standardPollPeriod,
      remotePollPeriod,
      chargingRemotePollPeriod,
      nightStandardPollPeriod,
      nightRemotePollPeriod,
      nightChargingRemotePollPeriod,
    }) => {
      const config = getConfig()
      config.widgetConfig = {
        standardPollPeriod: standardPollPeriod || config.widgetConfig.standardPollPeriod,
        remotePollPeriod: remotePollPeriod || config.widgetConfig.remotePollPeriod,
        chargingRemotePollPeriod: chargingRemotePollPeriod || config.widgetConfig.chargingRemotePollPeriod,
        nightStandardPollPeriod: nightStandardPollPeriod || config.widgetConfig.nightStandardPollPeriod,
        nightRemotePollPeriod: nightRemotePollPeriod || config.widgetConfig.nightRemotePollPeriod,
        nightChargingRemotePollPeriod:
          nightChargingRemotePollPeriod || config.widgetConfig.nightChargingRemotePollPeriod,
      }
      setConfig(config)
    },
    onStateChange: (state, _previousState): Partial<WidgetConfig> => {
      return state
    },
    isFormValid: ({
      standardPollPeriod,
      remotePollPeriod,
      chargingRemotePollPeriod,
      nightStandardPollPeriod,
      nightRemotePollPeriod,
      nightChargingRemotePollPeriod,
    }) => {
      if (
        !standardPollPeriod ||
        !remotePollPeriod ||
        !chargingRemotePollPeriod ||
        !nightStandardPollPeriod ||
        !nightRemotePollPeriod ||
        !nightChargingRemotePollPeriod
      ) {
        return false
      }
      return true
    },
    submitButtonText: t('common.save'),
    fields: {
      standardPollPeriod: {
        type: 'numberValue',
        label: t('config.widget.standardPollPeriod'),
        isRequired: true,
      },
      remotePollPeriod: {
        type: 'numberValue',
        label: t('config.widget.remotePollPeriod'),
        isRequired: true,
      },
      chargingRemotePollPeriod: {
        type: 'numberValue',
        label: t('config.widget.chargingRemotePollPeriod'),
        isRequired: true,
      },
      nightStandardPollPeriod: {
        type: 'numberValue',
        label: t('config.widget.nightStandardPollPeriod'),
        isRequired: true,
      },
      nightRemotePollPeriod: {
        type: 'numberValue',
        label: t('config.widget.nightRemotePollPeriod'),
        isRequired: true,
      },
      nightChargingRemotePollPeriod: {
        type: 'numberValue',
        label: t('config.widget.nightChargingRemotePollPeriod'),
        isRequired: true,
      },
    },
  })(getFlattenedConfig().widgetConfig)
}

export async function loadWinterConfigScreen() {
  const unit = getConfig().tempType
  const distanceUnit = getConfig().distanceUnit
  return await form<WinterConfig>({
    title: t('config.winter.title'),
    subtitle: t('config.winter.subtitle'),
    onSubmit: (winterConfig) => {
      const config = getConfig()
      config.winterConfig = { ...getWinterConfig(config), ...winterConfig }
      setConfig(config)
    },
    onStateChange: (state, _previousState): Partial<WinterConfig> => {
      return state
    },
    submitButtonText: t('common.save'),
    fields: {
      coldThresholdC: {
        type: 'dropdown',
        label: t('config.winter.coldThreshold'),
        options: COLD_THRESHOLD_OPTIONS_C,
        mapDisplayValue: (value) => formatTemperature(Number(value), unit),
        allowCustom: false,
        isRequired: true,
      },
      plugReminderEnabled: {
        type: 'checkbox',
        label: t('config.winter.plugReminder'),
        isRequired: false,
      },
      plugReminderHour: {
        type: 'dropdown',
        label: t('config.winter.plugReminderHour'),
        options: PLUG_REMINDER_HOUR_OPTIONS,
        mapDisplayValue: (value) => formatHour(Number(value)),
        allowCustom: false,
        isRequired: true,
      },
      plugReminderThresholdC: {
        type: 'dropdown',
        label: t('config.winter.plugReminderThreshold'),
        options: COLD_THRESHOLD_OPTIONS_C,
        mapDisplayValue: (value) => formatTemperature(Number(value), unit),
        allowCustom: false,
        isRequired: true,
      },
      stormDurationMinutes: {
        type: 'dropdown',
        label: t('config.winter.stormDuration'),
        options: STORM_DURATION_OPTIONS,
        mapDisplayValue: (value) => t('config.minutes', { minutes: value }),
        allowCustom: false,
        isRequired: true,
      },
      snowAlertEnabled: {
        type: 'checkbox',
        label: t('config.winter.snowAlert'),
        isRequired: false,
      },
      snowAlertHour: {
        type: 'dropdown',
        label: t('config.winter.snowAlertHour'),
        options: PLUG_REMINDER_HOUR_OPTIONS,
        mapDisplayValue: (value) => formatHour(Number(value)),
        allowCustom: false,
        isRequired: true,
      },
      snowAlertThresholdCm: {
        type: 'dropdown',
        label: t('config.winter.snowAlertThreshold'),
        options: SNOW_THRESHOLD_OPTIONS_CM,
        mapDisplayValue: (value) => formatSnowfall(Number(value), distanceUnit),
        allowCustom: false,
        isRequired: true,
      },
    },
  })(getWinterConfig(getConfig()))
}

export async function loadSmartChargeConfigScreen() {
  const smartConfig = getSmartChargeConfig(getConfig())
  return await form<SmartChargeConfig & { setHome: null }>({
    title: t('config.smart.title'),
    subtitle: `${t('config.smart.subtitle')}${smartConfig.home ? '' : `\n${t('config.smart.homeNotSet')}`}`,
    onSubmit: ({ autoDelay, departureHour, homeChargerKw }) => {
      const config = getConfig()
      // the home position is saved by its own button, keep it
      const previous = getSmartChargeConfig(config)
      config.smartChargeConfig = {
        ...previous,
        autoDelay: autoDelay ?? previous.autoDelay,
        departureHour: departureHour ?? previous.departureHour,
        homeChargerKw: homeChargerKw ?? previous.homeChargerKw,
      }
      setConfig(config)
    },
    onStateChange: (state, previousState): Partial<SmartChargeConfig> => {
      if (state.autoDelay && !previousState.autoDelay) {
        confirm(t('config.smart.delayWarning'), { confirmButtonTitle: t('config.iUnderstand'), includeCancel: false })
      }
      return state
    },
    submitButtonText: t('common.save'),
    fields: {
      autoDelay: {
        type: 'checkbox',
        label: t('config.smart.autoDelay'),
        isRequired: false,
      },
      departureHour: {
        type: 'dropdown',
        label: t('config.smart.departureHour'),
        options: DEPARTURE_HOUR_OPTIONS,
        mapDisplayValue: (value) => formatHour(Number(value)),
        allowCustom: false,
        isRequired: true,
      },
      homeChargerKw: {
        type: 'dropdown',
        label: t('config.smart.homeChargerKw'),
        options: HOME_CHARGER_OPTIONS,
        mapDisplayValue: (value) => `${value} kW`,
        allowCustom: false,
        isRequired: true,
      },
      setHome: {
        type: 'clickable',
        label: t('config.smart.setHome'),
        customIcon: 'gear',
        faded: true,
        onClickFunction: async () => {
          const position = await getPhonePosition()
          if (!position) {
            OK(t('geofence.noPhoneLocation'))
            return
          }
          const config = getConfig()
          config.smartChargeConfig = { ...getSmartChargeConfig(config), home: position }
          setConfig(config)
          OK(t('config.smart.homeSet'))
        },
      },
    },
  })(smartConfig)
}

export async function loadHqPeakConfigScreen() {
  return await form<HqPeakConfig>({
    title: t('config.hqPeak.title'),
    subtitle: t('config.hqPeak.subtitle'),
    onSubmit: (hqPeakConfig) => {
      const config = getConfig()
      config.hqPeakConfig = { ...getHqPeakConfig(config), ...hqPeakConfig }
      setConfig(config)
    },
    onStateChange: (state, _previousState): Partial<HqPeakConfig> => {
      return state
    },
    submitButtonText: t('common.save'),
    fields: {
      enabled: {
        type: 'checkbox',
        label: t('config.hqPeak.enabled'),
        isRequired: false,
      },
      offer: {
        type: 'dropdown',
        label: t('config.hqPeak.offer'),
        options: ['CPC-D', 'TPC-DPC'],
        mapDisplayValue: (value) => tOptional(`config.hqPeak.offer.${value}`, value),
        allowCustom: false,
        isRequired: true,
      },
      pauseCharging: {
        type: 'checkbox',
        label: t('config.hqPeak.pauseCharging'),
        isRequired: false,
      },
      announce: {
        type: 'checkbox',
        label: t('config.hqPeak.announce'),
        isRequired: false,
      },
    },
  })(getHqPeakConfig(getConfig()))
}

export async function loadGeofenceConfigScreen() {
  const distanceUnit = getConfig().distanceUnit
  return await form<GeofenceConfig>({
    title: t('config.geofence.title'),
    subtitle: t('config.geofence.subtitle'),
    onSubmit: (geofenceConfig) => {
      const config = getConfig()
      config.geofenceConfig = { ...getGeofenceConfig(config), ...geofenceConfig }
      setConfig(config)
    },
    onStateChange: (state, previousState): Partial<GeofenceConfig> => {
      if (state.action === 'lock' && previousState.action !== 'lock') {
        // same warning as the documented walk away lock automation
        confirm(t('config.geofence.lockWarning'), {
          confirmButtonTitle: t('config.iUnderstand'),
          includeCancel: false,
        })
      }
      return state
    },
    submitButtonText: t('common.save'),
    fields: {
      action: {
        type: 'dropdown',
        label: t('config.geofence.action'),
        options: ['alert', 'lock'],
        mapDisplayValue: (value) => tOptional(`config.geofence.action.${value}`, value),
        allowCustom: false,
        isRequired: true,
      },
      distanceMeters: {
        type: 'dropdown',
        label: t('config.geofence.distance'),
        options: GEOFENCE_DISTANCE_OPTIONS,
        mapDisplayValue: (value) => formatDistance(Number(value), distanceUnit),
        allowCustom: false,
        isRequired: true,
      },
      sentinelEnabled: {
        type: 'checkbox',
        label: t('config.geofence.sentinel'),
        isRequired: false,
      },
      meterReminderMinutes: {
        type: 'dropdown',
        label: t('config.geofence.meterReminder'),
        options: [5, 10, 15, 20, 30],
        mapDisplayValue: (value) => t('config.chargeAlert.minutesBefore', { minutes: value }),
        allowCustom: false,
        isRequired: true,
      },
    },
  })(getGeofenceConfig(getConfig()))
}

export async function loadCopilotConfigScreen() {
  const saved = getCopilotProviderSettings()
  return await form<{ enabled: boolean; provider: CopilotProvider; model: string; endpoint: string; apiKey: string }>({
    title: t('config.copilotSettings'),
    subtitle: t('config.copilot.subtitle'),
    onSubmit: ({ enabled, provider, model, endpoint, apiKey }) => {
      const selectedProvider = provider || saved.provider
      const selectedModel = model || saved.model
      const selectedEndpoint = endpoint || ''
      // the key is stored alone in the Keychain, the field shows it masked; an empty field keeps the saved key
      setCopilotProviderSettings({
        provider: selectedProvider,
        model: selectedModel,
        ...(selectedEndpoint.trim() ? { endpoint: selectedEndpoint } : {}),
      })
      if (apiKey && apiKey !== COPILOT_KEY_PLACEHOLDER) setCopilotKey(apiKey, selectedProvider)
      const config = getConfig()
      config.copilotEnabled = Boolean(enabled)
      setConfig(config)
    },
    onStateChange: (state, previousState) => {
      if (state.provider && state.provider !== previousState.provider) {
        state.model = getDefaultCopilotModel(state.provider)
        state.endpoint = ''
        state.apiKey = hasCopilotKey(state.provider) ? COPILOT_KEY_PLACEHOLDER : ''
      }
      return state
    },
    submitButtonText: t('common.save'),
    fields: {
      enabled: { type: 'checkbox', label: t('config.copilot.enabled'), isRequired: false },
      provider: {
        type: 'dropdown',
        label: t('config.copilot.provider'),
        options: COPILOT_PROVIDERS,
        mapDisplayValue: (value) => t(`config.copilot.provider.${value}` as TranslationKey),
        allowCustom: false,
        isRequired: true,
      },
      model: { type: 'textInput', label: t('config.copilot.model'), isRequired: true },
      endpoint: { type: 'textInput', label: t('config.copilot.endpoint'), isRequired: false },
      apiKey: { type: 'textInput', label: t('config.copilot.apiKey'), isRequired: false, secure: true },
    },
  })({
    enabled: getConfig().copilotEnabled,
    provider: saved.provider,
    model: saved.model,
    endpoint: saved.endpoint || '',
    apiKey: hasCopilotKey(saved.provider) ? COPILOT_KEY_PLACEHOLDER : '',
  })
}

export async function loadBatteryGuardConfigScreen() {
  const levels = [15, 20, 25, 30, 40, 50]
  return await form<BatteryGuardConfig>({
    title: t('config.guardSettings'),
    subtitle: t('config.guard.subtitle'),
    onSubmit: (guardConfig) => {
      const config = getConfig()
      config.batteryGuardConfig = { ...getBatteryGuardConfig(config), ...guardConfig }
      setConfig(config)
    },
    onStateChange: (state, _previousState): Partial<BatteryGuardConfig> => {
      return state
    },
    submitButtonText: t('common.save'),
    fields: {
      v2lAutoDetect: { type: 'checkbox', label: t('config.guard.v2lAutoDetect'), isRequired: false },
      v2lMinSoc: {
        type: 'dropdown',
        label: t('config.guard.v2lMinSoc'),
        options: levels,
        mapDisplayValue: (value) => `${value} %`,
        allowCustom: false,
        isRequired: true,
      },
      campingMinSoc: {
        type: 'dropdown',
        label: t('config.guard.campingMinSoc'),
        options: levels,
        mapDisplayValue: (value) => `${value} %`,
        allowCustom: false,
        isRequired: true,
      },
    },
  })(getBatteryGuardConfig(getConfig()))
}

export async function loadAnomalyConfigScreen() {
  return await form<AnomalyConfig>({
    title: t('config.anomaly.title'),
    subtitle: t('config.anomaly.subtitle'),
    onSubmit: (anomalyConfig) => {
      const config = getConfig()
      config.anomalyConfig = { ...getAnomalyConfig(config), ...anomalyConfig }
      setConfig(config)
    },
    onStateChange: (state, _previousState): Partial<AnomalyConfig> => {
      return state
    },
    submitButtonText: t('common.save'),
    fields: {
      enabled: { type: 'checkbox', label: t('config.anomaly.enabled'), isRequired: false },
      drainAlert: { type: 'checkbox', label: t('config.anomaly.drainAlert'), isRequired: false },
      drainThreshold: {
        type: 'dropdown',
        label: t('config.anomaly.drainThreshold'),
        options: [2, 3, 5, 8, 10],
        mapDisplayValue: (value) => `${value} %`,
        allowCustom: false,
        isRequired: true,
      },
      openAlert: { type: 'checkbox', label: t('config.anomaly.openAlert'), isRequired: false },
      quietStart: {
        type: 'dropdown',
        label: t('config.anomaly.quietStart'),
        options: [20, 21, 22, 23, 0],
        mapDisplayValue: (value) => formatHour(Number(value)),
        allowCustom: false,
        isRequired: true,
      },
      quietEnd: {
        type: 'dropdown',
        label: t('config.anomaly.quietEnd'),
        options: [5, 6, 7, 8],
        mapDisplayValue: (value) => formatHour(Number(value)),
        allowCustom: false,
        isRequired: true,
      },
      chargeStopAlert: { type: 'checkbox', label: t('config.anomaly.chargeStopAlert'), isRequired: false },
    },
  })(getAnomalyConfig(getConfig()))
}

export async function loadHealthConfigScreen() {
  return await form<HealthConfig>({
    title: t('config.health.title'),
    subtitle: t('config.health.subtitle'),
    onSubmit: (healthConfig) => {
      const config = getConfig()
      config.healthConfig = { ...getHealthConfig(config), ...healthConfig }
      setConfig(config)
    },
    onStateChange: (state, _previousState): Partial<HealthConfig> => {
      return state
    },
    submitButtonText: t('common.save'),
    fields: {
      alertsEnabled: {
        type: 'checkbox',
        label: t('config.health.alertsEnabled'),
        isRequired: false,
      },
      twelveVoltThreshold: {
        type: 'dropdown',
        label: t('config.health.twelveVoltThreshold'),
        options: TWELVE_VOLT_THRESHOLD_OPTIONS,
        mapDisplayValue: (value) => `${value} %`,
        allowCustom: false,
        isRequired: true,
      },
    },
  })(getHealthConfig(getConfig()))
}

export async function loadChargeAlertConfigScreen() {
  return await form<ChargeAlertConfig>({
    title: t('config.chargeAlert.title'),
    subtitle: t('config.chargeAlert.subtitle'),
    onSubmit: (chargeAlertConfig) => {
      const config = getConfig()
      config.chargeAlertConfig = { ...getChargeAlertConfig(config), ...chargeAlertConfig }
      setConfig(config)
    },
    onStateChange: (state, _previousState): Partial<ChargeAlertConfig> => {
      return state
    },
    submitButtonText: t('common.save'),
    fields: {
      chargeDoneEnabled: {
        type: 'checkbox',
        label: t('config.chargeAlert.doneEnabled'),
        isRequired: false,
      },
      scope: {
        type: 'dropdown',
        label: t('config.chargeAlert.scope'),
        options: ['dc', 'all'],
        mapDisplayValue: (value) => tOptional(`config.chargeAlert.scope.${value}`, value),
        allowCustom: false,
        isRequired: true,
      },
      idleReminderMinutes: {
        type: 'dropdown',
        label: t('config.chargeAlert.idleReminder'),
        options: IDLE_REMINDER_OPTIONS,
        mapDisplayValue: (value) => t('config.chargeAlert.minutesBefore', { minutes: value }),
        allowCustom: false,
        isRequired: true,
      },
      progressEnabled: {
        type: 'checkbox',
        label: t('config.chargeAlert.progressEnabled'),
        isRequired: false,
      },
      progressThresholds: {
        type: 'selectMulti',
        label: t('config.chargeAlert.progressThresholds'),
        options: PROGRESS_THRESHOLD_OPTIONS,
        mapDisplayValue: (value) => `${value} %`,
        isRequired: false,
      },
    },
  })(getChargeAlertConfig(getConfig()))
}

export async function loadPreconditionConfigScreen() {
  // calendar titles are read before building the form (the form options are static)
  let calendarTitles: string[]
  try {
    calendarTitles = (await Calendar.forEvents()).map((calendar) => calendar.title)
  } catch (_error) {
    calendarTitles = [] // calendar access not granted
  }
  return await form<PreconditionConfig>({
    title: t('config.precondition.title'),
    subtitle: t('config.precondition.subtitle'),
    onSubmit: (preconditionConfig) => {
      const config = getConfig()
      config.preconditionConfig = { ...getPreconditionConfig(config), ...preconditionConfig }
      setConfig(config)
    },
    onStateChange: (state, _previousState): Partial<PreconditionConfig> => {
      return state
    },
    submitButtonText: t('common.save'),
    fields: {
      enabled: {
        type: 'checkbox',
        label: t('config.precondition.enabled'),
        isRequired: false,
      },
      calendars: {
        type: 'selectMulti',
        label: t('config.precondition.calendars'),
        options: calendarTitles,
        isRequired: false,
      },
      onlyWithLocation: {
        type: 'checkbox',
        label: t('config.precondition.onlyWithLocation'),
        isRequired: false,
      },
      onlyWhenPlugged: {
        type: 'checkbox',
        label: t('config.precondition.onlyWhenPlugged'),
        isRequired: false,
      },
    },
  })(getPreconditionConfig(getConfig()))
}

export async function loadTomorrowPlanConfigScreen() {
  return await form<TomorrowPlanConfig>({
    title: t('config.tomorrow.title'),
    subtitle: t('config.tomorrow.subtitle'),
    onSubmit: (tomorrowPlanConfig) => {
      const config = getConfig()
      config.tomorrowPlanConfig = { ...getTomorrowPlanConfig(config), ...tomorrowPlanConfig }
      setConfig(config)
    },
    onStateChange: (state, _previousState): Partial<TomorrowPlanConfig> => {
      return state
    },
    submitButtonText: t('common.save'),
    fields: {
      enabled: {
        type: 'checkbox',
        label: t('config.tomorrow.enabled'),
        isRequired: false,
      },
      mode: {
        type: 'dropdown',
        label: t('config.tomorrow.mode'),
        options: TOMORROW_MODE_OPTIONS,
        mapDisplayValue: (value) => tOptional(`config.tomorrow.mode.${value}`, value),
        allowCustom: false,
        isRequired: true,
      },
      reservePercent: {
        type: 'dropdown',
        label: t('config.tomorrow.reserve'),
        options: TOMORROW_RESERVE_OPTIONS,
        mapDisplayValue: (value) => `${value} %`,
        allowCustom: false,
        isRequired: true,
      },
      summaryHour: {
        type: 'dropdown',
        label: t('config.tomorrow.summaryHour'),
        options: TOMORROW_SUMMARY_HOUR_OPTIONS,
        mapDisplayValue: (value) => formatHour(Number(value)),
        allowCustom: false,
        isRequired: true,
      },
    },
  })(getTomorrowPlanConfig(getConfig()))
}

export async function loadCustomClimateConfig(climateConfig: CustomClimateConfig | undefined) {
  const previousName = climateConfig ? climateConfig.name : undefined
  const defaultClimateConfig = {
    name: '',
    tempType: 'C',
    temp: DEFAULT_TEMPS.C.warm,
    frontDefrost: true,
    rearDefrost: true,
    steering: true,
    durationMinutes: 15,
    seatClimate: 'Off',
    seatClimateSettings: 'ALL',
  } as CustomClimateConfig
  if (!climateConfig) climateConfig = defaultClimateConfig
  else climateConfig = { ...defaultClimateConfig, ...climateConfig } // merge with default config

  return await form<CustomClimateConfig & { delete: boolean }>({
    title: t('config.climate.title'),
    subtitle: previousName ? t('config.editing', { name: previousName }) : t('config.createNew'),
    onSubmit: ({
      name,
      tempType,
      temp,
      frontDefrost,
      rearDefrost,
      steering,
      durationMinutes,
      seatClimate,
      seatClimateSettings,
    }) => {
      const config = getConfig()
      const newConfig = {
        name: name,
        tempType: tempType,
        temp: temp,
        frontDefrost: frontDefrost,
        rearDefrost: rearDefrost,
        steering: steering,
        durationMinutes: durationMinutes,
        seatClimate: seatClimate || 'Off',
        seatClimateSettings: seatClimateSettings || 'ALL',
      } as CustomClimateConfig
      if (previousName) {
        const index = config.customClimates.findIndex((x) => x.name === previousName)
        config.customClimates[index] = newConfig
      } else {
        config.customClimates.push(newConfig)
      }
      setConfig(config)
    },
    onStateChange: (state, previousState): Partial<CustomClimateConfig> => {
      if (state.tempType !== previousState.tempType) {
        if (state.tempType === 'C') {
          state.temp = DEFAULT_TEMPS.C.warm
        } else {
          state.temp = DEFAULT_TEMPS.F.warm
        }
      }
      return state
    },
    isFormValid: ({ name, tempType, temp, durationMinutes }) => {
      if (!name || !tempType || !temp || !durationMinutes) return false
      if (tempType === 'C' && (temp < 17 || temp > 27)) return false
      if (tempType === 'F' && (temp < 62 || temp > 82)) return false
      if (temp.toString().includes('.') && temp % 1 !== 0.5) return false
      if (temp.toString().includes('.') && temp % 1 !== 0.5) return false

      // check for name collision on our default options (including their translated labels)
      if (STANDARD_CLIMATE_OPTIONS.includes(name)) return false
      if (getAllStandardClimateLabels().includes(name)) return false

      // check for name collision on other custom options
      const config = getConfig()
      const customClimateNames = Object.values(config.customClimates).map((x) => x.name)
      if (previousName) customClimateNames.splice(customClimateNames.indexOf(previousName), 1)
      if (customClimateNames.includes(name)) return false
      return true
    },
    submitButtonText: t('common.save'),
    fields: {
      name: {
        type: 'textInput',
        label: t('config.name'),
        isRequired: true,
      },
      tempType: {
        type: 'dropdown',
        label: t('config.tempType'),
        options: ['C', 'F'],
        allowCustom: false,
        isRequired: true,
      },
      temp: {
        type: 'numberValue',
        label: t('config.climate.temp'),
        isRequired: true,
      },
      frontDefrost: {
        type: 'checkbox',
        label: t('config.climate.frontDefrost'),
        isRequired: false,
      },
      rearDefrost: {
        type: 'checkbox',
        label: t('config.climate.rearDefrost'),
        isRequired: false,
      },
      steering: {
        type: 'checkbox',
        label: t('config.climate.steering'),
        isRequired: false,
      },
      durationMinutes: {
        type: 'numberValue',
        label: t('config.climate.duration'),
        isRequired: true,
      },
      seatClimate: {
        type: 'dropdown',
        label: t('config.seatClimateLevel'),
        isRequired: true,
        options: Object.keys(ClimateSeatSetting),
        mapDisplayValue: (value) => tOptional(`config.seat.${value}`, value),
      },
      seatClimateSettings: {
        type: 'dropdown',
        label: t('config.climate.seatSelection'),
        isRequired: true,
        options: ['DRIVER', 'FRONT', 'ALL'],
        mapDisplayValue: (value) => tOptional(`config.seats.${value}`, value),
      },
      delete: {
        type: 'clickable',
        label: t('config.climate.delete'),
        customIcon: 'delete',
        faded: true,
        dismissOnTap: true,
        onClickFunction: () => {
          if (!previousName) return
          destructiveConfirm(t('config.climate.confirmDelete', { name: previousName }), {
            onConfirm: () => {
              const config = getConfig()
              const customClimateNames = Object.values(config.customClimates).map((x) => x.name)
              const index = customClimateNames.indexOf(previousName)
              config.customClimates.splice(index, 1)
              setConfig(config)
            },
          })
        },
      },
    },
  })(climateConfig)
}

export async function loadChargeLimitConfig(chargeLimit: ChargeLimitConfig | undefined) {
  const previousName = chargeLimit ? chargeLimit.name : undefined
  if (!chargeLimit) {
    chargeLimit = {
      name: '',
      acPercent: 80,
      dcPercent: 80,
    } as ChargeLimitConfig
  }

  return await form<ChargeLimitConfig & { delete: boolean }>({
    title: t('config.chargeLimit.title'),
    subtitle: previousName ? t('config.editing', { name: previousName }) : t('config.createNew'),
    onSubmit: ({ name, acPercent, dcPercent }) => {
      const config = getConfig()
      const newConfig = {
        name: name,
        acPercent: acPercent,
        dcPercent: dcPercent,
      } as ChargeLimitConfig
      if (previousName) {
        const index = config.chargeLimits.findIndex((x) => x.name === previousName)
        config.chargeLimits[index] = newConfig
      } else {
        config.chargeLimits.push(newConfig)
      }
      setConfig(config)
    },
    isFormValid: ({ name, acPercent, dcPercent }) => {
      if (!name || !acPercent || !dcPercent) return false
      if (acPercent < 0 || acPercent > 100) return false
      if (dcPercent < 0 || dcPercent > 100) return false
      if (!(acPercent % 10 === 0)) return false
      if (!(dcPercent % 10 === 0)) return false

      // check for name collision on other custom options
      const config = getConfig()
      const chargeLimitNames = Object.values(config.chargeLimits).map((x) => x.name)
      if (previousName) chargeLimitNames.splice(chargeLimitNames.indexOf(previousName), 1)
      if (chargeLimitNames.includes(name)) return false
      return true
    },
    submitButtonText: t('common.save'),
    fields: {
      name: {
        type: 'textInput',
        label: t('config.name'),
        isRequired: true,
      },
      acPercent: {
        type: 'numberValue',
        label: t('config.chargeLimit.ac'),
        isRequired: true,
      },
      dcPercent: {
        type: 'numberValue',
        label: t('config.chargeLimit.dc'),
        isRequired: true,
      },
      delete: {
        type: 'clickable',
        label: t('config.chargeLimit.delete'),
        customIcon: 'delete',
        faded: true,
        dismissOnTap: true,
        onClickFunction: () => {
          if (!previousName) return
          destructiveConfirm(t('config.chargeLimit.confirmDelete', { name: previousName }), {
            onConfirm: () => {
              const config = getConfig()
              const chargeLimitNames = Object.values(config.chargeLimits).map((x) => x.name)
              const index = chargeLimitNames.indexOf(previousName)
              config.chargeLimits.splice(index, 1)
              setConfig(config)
            },
          })
        },
      },
    },
  })(chargeLimit)
}

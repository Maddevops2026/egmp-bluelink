import type { TranslationKey } from './i18n'

/** Every tool row of the main screen. The row itself (icon, label, action) is built in app.ts. */
export type MenuItemId =
  | 'tripPlanner'
  | 'madCharge'
  | 'parking'
  | 'departureAdvice'
  | 'tomorrowPlan'
  | 'tripSandbox'
  | 'expenses'
  | 'breakdownKit'
  | 'familyCard'
  | 'rangeTwin'
  | 'chargingLog'
  | 'profit'
  | 'sharedCharger'
  | 'chargeAudit'
  | 'communityReports'
  | 'maintenance'
  | 'batteryHealth'
  | 'forecastLearning'
  | 'winterLab'
  | 'mutualAid'
  | 'breakdownLab'
  | 'resilience'
  | 'dataRadar'
  | 'decisionTraces'
  | 'v2lSimulation'
  | 'homeSnapshot'
  | 'copilot'
  | 'simplifiedMode'
  | 'mileage'
  | 'madInnovations'

export interface MenuGroup {
  /** Stable identifier, used to remember which groups are open */
  id: string
  titleKey: TranslationKey
  items: MenuItemId[]
}

/** Full title of each tool, shown as the heading of its help window. */
export const MENU_ITEM_TITLE_KEYS: Record<MenuItemId, TranslationKey> = {
  tripPlanner: 'app.tripPlanner',
  madCharge: 'madCharge.title',
  parking: 'app.parking',
  departureAdvice: 'departureAdvice.title',
  tomorrowPlan: 'tomorrow.title',
  tripSandbox: 'tripTools.sandbox',
  expenses: 'tripTools.expenses',
  breakdownKit: 'tripTools.breakdown',
  familyCard: 'practical.familyTitle',
  rangeTwin: 'innovation.twin',
  chargingLog: 'app.chargingLog',
  profit: 'profit.title',
  sharedCharger: 'shared.title',
  chargeAudit: 'menu.item.chargeAudit',
  communityReports: 'innovation.community',
  maintenance: 'maintenance.title',
  batteryHealth: 'soh.title',
  forecastLearning: 'menu.item.forecastLearning',
  winterLab: 'winter.title',
  mutualAid: 'aid.title',
  breakdownLab: 'lab.title',
  resilience: 'resilience.title',
  dataRadar: 'radar.title',
  decisionTraces: 'menu.item.decisionTraces',
  v2lSimulation: 'practical.v2lTitle',
  homeSnapshot: 'innovation.home',
  copilot: 'copilot.title',
  simplifiedMode: 'a11y.title',
  mileage: 'mileage.title',
  madInnovations: 'mad.title',
}

/** Key of the help text of a tool (the text behind its ⓘ button). */
export const menuHelpKey = (id: MenuItemId) => `help.${id}` as TranslationKey

/** Groups of the main screen, in display order. Each item must appear in exactly one group. */
export const MENU_GROUPS: MenuGroup[] = [
  {
    id: 'trips',
    titleKey: 'menu.trips',
    items: [
      'tripPlanner',
      'madCharge',
      'parking',
      'departureAdvice',
      'tomorrowPlan',
      'tripSandbox',
      'expenses',
      'breakdownKit',
      'familyCard',
      'rangeTwin',
    ],
  },
  {
    id: 'charging',
    titleKey: 'menu.charging',
    items: ['chargingLog', 'profit', 'sharedCharger', 'chargeAudit', 'communityReports'],
  },
  { id: 'health', titleKey: 'menu.health', items: ['maintenance', 'batteryHealth'] },
  {
    id: 'labs',
    titleKey: 'menu.labs',
    items: [
      'forecastLearning',
      'winterLab',
      'mutualAid',
      'breakdownLab',
      'resilience',
      'dataRadar',
      'decisionTraces',
      'v2lSimulation',
      'homeSnapshot',
    ],
  },
  { id: 'tools', titleKey: 'menu.tools', items: ['madInnovations', 'copilot', 'simplifiedMode', 'mileage'] },
]

/**
 * Returns the new list of open groups after a tap on a group title.
 * @param open - Identifiers of the groups open now
 * @param groupId - Group that was tapped
 * @returns A new list, with the group removed if it was open or added if it was closed
 */
export function toggleMenuGroup(open: string[], groupId: string): string[] {
  return open.includes(groupId) ? open.filter((id) => id !== groupId) : [...open, groupId]
}

import type { TranslationKey } from './i18n'

/** Every tool row of the main screen. The row itself (icon, label, action) is built in app.ts. */
export type MenuItemId =
  | 'tripPlanner'
  | 'parking'
  | 'departureAdvice'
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

export interface MenuGroup {
  /** Stable identifier, used to remember which groups are open */
  id: string
  titleKey: TranslationKey
  items: MenuItemId[]
}

/** Groups of the main screen, in display order. Each item must appear in exactly one group. */
export const MENU_GROUPS: MenuGroup[] = [
  {
    id: 'trips',
    titleKey: 'menu.trips',
    items: [
      'tripPlanner',
      'parking',
      'departureAdvice',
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
  { id: 'tools', titleKey: 'menu.tools', items: ['copilot', 'simplifiedMode', 'mileage'] },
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

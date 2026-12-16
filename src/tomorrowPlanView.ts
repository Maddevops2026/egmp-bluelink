import { getConfig, getTomorrowPlanConfig } from './config'
import type { Bluelink } from './lib/bluelink-regions/base'
import { sendCommandAndWait } from './lib/climate'
import { t } from './lib/i18n'
import { OK, confirm } from './lib/scriptable-utils'
import { computeTomorrowPlan } from './lib/tomorrowPlan'

const RESTORE_KEY = 'egmp-bluelink-tomorrow-restore'
export const RESTORE_REMINDER_ID = 'egmp-bluelink-tomorrow-restore'
// The reminder to put the usual limit back comes this long after the first departure
const RESTORE_DELAY = 30 * 60 * 1000

function getRestoreKey(): string {
  return `${RESTORE_KEY}-${Script.name().replaceAll(' ', '')}`
}

/**
 * Raises the AC charge limit to the suggested target, after saving the usual limit, and schedules a reminder to put
 * it back after the departure. Nothing is left saved when the command cannot be sent.
 * @param bl - Bluelink instance
 * @param target - New AC charge limit (percent)
 * @param departure - First departure of the day
 * @returns True when the command was sent
 */
export async function applySuggestedTarget(bl: Bluelink, target: number, departure: number): Promise<boolean> {
  const limit = bl.getCachedStatus().status.chargeLimit
  if (!limit || !Number.isFinite(limit.acPercent)) return false
  // saved BEFORE the command: if the script stops after it, the usual limit is still known
  Keychain.set(getRestoreKey(), JSON.stringify({ acPercent: limit.acPercent, dcPercent: limit.dcPercent, departure }))
  let sent: boolean
  try {
    sent = await sendCommandAndWait(bl, 'chargeLimit', { acPercent: target, dcPercent: limit.dcPercent })
  } catch (_error) {
    sent = false
  }
  if (!sent) {
    if (Keychain.contains(getRestoreKey())) Keychain.remove(getRestoreKey())
    return false
  }
  const reminder = new Notification()
  reminder.identifier = RESTORE_REMINDER_ID
  reminder.title = t('tomorrow.title')
  reminder.body = t('tomorrow.restoreReminder', { limit: limit.acPercent })
  reminder.threadIdentifier = 'egmp-bluelink-tomorrow-plan'
  reminder.scriptName = Script.name() // tapping the reminder opens the app
  reminder.setTriggerDate(new Date(departure + RESTORE_DELAY))
  await reminder.schedule()
  return true
}

/**
 * App screen of the tomorrow plan: the plan, and in the 'suggest' mode a button to apply a higher target.
 * @param bl - Bluelink instance
 */
export async function showTomorrowPlan(bl: Bluelink) {
  const config = getConfig()
  const result = await computeTomorrowPlan(config, bl.getCachedStatus(), Date.now())
  const canApply =
    getTomorrowPlanConfig(config).mode === 'suggest' &&
    result.verdict === 'raise' &&
    result.target !== undefined &&
    result.departure !== undefined &&
    result.usualLimit !== undefined
  if (!canApply) {
    await OK(t('tomorrow.title'), { message: result.message })
    return
  }
  const apply = await confirm(t('tomorrow.title'), {
    message: result.message,
    confirmButtonTitle: t('tomorrow.apply', { target: result.target! }),
  })
  if (!apply) return
  const applied = await applySuggestedTarget(bl, result.target!, result.departure!)
  await OK(t('tomorrow.title'), {
    message: applied
      ? t('tomorrow.applied', { target: result.target!, limit: result.usualLimit! })
      : t('tomorrow.applyFailed'),
  })
}

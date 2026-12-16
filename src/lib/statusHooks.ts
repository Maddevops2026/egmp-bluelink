/**
 * Everything that reacts to a new car status, in one place: called by the widget, Siri and the app every time a status
 * is read, so each feature sees the same data.
 */

import { Config } from 'config'
import type { Status } from './bluelink-regions/base'
import { updateChargeNotifications } from './chargeAlerts'
import { updateVehicleHealth } from './vehicleHealth'
import { recordChargingStatus } from './chargingLog'
import { updateMaintenance } from './maintenance'
import { checkBetterProgram } from './carbonCredits'
import { scheduleClaimReminders } from './claims'
import { detectAnomalies } from './anomalies'
import { runSentinel } from './sentinel'
import { checkBatteryGuard } from './batteryGuard'
import { recordZeroStrandStatus } from './zeroStrand'

/**
 * Runs the status based features. Never throws (each feature handles its own errors).
 * @param config - App config
 * @param status - Latest car status
 */
export async function onStatusUpdate(config: Config, status: Status) {
  recordZeroStrandStatus(status)
  await detectAnomalies(config, status)
  await runSentinel(config, status)
  await checkBatteryGuard(config, status)
  await recordChargingStatus(config, status)
  await updateChargeNotifications(config, status)
  await updateVehicleHealth(config, status)
  await updateMaintenance(config, status)
  await checkBetterProgram(config)
  await scheduleClaimReminders(config)
}

import { quickOptions, textInput, OK } from 'lib/scriptable-utils'
import { getConfig } from 'config'
import type { Bluelink } from 'lib/bluelink-regions/base'
import { t } from 'lib/i18n'
import { saveParkedPosition } from 'lib/geofence'
import {
  getParkingPosition,
  describeParking,
  getWalkingDirectionsUrl,
  startParkingMeter,
  cancelParkingMeter,
  getMeterEnd,
} from 'lib/parking'

/**
 * Parking menu from the app: save the position, walk back with Apple Plans, parking meter timer.
 * @param bl - Bluelink instance (cached car location as a fallback)
 */
export async function loadParkingMenu(bl: Bluelink) {
  const status = bl.getCachedStatus()
  const position = getParkingPosition(status)
  const meterEnd = await getMeterEnd()
  const choice = await quickOptions(
    [
      { label: t('parking.saveHere'), value: 'save' },
      ...(position ? [{ label: t('parking.goThere'), value: 'go' }] : []),
      { label: t('parking.startMeter'), value: 'meter' },
      ...(meterEnd ? [{ label: t('parking.cancelMeter'), value: 'cancel' }] : []),
    ],
    { title: t('parking.title'), message: await describeParking(status) },
  )
  if (choice === 'save') {
    await OK(await saveParkedPosition())
  } else if (choice === 'go' && position) {
    Safari.open(getWalkingDirectionsUrl(position))
  } else if (choice === 'meter') {
    const value = await textInput(t('parking.meterMinutes'), { flavor: 'number', placeholder: '60' })
    const minutes = value ? Number.parseFloat(value.replace(',', '.')) : NaN
    if (!isNaN(minutes) && minutes > 0) await OK(await startParkingMeter(getConfig(), minutes))
  } else if (choice === 'cancel') {
    await OK(await cancelParkingMeter())
  }
}

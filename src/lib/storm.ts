/**
 * Storm mode: one command that clears the car for a snow / ice storm - maximum front and rear defrost (the rear
 * defrost also heats the side mirrors), heated steering wheel, all heated seats on high and the maximum temperature.
 */

import { Config, ClimateSeatSettingWarm, getWinterConfig } from 'config'
import type { ClimateRequest } from './bluelink-regions/base'

// Highest temperatures accepted by the settings validation (and the Bluelink temperature tables)
const STORM_TEMPERATURE = { C: 27, F: 82 }

/**
 * @param config - App config
 * @returns Storm mode duration in minutes (Settings > Winter Settings)
 */
export function getStormDuration(config: Config): number {
  return getWinterConfig(config).stormDurationMinutes
}

/**
 * Builds the climate request for storm mode.
 * @param config - App config (temperature unit and storm duration)
 * @returns The climate request sent to the car
 */
export function getStormClimateRequest(config: Config): ClimateRequest {
  const seatLevel = ClimateSeatSettingWarm.High
  return {
    enable: true,
    frontDefrost: true,
    rearDefrost: true,
    steering: true,
    temp: STORM_TEMPERATURE[config.tempType],
    durationMinutes: getStormDuration(config),
    seatClimateOption: {
      driver: seatLevel,
      passenger: seatLevel,
      rearLeft: seatLevel,
      rearRight: seatLevel,
    },
  } as ClimateRequest
}

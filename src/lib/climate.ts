/**
 * Shared climate requests and command sending, used by Siri and by the automatic features (preconditioning...).
 */

import { Config, ClimateSeatSettingCool, ClimateSeatSettingWarm } from 'config'
import type { Bluelink, BluelinkCommandPayload, BluelinkCommandType, ClimateRequest } from './bluelink-regions/base'
import { sleep } from './util'
import { noteCommandSent } from './commandLog'

const DEFAULT_CLIMATE_DURATION = 15 // minutes

/**
 * Pre-heat request: warm temperature, front / rear defrost, heated steering wheel and the configured seat level.
 * @param config - App config
 * @param durationMinutes - How long the climate runs
 * @returns The climate request
 */
export function getWarmClimateRequest(config: Config, durationMinutes = DEFAULT_CLIMATE_DURATION): ClimateRequest {
  return {
    enable: true,
    frontDefrost: true,
    rearDefrost: true,
    steering: true,
    temp: config.climateTempWarm,
    durationMinutes: durationMinutes,
    ...(config.climateSeatLevel !== 'Off' && {
      seatClimateOption: {
        driver: ClimateSeatSettingWarm[config.climateSeatLevel],
        passenger: ClimateSeatSettingWarm[config.climateSeatLevel],
        rearLeft: ClimateSeatSettingWarm[config.climateSeatLevel],
        rearRight: ClimateSeatSettingWarm[config.climateSeatLevel],
      },
    }),
  } as ClimateRequest
}

/**
 * Pre-cool request: cool temperature and the configured seat level (ventilation).
 * @param config - App config
 * @param durationMinutes - How long the climate runs
 * @returns The climate request
 */
export function getCoolClimateRequest(config: Config, durationMinutes = DEFAULT_CLIMATE_DURATION): ClimateRequest {
  return {
    enable: true,
    frontDefrost: false,
    rearDefrost: false,
    steering: false,
    temp: config.climateTempCold,
    durationMinutes: durationMinutes,
    ...(config.climateSeatLevel !== 'Off' && {
      seatClimateOption: {
        driver: ClimateSeatSettingCool[config.climateSeatLevel],
        passenger: ClimateSeatSettingCool[config.climateSeatLevel],
        rearLeft: ClimateSeatSettingCool[config.climateSeatLevel],
        rearRight: ClimateSeatSettingCool[config.climateSeatLevel],
      },
    }),
  } as ClimateRequest
}

/**
 * Climate stop request (the API only looks at enable: false, the other fields keep the request valid).
 * @param config - App config
 * @returns The climate request
 */
export function getClimateOffRequest(config: Config): ClimateRequest {
  return {
    enable: false,
    frontDefrost: false,
    rearDefrost: false,
    steering: false,
    temp: config.climateTempCold,
    durationMinutes: DEFAULT_CLIMATE_DURATION,
  } as ClimateRequest
}

/**
 * Sends a command and waits for the car's answer, like the app buttons do (can take a minute or more). For the app
 * only: a widget or Siri cannot wait that long, they use sendCommandAndWait.
 * @param bl - Bluelink instance
 * @param type - processRequest command type (ex: 'lock')
 * @param payload - Command payload
 * @returns True when the car confirmed the command
 */
export function sendCommandAndWaitForCar<T extends BluelinkCommandType>(
  bl: Bluelink,
  type: T,
  payload?: BluelinkCommandPayload<T>,
): Promise<boolean> {
  noteCommandSent(type)
  return new Promise((resolve) => {
    bl.processRequest(type, payload, async (isComplete, didSucceed) => {
      if (isComplete) resolve(didSucceed)
    }).catch(() => resolve(false))
  })
}

/**
 * Sends a command and waits (up to ~5 seconds) until it has been sent to the Bluelink servers - the car itself
 * answers much later, which a widget or Siri cannot wait for.
 * @param bl - Bluelink instance
 * @param type - processRequest command type (ex: 'climate')
 * @param payload - Command payload
 * @returns True when the command was sent
 */
export async function sendCommandAndWait<T extends BluelinkCommandType>(
  bl: Bluelink,
  type: T,
  payload?: BluelinkCommandPayload<T>,
): Promise<boolean> {
  const startTime = Date.now()
  let commandSent = false
  noteCommandSent(type)
  bl.processRequest(type, payload, async () => {
    const lastCommand = bl.getLastCommandSent()
    if (lastCommand && lastCommand > startTime) commandSent = true
  })
  for (let counter = 0; counter < 10 && !commandSent; counter++) {
    await sleep(500)
    const lastCommand = bl.getLastCommandSent()
    if (lastCommand && lastCommand > startTime) commandSent = true
  }
  return commandSent
}

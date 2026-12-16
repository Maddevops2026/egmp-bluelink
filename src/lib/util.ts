import { Logger } from './logger'
import { t, getLocale } from './i18n'
import { widgetStatusColor } from './theme'

export const APP_LOG_FILE = `${Script.name().replaceAll(' ', '')}-app.log`
let APP_LOGGER: Logger | undefined = undefined

export function isNotEmptyObject(obj: Record<string, any>): boolean {
  return obj && !(Object.keys(obj).length === 0 && obj.constructor === Object)
}

export function getAppLogger(): Logger {
  if (!APP_LOGGER) APP_LOGGER = new Logger(APP_LOG_FILE, 100)
  return APP_LOGGER
}

interface icon {
  iconName: string
  color: Color
  image?: Image
}
const icons: Record<string, icon> = {
  'battery.0': {
    iconName: 'battery.0percent',
    color: Color.red(),
  },
  'battery.25': {
    iconName: 'battery.25percent',
    color: Color.red(),
  },
  'battery.25.orange': {
    iconName: 'battery.25percent',
    color: Color.orange(),
  },
  'battery.50': {
    iconName: 'battery.50percent',
    color: Color.green(),
  },
  'battery.50.orange': {
    iconName: 'battery.50percent',
    color: Color.orange(),
  },
  'battery.75': {
    iconName: 'battery.75percent',
    color: Color.green(),
  },
  'battery.100': {
    iconName: 'battery.100percent',
    color: Color.green(),
  },
  charging: {
    iconName: 'bolt.fill',
    color: Color.green(),
  },
  odometer: {
    iconName: 'shuffle',
    color: Color.white(),
  },
  'charging-complete-widget': {
    iconName: 'clock',
    color: Color.white(),
  },
  'charging-complete': {
    iconName: 'clock',
    color: Color.dynamic(Color.black(), Color.white()),
  },
  'plugged-widget': {
    iconName: 'powerplug.portrait',
    color: Color.white(),
  },
  plugged: {
    iconName: 'powerplug.portrait',
    color: Color.dynamic(Color.black(), Color.white()),
  },
  'not-charging': {
    iconName: 'bolt',
    color: Color.dynamic(Color.black(), Color.white()),
  },
  'climate-on': {
    iconName: 'fan',
    color: Color.green(),
  },
  'climate-off': {
    iconName: 'fan',
    color: Color.dynamic(Color.black(), Color.white()),
  },
  locked: {
    iconName: 'lock',
    color: Color.green(),
  },
  unlocked: {
    iconName: 'lock.open',
    color: Color.red(),
  },
  status: {
    iconName: 'clock.arrow.trianglehead.2.counterclockwise.rotate.90',
    color: Color.dynamic(Color.black(), Color.white()),
  },
  settings: {
    iconName: 'gear',
    color: Color.dynamic(Color.black(), Color.white()),
  },
  about: {
    iconName: 'info.circle',
    color: Color.dynamic(Color.black(), Color.white()),
  },
  // one icon per tool row of the main screen menu (see getMenuItems in app.ts)
  'menu-departure': { iconName: 'timer', color: Color.dynamic(Color.black(), Color.white()) },
  'menu-tomorrow': { iconName: 'calendar.badge.clock', color: Color.dynamic(Color.black(), Color.white()) },
  'menu-v2l': { iconName: 'bolt.batteryblock', color: Color.dynamic(Color.black(), Color.white()) },
  'menu-family': { iconName: 'person.3', color: Color.dynamic(Color.black(), Color.white()) },
  'menu-sandbox': { iconName: 'slider.horizontal.3', color: Color.dynamic(Color.black(), Color.white()) },
  'menu-expenses': { iconName: 'person.2', color: Color.dynamic(Color.black(), Color.white()) },
  'menu-breakdown': { iconName: 'cross.case', color: Color.dynamic(Color.black(), Color.white()) },
  'menu-twin': { iconName: 'speedometer', color: Color.dynamic(Color.black(), Color.white()) },
  'menu-community': { iconName: 'bubble.left.and.bubble.right', color: Color.dynamic(Color.black(), Color.white()) },
  'menu-home': { iconName: 'house', color: Color.dynamic(Color.black(), Color.white()) },
  'menu-forecast': { iconName: 'chart.line.uptrend.xyaxis', color: Color.dynamic(Color.black(), Color.white()) },
  'menu-winter': { iconName: 'snowflake', color: Color.dynamic(Color.black(), Color.white()) },
  'menu-aid': { iconName: 'bolt.horizontal.circle', color: Color.dynamic(Color.black(), Color.white()) },
  'menu-lab': { iconName: 'exclamationmark.triangle', color: Color.dynamic(Color.black(), Color.white()) },
  'menu-resilience': { iconName: 'shield', color: Color.dynamic(Color.black(), Color.white()) },
  'menu-audit': { iconName: 'doc.text.magnifyingglass', color: Color.dynamic(Color.black(), Color.white()) },
  'menu-radar': { iconName: 'dot.radiowaves.left.and.right', color: Color.dynamic(Color.black(), Color.white()) },
  'menu-trace': { iconName: 'archivebox', color: Color.dynamic(Color.black(), Color.white()) },
  'menu-shared': { iconName: 'calendar.badge.clock', color: Color.dynamic(Color.black(), Color.white()) },
  'chevron-right': {
    iconName: 'chevron.right',
    color: Color.dynamic(Color.black(), Color.white()),
  },
  'chevron-down': {
    iconName: 'chevron.down',
    color: Color.dynamic(Color.black(), Color.white()),
  },
  'twelve-volt': {
    iconName: 'minus.plus.batteryblock',
    color: Color.dynamic(Color.black(), Color.white()),
  },
  simplified: {
    iconName: 'hand.tap',
    color: Color.dynamic(Color.black(), Color.white()),
  },
  mileage: {
    iconName: 'briefcase',
    color: Color.dynamic(Color.black(), Color.white()),
  },
  copilot: {
    iconName: 'bubble.left.and.text.bubble.right',
    color: Color.dynamic(Color.black(), Color.white()),
  },
  'battery-health': {
    iconName: 'heart.text.square',
    color: Color.dynamic(Color.black(), Color.white()),
  },
  profit: {
    iconName: 'dollarsign.circle',
    color: Color.dynamic(Color.black(), Color.white()),
  },
  parking: {
    iconName: 'parkingsign.circle',
    color: Color.dynamic(Color.black(), Color.white()),
  },
  maintenance: {
    iconName: 'wrench.and.screwdriver',
    color: Color.dynamic(Color.black(), Color.white()),
  },
  trip: {
    iconName: 'map',
    color: Color.dynamic(Color.black(), Color.white()),
  },
  'charging-log': {
    iconName: 'list.bullet.rectangle',
    color: Color.dynamic(Color.black(), Color.white()),
  },
  'charge-limit': {
    // charge_limit icon IOS 16 and above
    iconName: parseFloat(Device.systemVersion()) >= 16 ? 'bolt.brakesignal' : 'bolt.horizontal.fill',
    color: Color.dynamic(Color.black(), Color.white()),
  },
}

export const dateStringOptions = {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
} as Intl.DateTimeFormatOptions

// export const dateStringAlways2DigitOptions = {
//   weekday: 'short',
//   month: 'short',
//   day: '2-digit',
//   hour: '2-digit',
//   minute: '2-digit',
// } as Intl.DateTimeFormatOptions

export function getChargingPowerString(chargingPower: number, includeKw: boolean = true): string {
  if (!chargingPower || chargingPower === 0) return '-'
  // if DC charging (power above 11kw) then drop any decimal
  const power = chargingPower >= 12 ? chargingPower.toFixed(0) : chargingPower.toFixed(1)
  return includeKw ? `${power} kW` : power
}

export function getChargeCompletionString(
  dateFrom: Date,
  minutes: number,
  dayFormat: 'short' | 'long' = 'short',
  nextDayNoMinute = false,
): string {
  // dateFrom passed by references - hence clone it
  const date = new Date(dateFrom.getTime())
  date.setMinutes(date.getMinutes() + minutes)
  if (new Date().getDate() !== date.getDate()) {
    return date.toLocaleString(getLocale(), {
      weekday: dayFormat,
      hour: 'numeric',
      ...(!nextDayNoMinute && {
        minute: 'numeric',
      }),
    })
  }
  return date.toLocaleString(getLocale(), {
    hour: 'numeric',
    minute: 'numeric',
  })
}

/**
 * Battery percent text color used by widgets - darker variants on a light background for contrast.
 * @param batteryPercent - State of charge (0-100)
 * @returns Green, orange or red depending on the charge level
 */
export function getBatteryPercentColor(batteryPercent: number): Color {
  if (batteryPercent >= 40) {
    return widgetStatusColor('green')
  } else if (batteryPercent >= 20) {
    return widgetStatusColor('orange')
  }
  return widgetStatusColor('red')
}

export async function loadTintedIcons(): Promise<void> {
  const loading: Promise<{ name: string; image: Image }>[] = []
  for (const [key, value] of Object.entries(icons)) {
    // an unknown symbol name must not stop the app from starting: fall back to a question mark
    const symbol = SFSymbol.named(value.iconName) ?? SFSymbol.named('questionmark.app')
    loading.push(tintSFSymbol(key, symbol.image, value.color))
  }

  await Promise.all(loading).then((values) => {
    for (const value of values) {
      if (value.name in icons) {
        // @ts-ignore
        icons[value.name].image = value.image
      }
    }
  })
}

export function getTintedIcon(name: string): Image {
  if (name in icons && icons[name]?.image) {
    return icons[name].image
  }
  if (name in icons && icons[name]?.iconName) {
    return SFSymbol.named(icons[name]?.iconName).image
  }
  return SFSymbol.named('questionmark.app').image
}

export async function getTintedIconAsync(name: string): Promise<Image> {
  if (name in icons && icons[name]?.image) {
    return icons[name].image
  }
  if (name in icons && icons[name]?.iconName) {
    return (
      await tintSFSymbol(
        icons[name]?.iconName,
        SFSymbol.named(icons[name].iconName).image,
        icons[name].color || Color.white(),
      )
    ).image
  }
  return SFSymbol.named('questionmark.app').image
}

export async function getAngledTintedIconAsync(name: string, color: Color, angle: number): Promise<Image> {
  return (await tintSFSymbol(name, SFSymbol.named(name).image, color, angle)).image
}

export function getChargingIcon(isCharging: boolean, isPluggedIn: boolean, isWidget = false): string | undefined {
  return isCharging ? 'charging' : isPluggedIn ? (isWidget ? 'plugged-widget' : 'plugged') : undefined
}

export function calculateBatteryIcon(batteryPercent: number): string {
  let percentRounded = 0
  let colorExtra = ''
  if (batteryPercent > 90) {
    percentRounded = 100
  } else if (batteryPercent >= 65) {
    percentRounded = 75
  } else if (batteryPercent >= 40) {
    percentRounded = 50
  } else if (batteryPercent >= 35) {
    percentRounded = 50
    colorExtra = '.orange'
  } else if (batteryPercent >= 20) {
    percentRounded = 25
    colorExtra = '.orange'
  } else if (batteryPercent >= 15) {
    percentRounded = 25
  }
  return `battery.${percentRounded}${colorExtra}`
}

export async function tintSFSymbol(name: string, image: Image, color: Color, rotateDegree?: number) {
  let rotate = false
  if (rotateDegree) {
    rotate = true
  }
  const html = `
  <img id="image" src="data:image/png;base64,${Data.fromPNG(image).toBase64String()}" />
  <canvas id="canvas"></canvas>
  `

  const js = `
    let img = document.getElementById("image");
    let canvas = document.getElementById("canvas");
    let color = 0x${color.hex};

    canvas.width = img.width;
    canvas.height = img.height;
    let ctx = canvas.getContext("2d");
    if (${rotate}) {
      let width = canvas.width
      let height = canvas.height
      ctx.save()
      var rad = ${rotateDegree} * Math.PI / 180;
      ctx.translate(width / 2, height / 2);
      ctx.rotate(rad); 
      ctx.drawImage(img,width / 2 * (-1),height / 2 * (-1),width,height);
      ctx.restore();
    } else {
      ctx.drawImage(img, 0, 0);
    } 
    let imgData = ctx.getImageData(0, 0, img.width, img.height);
    // ordered in RGBA format
    let data = imgData.data;
    for (let i = 0; i < data.length; i++) {
      // skip alpha channel
      if (i % 4 === 3) continue;
      // bit shift the color value to get the correct channel
      data[i] = (color >> (2 - i % 4) * 8) & 0xFF
    }
    ctx.putImageData(imgData, 0, 0);

    canvas.toDataURL("image/png").replace(/^data:image\\/png;base64,/, "");
  `

  const wv = new WebView()
  await wv.loadHTML(html)
  const base64 = await wv.evaluateJavaScript(js)
  return { name: name, image: Image.fromData(Data.fromBase64String(base64)) }
}

export async function sleep(milliseconds: number): Promise<void> {
  return new Promise((resolve) => {
    Timer.schedule(milliseconds, false, () => resolve())
  })
}

export function openLoginWebview(startUrl: string, callbackUrl: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const webview = new WebView()
    webview.shouldAllowRequest = (request: { url: string }) => {
      if (!request.url.startsWith(callbackUrl)) return true
      resolve(request.url)
      webview.loadHTML(
        `<!DOCTYPE html><html><body style="background-color:#1c1c1e;">
        <center>
        <h1 style="color: white; font-family: Arial, Helvetica; font-size: xxx-large;">${t('login.successTitle')}</h1>
        <p style="color: white; font-family: Arial, Helvetica; font-size: xx-large;">${t('login.successMessage')}</p>
        </center>
        </body></html>`,
      )
      return false
    }
    webview.loadURL(startUrl)
    webview
      .present(false)
      .then(() => {
        reject(new Error(t('login.incomplete')))
      })
      .catch(reject)
  })
}

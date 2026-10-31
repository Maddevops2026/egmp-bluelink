import { conditionalArr } from '../../array'
import { estimateLines } from '../../string'
import Div from './Div'
import Icon, { IconOrSFKey } from './Icon'
import P from './P'
import { ContainerStyle } from './shapes'
import { CascadingStyle, TapProps } from './types'
import { getTapProps, numToPct } from './utils'

type H1Opts = Partial<{
  subtitle: string
  titleColor: Color
  subtitleColor: Color
  icon?: IconOrSFKey
}> &
  Pick<CascadingStyle, 'isFaded' | 'marginBottom' | 'marginTop'> &
  TapProps

const ICON_WIDTH = 10
const NO_SPACING: ContainerStyle = {
  marginBottom: 0,
  marginTop: 0,
  paddingBottom: 0,
  paddingTop: 0,
}

// Approximate characters per line at the title size (25 pt bold) and for footnote text
const TITLE_CHARS_AT_FULL_SIZE = 24
const SUBTITLE_CHARS_PER_LINE = 44

/** Shrinks long titles so they fit on the line instead of ending with an ellipsis */
const getTitleFontSize = (title: string, availablePct: number) => {
  const fitsAtFullSize = (TITLE_CHARS_AT_FULL_SIZE * availablePct) / 100
  if (title.length <= fitsAtFullSize) return 25
  return Math.max(17, Math.floor((25 * fitsAtFullSize) / title.length))
}

const getTopRow = (title: string, { titleColor, icon, ...restProps }: H1Opts) => {
  const tapProps = getTapProps(restProps)
  const hasOnTap = Boolean(tapProps.onTap || tapProps.onDoubleTap || tapProps.onTripleTap)
  const displayedIcon: IconOrSFKey | null = icon ?? (hasOnTap ? 'ellipsis_circle' : null)
  const textWidth = numToPct(100 - (displayedIcon ? ICON_WIDTH : 0))
  return Div(
    conditionalArr([
      P(title, {
        font: (n) => Font.boldSystemFont(n),
        fontSize: getTitleFontSize(title, 100 - (displayedIcon ? ICON_WIDTH : 0)),
        width: textWidth,
        color: titleColor,
      }),

      displayedIcon &&
        Icon(displayedIcon, {
          width: numToPct(ICON_WIDTH),
          isFaded: true,
          color: titleColor,
        }),
    ]),
    { ...NO_SPACING, ...tapProps },
  )
}

const getSubtitleRow = (subtitle: string, { subtitleColor, ...restProps }: H1Opts) => {
  // a long subtitle wraps on several lines instead of ending with an ellipsis
  const lines = estimateLines(subtitle, SUBTITLE_CHARS_PER_LINE, 7)
  return Div([P(subtitle)], {
    font: () => Font.footnote(),
    color: subtitleColor,
    height: 20 * lines + 4,
    ...NO_SPACING,
    ...getTapProps(restProps),
  })
}

export default (text: string, opts: H1Opts = {}) => {
  const { subtitle, isFaded, marginBottom, marginTop } = opts
  const el = Div([getTopRow(text, opts), subtitle && getSubtitleRow(subtitle, opts)], {
    marginTop,
    marginBottom,
    isFaded,
    paddingTop: 10,
    paddingBottom: 15,
    ...getTapProps(opts),
  })
  el.setDescription(`H1 > title: ${text}`)
  return el
}

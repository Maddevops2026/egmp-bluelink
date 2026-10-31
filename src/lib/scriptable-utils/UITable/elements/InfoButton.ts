import { getColor } from '../../colors'
import { Cell, CellShapeStyle } from './shapes'

type InfoButtonStyle = Pick<CellShapeStyle, 'align' | 'width'>

/**
 * A small ⓘ button that has its own tap, separate from the tap of the row it sits in.
 * Only a button cell can do this: Scriptable gives a tap to a row, not to a text or image cell.
 */
class InfoButton extends Cell {
  constructor(onTap: () => any, style: InfoButtonStyle) {
    super({
      style,
      getCellOptsWithCalibratedWidth: ({ align = 'center' }, widthWeight) => ({
        type: 'button',
        value: 'ⓘ',
        align,
        widthWeight,
        onTap,
        color: getColor('primaryTextColor'),
        font: Font.systemFont(22),
      }),
    })
  }
}

export default (onTap: () => any, style: InfoButtonStyle = {}) => {
  const el = new InfoButton(onTap, style)
  el.setDescription('INFO BUTTON')
  return el
}

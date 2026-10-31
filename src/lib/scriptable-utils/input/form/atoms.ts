import { getColors } from '../../colors'
import { estimateLines } from '../../string'
import { Div, Icon, P } from '../../UITable/elements'
import { ErrorRowOpts, LabelRowOpts, MultiOptionRowOpts, StandardRowOpts, ValueRowOpts } from './types'

const { danger } = getColors()

// Approximate characters per line on a phone-width table (footnote and 20 pt text)
const LABEL_CHARS_PER_LINE = 50
const VALUE_CHARS_PER_LINE = 34

const LabelRow = ({ fieldLabel, rowOpts }: LabelRowOpts) => {
  if (!fieldLabel) return null
  // a long label wraps on several lines instead of ending with an ellipsis
  const lines = estimateLines(fieldLabel, LABEL_CHARS_PER_LINE, 3)
  return Div([P(fieldLabel, { font: () => Font.footnote() })], {
    height: 14 * lines + (lines - 1) * 2,
    paddingTop: 10,
    ...rowOpts,
  })
}

const ValueRow = ({
  valueRowLabel,
  icon,
  fieldLabel,
  showErrorIndicator,
  showClearIndicator,
  rowOpts,
  bgColor,
}: ValueRowOpts) => {
  // checkbox and dropdown rows carry long sentences: a smaller font on two lines reads better than a cut text
  const lines = estimateLines(valueRowLabel ?? '', VALUE_CHARS_PER_LINE, 3)
  const isLong = lines > 1
  return Div(
    [
      P(valueRowLabel, isLong ? { fontSize: 17 } : {}),
      showClearIndicator && Icon('x_in_circle', { width: '10%' }),
      showErrorIndicator && Icon('circled_exclamation_filled', { width: '10%', doNotTint: true }),
      icon && Icon(icon, { width: '10%' }),
    ],
    {
      height: isLong ? 22 * lines + 15 : 37,
      ...rowOpts,
      paddingBottom: showErrorIndicator ? 0 : 5,
      paddingTop: fieldLabel ? 0 : 5,
      bgColor,
    },
  )
}

const ErrorRow = ({ rowOpts: { onTap }, errorMessage }: ErrorRowOpts) =>
  errorMessage &&
  Div([P(errorMessage, { color: danger })], {
    marginBottom: 0,
    height: 14,
    font: () => Font.footnote(),
    onTap,
    paddingBottom: 10,
  })

//
//
//

export const StandardFieldRow = ({ labelOpts, valueOpts, errorOpts, divOpts }: StandardRowOpts) => {
  const labelRow = labelOpts && LabelRow(labelOpts)
  const errorRow = ErrorRow({ ...errorOpts, isAboveValueRows: false })
  return Div([labelRow, ValueRow({ ...valueOpts, fieldLabel: labelOpts?.fieldLabel }), errorRow], divOpts)
}

export const MultiOptionRow = ({ labelOpts, valueOpts, errorOpts, divOpts }: MultiOptionRowOpts) =>
  Div(
    [
      LabelRow(labelOpts),
      ErrorRow({ ...errorOpts, isAboveValueRows: true }),
      ...valueOpts.flatMap((opts) => ValueRow({ ...opts, showErrorIndicator: false })),
    ],
    divOpts,
  )
